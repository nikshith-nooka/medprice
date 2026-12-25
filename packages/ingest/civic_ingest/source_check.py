"""Has the source behind data/jan-aushadhi.json changed? Run weekly by .github/workflows/source-check.yml.

python -m civic_ingest.source_check [--data PATH] [--report PATH]

Downloads the PIB Jan Aushadhi annexure PDF again (docs/sources.md row 5a, at
meta.source_url) and compares its SHA-256, page count and row count with
data/jan-aushadhi.json's meta. Writes a Markdown report. Nothing is re-published.
Exit 0: nothing changed. 3: something changed. 4: the PDF could not be read
(blocked, down or not a PDF), so nothing can be said about it.
(Not 1 or 2: those are what Python and argparse exit with when they fail.)
"""

import argparse
import datetime
import hashlib
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from .pdf_table import extract_pages, parse_rows

UNCHANGED, CHANGED, UNREADABLE = 0, 3, 4
# Page 1: "The list of 2110 generic medicines under PMBJP till 31.12.2025".
STATED = re.compile(r"list of (\d+) generic medicines", re.I)


class Unreadable(Exception):
    """The source answered with something other than a PDF."""


def table_facts(pages: list[str]) -> dict:
    """{pages, stated_rows, checked_rows} as the ingest records them in meta."""
    stated = STATED.search(pages[0]) if pages else None
    return {
        "pages": len(pages),
        "stated_rows": int(stated[1]) if stated else None,
        "checked_rows": len(parse_rows(pages)),
    }


def compare(pdf: bytes, meta: dict, facts=lambda b: table_facts(extract_pages(io.BytesIO(b)))) -> list[str]:
    """What differs from meta; [] when the PDF is byte for byte the same."""
    if not pdf.startswith(b"%PDF-"):
        raise Unreadable(f"not a PDF ({len(pdf)} bytes starting {pdf[:40]!r})")
    now = hashlib.sha256(pdf).hexdigest()
    if now == meta["sha256"]:
        return []
    diffs = [f"SHA-256: {meta['sha256']} → {now}"]
    try:
        got = facts(pdf)
    except ValueError as e:  # parse_rows: the table's layout changed
        return diffs + [f"the table could not be parsed: {e}"]
    for k, v in got.items():
        diffs.append(f"{k}: {meta[k]} → {v}" if meta[k] != v else f"{k}: {v} (unchanged)")
    return diffs


def fetch(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def check(data: Path, get=fetch) -> tuple[int, str]:
    """Return (exit code, Markdown report)."""
    meta = json.loads(data.read_text("utf-8"))["meta"]
    url = meta["source_url"]
    name = "PIB Jan Aushadhi list PDF"
    try:
        diffs = compare(get(url), meta)
    # OSError: DNS, refused, timeout, HTTP 403/5xx (HTTPError is an OSError).
    except (OSError, Unreadable) as e:
        code = UNREADABLE
        head = (
            "The PDF could not be read, so it was not checked. If this run was on "
            "GitHub's runners, the site may be blocking them: run "
            "`python -m civic_ingest.source_check` from another network."
        )
        lines = [f"- **{name}: could not be read.** {type(e).__name__}: {e}  \n  {url}"]
    else:
        code = CHANGED if diffs else UNCHANGED
        head = (
            "The PDF changed: re-run the ingest (`python -m civic_ingest jan-aushadhi`) and review the data."
            if diffs
            else f"Nothing changed since {meta['fetched_on']}."
        )
        lines = [f"- **{name}: {'changed' if diffs else 'unchanged'}.**  \n  {url}"]
        lines += [f"  - {d}" for d in diffs]
    report = f"## Weekly source check, {datetime.date.today().isoformat()}\n\n{head}\n\n" + "\n".join(lines) + "\n"
    return code, report


def main() -> None:
    ap = argparse.ArgumentParser(prog="python -m civic_ingest.source_check")
    ap.add_argument("--data", default="data/jan-aushadhi.json", type=Path)
    ap.add_argument("--report", type=Path, help="also write the report here")
    a = ap.parse_args()
    code, report = check(a.data)
    print(report)
    if a.report:
        a.report.write_text(report, "utf-8")
    sys.exit(code)


if __name__ == "__main__":
    main()
