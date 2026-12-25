"""The weekly source check's comparisons, on fixtures (no network)."""

import hashlib
import json
import urllib.error
from pathlib import Path

import pytest

import civic_ingest.source_check as sc

PAGES = (Path(__file__).parent / "fixtures/jan_aushadhi_pages.txt").read_text().split("\f")
PDF = b"%PDF-1.7 the list"
META = {
    "source_url": "https://example.test/list.pdf",
    "fetched_on": "2026-12-23",
    "sha256": hashlib.sha256(PDF).hexdigest(),
    "pages": 97,
    "stated_rows": 2110,
    "checked_rows": 2111,
}
SAME_TABLE = {"pages": 97, "stated_rows": 2110, "checked_rows": 2111}


def test_table_facts_from_the_annexure_text():
    # Six of the 97 pages: the title's count, and the rows on those pages.
    assert sc.table_facts(PAGES) == {"pages": 6, "stated_rows": 2110, "checked_rows": 137}


def test_same_bytes_is_unchanged():
    assert sc.compare(PDF, META, facts=pytest.fail) == []


def test_new_bytes_same_table():
    assert sc.compare(b"%PDF-1.7 re-saved", META, facts=lambda b: SAME_TABLE) == [
        f"SHA-256: {META['sha256']} → {hashlib.sha256(b'%PDF-1.7 re-saved').hexdigest()}",
        "pages: 97 (unchanged)",
        "stated_rows: 2110 (unchanged)",
        "checked_rows: 2111 (unchanged)",
    ]


def test_new_rows_are_reported():
    diffs = sc.compare(b"%PDF-new", META, facts=lambda b: SAME_TABLE | {"checked_rows": 2150, "stated_rows": 2149})
    assert "stated_rows: 2110 → 2149" in diffs
    assert "checked_rows: 2111 → 2150" in diffs


def test_unparseable_table_is_a_change():
    def broken(b):
        raise ValueError("page 1: no 'Unit Size' header")

    diffs = sc.compare(b"%PDF-new", META, facts=broken)
    assert diffs[-1] == "the table could not be parsed: page 1: no 'Unit Size' header"


def test_block_page_is_unreadable():
    with pytest.raises(sc.Unreadable, match="not a PDF"):
        sc.compare(b"<html><h1>Access Denied</h1></html>", META)


def test_check_exit_codes_and_report(tmp_path, monkeypatch):
    data = tmp_path / "jan-aushadhi.json"
    data.write_text(json.dumps({"meta": META, "rows": []}))

    code, report = sc.check(data, lambda url: PDF)
    assert code == sc.UNCHANGED and "Nothing changed since 2026-12-23." in report

    monkeypatch.setattr(sc, "table_facts", lambda pages: SAME_TABLE | {"checked_rows": 2112})
    monkeypatch.setattr(sc, "extract_pages", lambda f: [])
    code, report = sc.check(data, lambda url: b"%PDF-new")
    assert code == sc.CHANGED and "checked_rows: 2111 → 2112" in report

    def blocked(url):
        raise urllib.error.HTTPError(url, 403, "Forbidden", {}, None)

    code, report = sc.check(data, blocked)
    assert code == sc.UNREADABLE
    assert "could not be read.** HTTPError: HTTP Error 403: Forbidden" in report
    assert "the site may be blocking them" in report
