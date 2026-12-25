"""Local-first extraction and presentation helpers for study summaries."""
from __future__ import annotations

import re
import base64
from collections import Counter
from io import BytesIO

from pypdf import PdfReader
from app.core.pdf_extraction import extract_pdf_pages


def _clean_text(value: str) -> str:
    value = re.sub(r"[\t\xa0]+", " ", value or "")
    value = re.sub(r" *\n *", "\n", value)
    value = re.sub(r"\n{3,}", "\n\n", value)
    return value.strip()


def _extract_tables(page_text: str, page_number: int) -> list[dict]:
    tables = []
    for line in page_text.splitlines():
        # PDFs often represent tables as aligned columns separated by 2+ spaces.
        cells = [cell.strip() for cell in re.split(r"\s{2,}|\s*\|\s*", line.strip(" |")) if cell.strip()]
        if len(cells) >= 2 and len(line.strip()) > 8:
            tables.append({"page": page_number, "cells": cells})
    # Keep table candidates grouped by source line while avoiding ordinary prose.
    return tables


def _heuristic_outline(pages: list[dict], level: str) -> dict:
    text = " ".join(page["text"] for page in pages)
    if not text.strip():
        return {
            "overview": "No reliable study text could be recovered from this document. Review the original pages or upload a clearer copy.",
            "key_points": [], "key_terms": [], "revision_questions": [],
        }
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if len(s.split()) >= 7]
    ranked = sorted(
        enumerate(sentences),
        key=lambda item: (sum(word in item[1].lower() for word in ("because", "therefore", "important", "process", "is called", "means")), -item[0]),
        reverse=True,
    )
    points = []
    for _, sentence in ranked:
        candidate = sentence[:360]
        if not any(len(set(candidate.lower().split()) & set(existing.lower().split())) / max(1, len(set(candidate.lower().split()))) > 0.7 for existing in points):
            points.append(candidate)
        if len(points) == 7:
            break
    points = points or [s.strip()[:240] for s in text.splitlines() if 20 <= len(s.strip()) <= 240][:4]
    words = re.findall(r"[A-Za-z][A-Za-z-]{4,}", text.lower())
    common = {"which", "their", "there", "these", "those", "where", "about", "would", "could", "should", "there", "being", "between", "through", "using", "based", "after", "before", "because", "important", "chapter", "figure", "table", "study", "notes"}
    terms = [{"term": word.title(), "definition": f"A recurring term in these notes ({count} mentions). Review its meaning in context."} for word, count in Counter(words).most_common(12) if word not in common][:6]
    return {
        "overview": f"A locally prepared {level}-level overview based on {len(pages)} page(s) of extracted text. The key points below are selected from the source; check the referenced pages for full context.",
        "key_points": points,
        "key_terms": terms,
        "revision_questions": [f"Can you explain in your own words: {point[:110]}?" for point in points[:4]],
    }


def build_pdf_summary(contents: bytes, filename: str, level: str = "intermediate", use_ai: bool = True) -> dict:
    reader = PdfReader(BytesIO(contents))
    pages = extract_pdf_pages(contents, include_images=True)
    tables = []
    visuals = []
    for index, page in enumerate(reader.pages, start=1):
        text = _clean_text(pages[index - 1]["text"])
        tables.extend(_extract_tables(text, index))
        if pages[index - 1]["method"] != "text":
            continue
        page_image = None
        try:
            page_image = base64.b64encode(page.images[0].data).decode("ascii") if page.images else None
            image_count = len(page.images)
        except Exception:
            page_image = None
            image_count = 0
        if image_count or not text:
            visuals.append({
                "page": index,
                "type": "embedded_image",
                "label": f"Figure or image on page {index}",
                "description": "Original visual extracted from the notes. Its pixels and labels are preserved; review the page text for nearby explanation.",
                "image_count": image_count,
                "image_data": page_image,
            })

    # Mark diagram-like processes explicitly for a readable, locally generated flow diagram.
    flow_items = []
    for page in pages:
        for sentence in re.split(r"(?<=[.!?])\s+", page["text"]):
            if re.search(r"\b(first|then|next|finally|steps?|process|cycle)\b", sentence, re.I):
                label = sentence.strip()
                if len(label) > 18:
                    flow_items.append({"page": page["page"], "label": label[:160]})
            if len(flow_items) >= 6:
                break
        if len(flow_items) >= 6:
            break

    summary = None
    ai_used = False
    extracted = [page for page in pages if page["text"]]
    if use_ai and extracted:
        try:
            from app.core.gemini import generate_study_summary
            summary = generate_study_summary(extracted, level)
            ai_used = summary is not None
        except Exception:
            summary = None
    if not summary:
        summary = _heuristic_outline(pages, level)

    return {
        "filename": filename,
        "source_type": "pdf",
        "page_count": len(pages),
        "summary": summary,
        "pages": pages,
        "tables": tables[:60],
        "visuals": visuals,
        "flow": flow_items,
        "ai_used": ai_used,
        "extraction_note": "PDF text is extracted locally. Scanned or unreliable pages use local OCR when available. Review the original page for diagrams and OCR mistakes.",
    }


def build_text_summary(contents: str, filename: str, level: str = "intermediate", use_ai: bool = True) -> dict:
    text = _clean_text(contents)
    if not text:
        raise ValueError("This library note has no text to summarize.")
    pages = [{"page": 1, "text": text}]
    summary = None
    ai_used = False
    if use_ai:
        try:
            from app.core.gemini import generate_study_summary
            summary = generate_study_summary(pages, level)
            ai_used = summary is not None
        except Exception:
            summary = None
    if not summary:
        summary = _heuristic_outline(pages, level)
    flow_items = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        if re.search(r"\b(first|then|next|finally|steps?|process|cycle)\b", sentence, re.I) and len(sentence) > 18:
            flow_items.append({"page": 1, "label": sentence.strip()[:160]})
        if len(flow_items) >= 6:
            break
    return {
        "filename": filename,
        "source_type": "notes",
        "page_count": 1,
        "summary": summary,
        "pages": pages,
        "tables": _extract_tables(text, 1)[:60],
        "visuals": [],
        "flow": flow_items,
        "ai_used": ai_used,
        "extraction_note": "This study note was retrieved from your library. Gemini is used only for a short text outline when enabled; otherwise a local extractive outline is shown.",
    }
