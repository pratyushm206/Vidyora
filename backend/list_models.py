"""List text-generation models available to the configured Gemini key."""
import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from dotenv import load_dotenv

load_dotenv(override=False)
key = os.getenv("GEMINI_API_KEY", "").strip()
if not key:
    raise SystemExit("No Gemini API key is configured.")

request = Request(
    "https://generativelanguage.googleapis.com/v1beta/models",
    headers={"x-goog-api-key": key},
)
try:
    with urlopen(request, timeout=15) as response:
        models = json.loads(response.read().decode("utf-8")).get("models", [])
    for model in models:
        if "generateContent" in model.get("supportedGenerationMethods", []):
            print(model.get("name", "(unnamed model)"))
except HTTPError as exc:
    print(f"Gemini API returned HTTP {exc.code}.")
    raise SystemExit(1) from None
except (URLError, TimeoutError, OSError, json.JSONDecodeError):
    print("Could not reach Gemini or read its model list.")
    raise SystemExit(1) from None
