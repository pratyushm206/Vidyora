import os
import chromadb
from chromadb.utils import embedding_functions
from sentence_transformers import SentenceTransformer
import uuid

# Initialize ChromaDB
PERSIST_DIRECTORY = os.getenv("CHROMA_PERSIST_DIRECTORY", os.path.join(os.getcwd(), "chroma_db"))
# Use a local embedding model
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
embedding_func = embedding_functions.SentenceTransformerEmbeddingFunction(model_name=EMBEDDING_MODEL_NAME)

# Get or create collection
try:
    client = chromadb.PersistentClient(path=PERSIST_DIRECTORY)
    collection = client.get_or_create_collection(
        name="knowledge_base",
        embedding_function=embedding_func
    )
except Exception as e:
    print(f"ChromaDB Initialization Error: {e}")
    print("Running in NO-DB mode for ChromaDB")
    class MockCollection:
        def add(self, *args, **kwargs): pass
        def query(self, *args, **kwargs): return {'documents': [], 'metadatas': [], 'distances': []}
        def delete(self, *args, **kwargs): pass
    collection = MockCollection()

def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    """
    Splits text into overlapping chunks.
    """
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i:i + chunk_size])
        chunks.append(chunk)
    return chunks

def add_document(text: str, source: str, user_id: str = "global"):
    """
    Adds a document to the vector store.
    """
    chunks = _chunk_text(text)
    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [{"source": source, "user_id": user_id} for _ in chunks]
    
    collection.add(
        documents=chunks,
        metadatas=metadatas,
        ids=ids
    )
    return len(chunks)

def query_documents(query: str, n_results: int = 4, user_id: str = None) -> list[dict]:
    """
    Retrieves relevant documents.
    """
    where_filter = {}
    if user_id:
        where_filter["user_id"] = user_id
        
    results = collection.query(
        query_texts=[query],
        n_results=n_results,
        # where=where_filter # Optional: filter by user if needed
    )
    
    formatted_results = []
    if results['documents']:
        for i in range(len(results['documents'][0])):
            formatted_results.append({
                "text": results['documents'][0][i],
                "source": results['metadatas'][0][i]['source'],
                "score": results['distances'][0][i] if results['distances'] else 0
            })
            
    return formatted_results

def delete_document_chunks(source: str, user_id: str = "global"):
    """
    Deletes documents from the vector store based on source and user_id.
    """
    try:
        # Delete where metadata matches source and user_id
        collection.delete(
            where={"$and": [{"source": source}, {"user_id": user_id}]}
        )
        return True
    except Exception as e:
        print(f"ChromaDB Delete Error: {e}")
        return False
