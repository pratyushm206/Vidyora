import pymupdf

from app.core.pdf_visuals import encode_page_index, find_visual_pages, read_page_index, render_page


def test_finds_and_renders_an_illustrated_page():
    with pymupdf.open() as pdf:
        page = pdf.new_page()
        page.insert_text((50, 50), "The life cycle of a butterfly")
        page.draw_circle((120, 120), 25, color=(0, 0.5, 0))
        contents = pdf.tobytes()
    index = [{"page": 1, "text": "The life cycle of a butterfly"}]
    assert read_page_index(encode_page_index(index)) == index
    pages, _ = find_visual_pages(contents, "Show the butterfly life cycle diagram", index)
    assert pages == [1]
    assert render_page(contents, 1).startswith(b"\x89PNG")
    assert find_visual_pages(contents, "Show the ocean pyramid", index)[0] == []
