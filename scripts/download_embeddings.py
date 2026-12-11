from sentence_transformers import SentenceTransformer
import os

def download_model():
    model_name = "all-MiniLM-L6-v2"
    print(f"Downloading {model_name}...")
    model = SentenceTransformer(model_name)
    save_path = os.path.join(os.getcwd(), "models", model_name)
    model.save(save_path)
    print(f"Model saved to {save_path}")

if __name__ == "__main__":
    download_model()
