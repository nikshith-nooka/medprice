"""PDF text extraction and a parser for numbered table rows."""

import re

from pypdf import PdfReader

# A row starts at the left margin with "<serial> <code> <name...>". The name may
# start with any character (a digit as in "5-Flurouracil", a Greek letter as in
# "α-β Arteether"), so nothing is assumed about it.
ROW = re.compile(r"(\d+)\s+(\S+)\s+(\S.*)")


def extract_pages(pdf_path: str) -> list[str]:
    """Text of each page, keeping the horizontal layout so columns stay aligned."""
    return [p.extract_text(extraction_mode="layout") for p in PdfReader(pdf_path).pages]


def _clean(parts: list[str]) -> str:
    text = " ".join(" ".join(parts).split())
    # Layout mode pads text runs split at a hyphen: "Gastro     -Resistant".
    return re.sub(r"(\w) -(\w)", r"\1-\2", text)


def parse_rows(pages: list[str], last_header: str = "Unit Size") -> list[list[str]]:
    """Split page texts into [serial, code, name, last_column] rows.

    On each page the last column starts where `last_header` starts on the
    header line. Indented lines below a row belong to that row, also across a
    page break: left of the last column they continue the name, right of it the
    last column.
    """
    rows, current = [], None
    for n, page in enumerate(pages, 1):
        col, in_header = None, False
        for line in page.splitlines():
            if col is None:
                if last_header in line:
                    col, in_header = line.index(last_header), True
                continue
            if not line.strip():
                in_header = False
                continue
            if in_header:
                continue  # header cells wrapped onto the next line ("Code")
            if line[0].isspace():
                if current is None:
                    raise ValueError(f"page {n}: indented text with no row above it: {line!r}")
                current[2].append(line[:col])
                current[3].append(line[col:])
                continue
            m = ROW.fullmatch(line.rstrip())
            if not m:
                current = None  # the table ends here, e.g. the press-release footer
                break
            if line[col - 1] != " ":
                raise ValueError(f"page {n}: name runs into the {last_header!r} column: {line!r}")
            current = [m[1], m[2], [line[m.start(3) : col]], [line[col:]]]
            rows.append(current)
        if col is None:
            raise ValueError(f"page {n}: no {last_header!r} header")
    return [[s, c, _clean(name), _clean(last)] for s, c, name, last in rows]
