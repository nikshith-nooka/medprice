"""python -m civic_ingest jan-aushadhi <pdf> --url URL --date YYYY-MM-DD [--out PATH]"""

import argparse
import json
from collections import Counter

from .checks import assert_row_count
from .pdf_table import extract_pages, parse_rows
from .source import pdf_meta

# The annexure's title: "The list of 2110 generic medicines under PMBJP till 31.12.2025".
JAN_AUSHADHI_STATED_ROWS = 2110


def jan_aushadhi(pdf: str, url: str, date: str, expected: int) -> dict:
    rows = [
        {"s_no": int(s), "drug_code": code, "generic_name": name, "unit_size": unit}
        for s, code, name, unit in parse_rows(extract_pages(pdf))
    ]
    assert_row_count(rows, expected)
    meta = pdf_meta(pdf, url, date) | {
        "stated_rows": JAN_AUSHADHI_STATED_ROWS,
        "checked_rows": expected,  # serial numbers 1..checked_rows, each once
    }
    codes = Counter(r["drug_code"] for r in rows)
    meta["duplicate_drug_codes"] = sorted(c for c, n in codes.items() if n > 1)
    return {"meta": meta, "rows": sorted(rows, key=lambda r: r["s_no"])}


def write(data: dict, out: str) -> None:
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main() -> None:
    ap = argparse.ArgumentParser(prog="civic_ingest")
    ap.add_argument("dataset", choices=["jan-aushadhi"])
    ap.add_argument("file", help="the source PDF")
    ap.add_argument("--url", help="source URL (jan-aushadhi)")
    ap.add_argument("--date", help="fetch date, YYYY-MM-DD (jan-aushadhi)")
    ap.add_argument("--expected", type=int, default=JAN_AUSHADHI_STATED_ROWS,
                    help="serial numbers must run 1..N, each once")
    ap.add_argument("--out")
    a = ap.parse_args()
    if not (a.url and a.date):
        ap.error("jan-aushadhi needs --url and --date")
    data = jan_aushadhi(a.file, a.url, a.date, a.expected)
    out = a.out or "data/jan-aushadhi.json"
    write(data, out)
    print(f"{out}: {len(data['rows'])} rows, duplicate drug codes: {data['meta']['duplicate_drug_codes']}")


if __name__ == "__main__":
    main()
