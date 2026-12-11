from app.core.gemini import generate_answer
import os
from dotenv import load_dotenv

load_dotenv()

print(f"API Key present: {bool(os.getenv('GEMINI_API_KEY'))}")

try:
    answer = generate_answer("Hi", "Context: None")
    print(f"Answer: {answer}")
except Exception as e:
    print(f"Error during test: {e}")
