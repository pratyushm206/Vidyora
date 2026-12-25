import pymupdf

from app.core import pdf_extraction
from app.core.summaries import _heuristic_outline


def test_watermark_is_not_used_as_study_text():
    assert pdf_extraction.unreliable_text("multiatoms" * 12)
    assert not pdf_extraction.unreliable_text(
        "A neural network learns representations from examples during training."
    )


def test_scanned_page_uses_ocr_and_keeps_preview(monkeypatch):
    with pymupdf.open() as document:
        page = document.new_page()
        page.insert_text((50, 50), "multiatoms" * 12)
        contents = document.tobytes()
    monkeypatch.setattr(pdf_extraction, "_recognize", lambda _: "A neural network learns from training examples.")
    pages = pdf_extraction.extract_pdf_pages(contents, include_images=True)
    assert pages[0]["method"] == "ocr"
    assert pages[0]["image_data"]
    assert "neural network" in pages[0]["text"]


def test_failed_ocr_reports_unreadable_page(monkeypatch):
    with pymupdf.open() as document:
        document.new_page()
        contents = document.tobytes()
    def fail(_):
        raise RuntimeError("OCR unavailable")
    monkeypatch.setattr(pdf_extraction, "_recognize", fail)
    pages = pdf_extraction.extract_pdf_pages(contents, include_images=True)
    assert pages[0]["method"] == "unreadable"
    assert pages[0]["warning"]
    assert pages[0]["image_data"]
    assert _heuristic_outline(pages, "intermediate")["key_points"] == []
