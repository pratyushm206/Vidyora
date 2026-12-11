import requests
import json

BASE_URL = "http://localhost:8000"
USERNAME = "rohan@genai.tutor"

def list_documents():
    try:
        response = requests.get(f"{BASE_URL}/documents?username={USERNAME}", timeout=10)
        if response.status_code == 200:
            docs = response.json().get("documents", [])
            print(f"Successfully listed {len(docs)} documents.")
            return docs
        else:
            print(f"Failed to list documents: {response.text}")
            return []
    except Exception as e:
        print(f"Error listing documents: {e}")
        return []

def delete_document(doc_id):
    try:
        response = requests.delete(f"{BASE_URL}/documents/{doc_id}", timeout=10)
        if response.status_code == 200:
            print(f"Successfully deleted document {doc_id}")
            return True
        else:
            print(f"Failed to delete document {doc_id}: {response.text}")
            return False
    except Exception as e:
        print(f"Error deleting document: {e}")
        return False

def upload_dummy_document():
    print("Uploading dummy document...")
    payload = {
        "text": "This is a dummy document for testing deletion.",
        "source": "dummy_test_source",
        "user_id": USERNAME
    }
    try:
        response = requests.post(f"{BASE_URL}/ingest_text", json=payload, timeout=10)
        if response.status_code == 200:
            print("Successfully uploaded dummy document.")
            return True
        else:
            print(f"Failed to upload dummy document: {response.text}")
            return False
    except Exception as e:
        print(f"Error uploading dummy document: {e}")
        return False

def main():
    print("Listing documents...")
    docs = list_documents()
    print(f"Found {len(docs)} documents.")
    
    if not docs:
        print("No documents found. Uploading one...")
        if upload_dummy_document():
            docs = list_documents()
        else:
            return

    if not docs:
        print("Still no documents to delete.")
        return

    doc_to_delete = docs[0]
    print(f"Attempting to delete document: {doc_to_delete['filename']} (ID: {doc_to_delete['id']})")
    
    if delete_document(doc_to_delete['id']):
        print("Verifying deletion...")
        docs_after = list_documents()
        found = any(d['id'] == doc_to_delete['id'] for d in docs_after)
        if found:
            print("ERROR: Document still exists after deletion!")
        else:
            print("SUCCESS: Document verified as deleted.")

if __name__ == "__main__":
    main()
