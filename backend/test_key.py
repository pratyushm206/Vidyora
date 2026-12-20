"""Run a minimal Gemini connectivity check without printing secrets or output."""
import time
from app.core.gemini import (
    GeminiAPIError,
    GeminiEmptyResponse,
    GeminiTransportError,
    generate_answer,
)


if __name__ == "__main__":
    started_at = time.monotonic()
    try:
        answer = generate_answer("What is the capital of India?", "")
        result = {"gemini_study_test": "connected" if answer else "empty_response"}
    except GeminiTransportError as exc:
        status = "timeout" if exc.error_type == "TimeoutError" else "network_error"
        result = {"gemini_study_test": status}
    except GeminiAPIError as exc:
        result = {"gemini_study_test": "api_error", "http_status": exc.status}
    except GeminiEmptyResponse as exc:
        result = {"gemini_study_test": "empty_response", "detail": exc.reason}
    except KeyboardInterrupt:
        result = {"gemini_study_test": "interrupted"}
    result["elapsed_seconds"] = round(time.monotonic() - started_at, 2)
    print(result)
