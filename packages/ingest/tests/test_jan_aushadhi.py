"""Parser tests on the extracted text of six pages of the PIB Jan Aushadhi annexure:
page 1, pages 5-6 (row 116 wraps across the page break), 11 (row 240),
31 (row 709) and 36 (the out-of-order serial 2111)."""

import hashlib
from pathlib import Path

import pytest
from pypdf import PdfWriter

from civic_ingest.checks import assert_row_count
from civic_ingest.pdf_table import parse_rows
from civic_ingest.source import pdf_meta

PAGES = (Path(__file__).parent / "fixtures/jan_aushadhi_pages.txt").read_text().split("\f")
ROWS = {int(r[0]): r[1:] for r in parse_rows(PAGES)}


def test_names_starting_with_a_digit_or_greek_letter():
    assert ROWS[240] == ["304", "α-β Arteether Injection 150 mg", "2 ml Ampoule"]
    assert ROWS[709] == ["1178", "5-Flurouracil Injection 500mg", "10 ml"]


def test_wrapped_name_and_unit():
    assert ROWS[5] == [
        "6",
        "Chlorzoxazone 500mg, Diclofenac 50mg and Paracetamol 325mg Tablets",
        "10's",
    ]
    assert ROWS[816][2] == "1's Screw Cap Plastic Jar"


def test_name_wrapped_across_page_break():
    assert ROWS[116][1].endswith("0.2% w/w, Allantoin 0.1% w/w, Aloe vera 15% w/w Cream")
    assert ROWS[117][1].endswith("0.2% w/w, Allantoin 0.1% w/w, Aloe vera 15% w/w Cream")


def test_layout_hyphen_gap_is_closed():
    assert ROWS[4][1] == "Aspirin Gastro-resistant Tablets IP 150 mg"


def test_fixture_rows_are_complete():
    assert ROWS[2111] == ["1460", "Insulin Pen", "1's"]
    assert [int(r[0]) for r in parse_rows(PAGES[:1])] == list(range(1, 23))
    assert all(code and name and unit for code, name, unit in ROWS.values())


def test_indented_text_without_a_row_fails():
    with pytest.raises(ValueError, match="no row above it"):
        parse_rows([PAGES[2]])  # page 6 starts with the end of row 116


def test_assert_row_count_names_problems():
    rows = [{"s_no": n} for n in (1, 2, 2, 4, 9)]
    with pytest.raises(ValueError) as e:
        assert_row_count(rows, 4)
    assert str(e.value) == (
        "expected 4 rows, got 5; missing s_no: [3]; duplicate s_no: [2]; extra s_no: [9]"
    )
    assert_row_count([{"s_no": "2"}, {"s_no": "1"}], 2)


def test_pdf_meta(tmp_path):
    pdf = tmp_path / "x.pdf"
    w = PdfWriter()
    w.add_blank_page(100, 100)
    w.add_blank_page(100, 100)
    w.write(pdf)
    meta = pdf_meta(str(pdf), "https://example.gov.in/x.pdf", "2026-12-23")
    assert meta == {
        "source_url": "https://example.gov.in/x.pdf",
        "fetched_on": "2026-12-23",
        "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest(),
        "pages": 2,
    }
    with pytest.raises(ValueError):
        pdf_meta(str(pdf), "u", "23-12-2026")
