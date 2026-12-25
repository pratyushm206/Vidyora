"""Locate original PDF pages that illustrate a study question."""
import json
import re

from app.core.pdf_extraction import extract_pdf_pages

INDEX_FORMAT = "vidyora_pdf_pages_v1"
STOP_WORDS = set("what is are the a an of in on for to and how does do explain describe show me please image images picture pictures diagram diagrams figure figures chart graph draw about with from this that".split())


def encode_page_index(pages: list[dict]) -> str:
    return json.dumps({"format": INDEX_FORMAT, "pages": [
        {"page": page["page"], "text": page["text"]} for page in pages
    ]})


def read_page_index(content: str | None) -> list[dict] | None:
    try:
        data = json.loads(content or "")
        if isinstance(data, dict) and data.get("format") == INDEX_FORMAT and isinstance(data.get("pages"), list):
            return data["pages"]
    except (ValueError, TypeError):
        pass
    return None


def _terms(text: str) -> set[str]:
    return {word.rstrip("s") for word in re.findall(r"[a-z0-9]+", text.lower())
            if len(word) > 2 and word not in STOP_WORDS}


def find_visual_pages(contents: bytes, question: str, index: list[dict] | None = None) -> tuple[list[int], list[dict]]:
    import pymupdf

    if index is None:
        index = extract_pdf_pages(contents)
    query = _terms(question)
    if not query:
        return [], index
    candidates = []
    with pymupdf.open(stream=contents, filetype="pdf") as pdf:
        for item in index:
            number = item.get("page", 0)
            if not 1 <= number <= len(pdf):
                continue
            overlap = len(query & _terms(item.get("text", "")))
            if overlap < max(1, (len(query) + 1) // 2):
                continue
            page = pdf[number - 1]
            if page.get_image_info() or page.get_drawings():
                candidates.append((overlap, number))
    candidates.sort(key=lambda item: (-item[0], item[1]))
    return [number for _, number in candidates[:2]], index


def render_page(contents: bytes, page_number: int) -> bytes:
    import pymupdf

    with pymupdf.open(stream=contents, filetype="pdf") as pdf:
        if not 1 <= page_number <= len(pdf):
            raise ValueError("Page not found.")
        page = pdf[page_number - 1]
        scale = min(2, 1500 / max(page.rect.width, page.rect.height))
        area = page.rect.get_area()
        images = [pymupdf.Rect(image["bbox"]) & page.rect for image in page.get_image_info()]
        figures = [rect for rect in images if area * 0.04 <= rect.get_area() <= area * 0.75]
        # Crop a single embedded figure. Scanned pages and vector diagrams retain their full layout.
        clip = None
        if len(figures) == 1 and not any(rect.get_area() > area * 0.75 for rect in images):
            rect = figures[0]
            clip = pymupdf.Rect(rect.x0 - 5, rect.y0 - 5, rect.x1 + 5, rect.y1 + 5) & page.rect
        return page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), clip=clip, alpha=False).tobytes("png")
