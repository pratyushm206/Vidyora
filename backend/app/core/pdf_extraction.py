"""Extract PDF text, using local OCR for scanned or unreliable text layers."""
from functools import lru_cache
from io import BytesIO
import logging
import re
import threading

from pypdf import PdfReader

logger = logging.getLogger(__name__)
_ocr_lock = threading.Lock()
MAX_OCR_PAGES = 30


def unreliable_text(text: str) -> bool:
    compact = re.sub(r"\s+", "", text or "")
    if len(compact) < 30:
        return True
    repeated_spans = list(re.finditer(r"(.{4,30}?)\1{2,}", compact, re.I))
    if sum(len(match.group()) for match in repeated_spans) >= len(compact) * 0.35:
        return True
    tokens = re.findall(r"\w+", text.lower())
    return len(tokens) >= 5 and len(set(tokens)) <= 3


@lru_cache(maxsize=1)
def _ocr_engine():
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1,
                    det_limit_side_len=1600, det_limit_type="max")


def _recognize(png: bytes) -> str:
    # The engine owns mutable inference state. Serialize calls across requests.
    with _ocr_lock:
        result, _ = _ocr_engine()(png, use_cls=False)
    return "\n".join(line[1] for line in (result or []) if line[1].strip())


def extract_pdf_pages(contents: bytes, include_images: bool = False) -> list[dict]:
    reader = PdfReader(BytesIO(contents))
    pages = []
    rendered = None
    ocr_count = 0
    try:
        import pymupdf
        rendered = pymupdf.open(stream=contents, filetype="pdf")
    except Exception:
        logger.exception("PDF rendering unavailable")

    try:
        for index, page in enumerate(reader.pages):
            try:
                text = (page.extract_text() or "").strip()
            except Exception:
                text = ""
            suspect = unreliable_text(text)
            if not suspect and len(text.strip()) < 200 and rendered is not None:
                try:
                    source = rendered[index]
                    area = source.rect.get_area()
                    suspect = any(
                        (pymupdf.Rect(image["bbox"]) & source.rect).get_area() > area * 0.6
                        for image in source.get_image_info()
                    )
                except Exception:
                    logger.exception("Could not inspect PDF page %s", index + 1)
            item = {"page": index + 1, "text": text, "method": "text"}
            if suspect:
                # Never feed a repeated watermark into summaries or search.
                item.update(text="", method="unreadable")
                if rendered is not None:
                    try:
                        source = rendered[index]
                        if include_images:
                            preview = source.get_pixmap(matrix=pymupdf.Matrix(1.25, 1.25), alpha=False)
                            import base64
                            item["image_data"] = base64.b64encode(preview.tobytes("jpeg")).decode("ascii")
                        if ocr_count < MAX_OCR_PAGES:
                            ocr_count += 1
                            scale = min(2.0, 2400 / max(source.rect.width, source.rect.height))
                            pix = source.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
                            recognized = _recognize(pix.tobytes("png"))
                            if recognized and not unreliable_text(recognized):
                                item.update(text=recognized, method="ocr")
                        else:
                            item["warning"] = "OCR page limit reached. Review the original page."
                    except Exception:
                        logger.exception("Could not recognize PDF page %s", index + 1)
                if item["method"] == "unreadable" and "warning" not in item:
                    item["warning"] = "Text could not be read reliably. Review the original page or upload a clearer copy."
            pages.append(item)
    finally:
        if rendered is not None:
            rendered.close()
    return pages
