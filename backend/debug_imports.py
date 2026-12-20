import sys
import os

# Add current directory to path so we can import app
sys.path.append(os.getcwd())

print("Checking imports...")

try:
    import chromadb
    print("SUCCESS: chromadb imported")
except Exception as e:
    print(f"FAILURE: chromadb failed: {e}")

try:
    import sentence_transformers
    print("SUCCESS: sentence_transformers imported")
except Exception as e:
    print(f"FAILURE: sentence_transformers failed: {e}")

try:
    from app.core import gemini
    print(f"SUCCESS: Gemini REST integration imported (enabled={gemini.GEMINI_ENABLED})")
except Exception as e:
    print(f"FAILURE: Gemini integration failed: {e}")

try:
    from app.main import app
    print("SUCCESS: app imported")
except Exception as e:
    print(f"FAILURE: app failed: {e}")
