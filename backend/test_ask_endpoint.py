import requests
import json

url = "http://localhost:8000/ask"
payload = {
    "question": "hi",
    "username": "test",
    "top_k": 4,
    "level": "intermediate"
}
headers = {'Content-Type': 'application/json'}

try:
    response = requests.post(url, json=payload, headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")
