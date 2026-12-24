"""python -m civic_ingest jan-aushadhi <pdf> --url URL --date YYYY-MM-DD [--out PATH]
python -m civic_ingest rti-act <txt> [--out PATH]"""

import argparse
import json
from collections import Counter

from .checks import assert_row_count
from .pdf_table import extract_pages, parse_rows
from .rti_act import parse as parse_rti_act
from .source import pdf_meta

# The annexure's title: "The list of 2110 generic medicines under PMBJP till 31.12.2025".
JAN_AUSHADHI_STATED_ROWS = 2110

# docs/sources.md, row 1a.
RTI_ACT_URL = "https://rti.dopt.gov.in/Writereaddata/RTI%20Act,%202005%20(Amended)-English%20Version.PDF"
RTI_ACT_AS_ON = "2025-11-18"  # "[As on the 18th November, 2025]"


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
    ap.add_argument("dataset", choices=["jan-aushadhi", "rti-act"])
    ap.add_argument("file", help="the source PDF (jan-aushadhi) or its extracted text (rti-act)")
    ap.add_argument("--url", help="source URL (jan-aushadhi)")
    ap.add_argument("--date", help="fetch date, YYYY-MM-DD (jan-aushadhi)")
    ap.add_argument("--expected", type=int, default=JAN_AUSHADHI_STATED_ROWS,
                    help="serial numbers must run 1..N, each once")
    ap.add_argument("--out")
    a = ap.parse_args()
    if a.dataset == "rti-act":
        with open(a.file, "rb") as f:
            data = parse_rti_act(f.read(), RTI_ACT_URL, RTI_ACT_AS_ON)
        for w in data.pop("warnings"):
            print("note:", w)
        out = a.out or "data/rti-act.json"
        write(data, out)
        m = data["meta"]
        print(f"{out}: {m['sections']} sections, {m['schedules']} schedules, {len(data['units'])} units")
        return
    if not (a.url and a.date):
        ap.error("jan-aushadhi needs --url and --date")
    data = jan_aushadhi(a.file, a.url, a.date, a.expected)
    out = a.out or "data/jan-aushadhi.json"
    write(data, out)
    print(f"{out}: {len(data['rows'])} rows, duplicate drug codes: {data['meta']['duplicate_drug_codes']}")


if __name__ == "__main__":
    main()
