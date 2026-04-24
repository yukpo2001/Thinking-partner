from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook


def cell_number(value):
    if value is None:
        return 0
    if isinstance(value, (int, float)):
        return value
    return 0


def infer_month_label(path: Path) -> str:
    stem = path.stem
    patterns = [
        r"(20\d{2}).*?(\d{1,2})\s*\uc6d4",
        r"(20\d{2})[-_. ]+(\d{1,2})(?:$|[-_. ])",
        r"(20\d{2}).*?(\d{2})(?:$|[-_. ])",
    ]
    for pattern in patterns:
        match = re.search(pattern, stem)
        if not match:
            continue
        year = match.group(1)
        month = int(match.group(2))
        if 1 <= month <= 12:
            return f"{year}-{month:02d}"
    return ""


def infer_client_name(path: Path) -> str:
    parts = list(path.parts)
    for index, part in enumerate(parts):
        if part == "거래처" and index + 1 < len(parts):
            return parts[index + 1]
    return "안동맥주"


def main() -> int:
    if len(sys.argv) < 3:
        print("usage: python extract_brewing_sheet.py <input.xlsx> <output.json>")
        return 1

    input_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])

    workbook = load_workbook(input_path, data_only=True)
    sheet = workbook[workbook.sheetnames[0]]

    items = []
    for row_idx in range(3, sheet.max_row + 1):
        name = sheet.cell(row_idx, 3).value
        note = sheet.cell(row_idx, 36).value
        has_numbers = any(cell_number(sheet.cell(row_idx, col).value) for col in range(5, 36))
        if not name and not note and not has_numbers:
            continue

        item = {
            "id": f"imported-{row_idx}",
            "name": name or "",
            "batchSize": sheet.cell(row_idx, 4).value or "",
            "costs": {
                "keg": cell_number(sheet.cell(row_idx, 8).value),
                "bottle": cell_number(sheet.cell(row_idx, 9).value),
                "can": cell_number(sheet.cell(row_idx, 10).value),
            },
            "prices": {
                "wholesale": {
                    "keg": cell_number(sheet.cell(row_idx, 12).value),
                    "bottle": cell_number(sheet.cell(row_idx, 13).value),
                    "can": cell_number(sheet.cell(row_idx, 14).value),
                },
                "direct": {
                    "keg": cell_number(sheet.cell(row_idx, 15).value),
                    "bottle": cell_number(sheet.cell(row_idx, 16).value),
                    "can": cell_number(sheet.cell(row_idx, 17).value),
                },
            },
            "orders": {
                "wholesale": {
                    "keg": cell_number(sheet.cell(row_idx, 18).value),
                    "bottle": cell_number(sheet.cell(row_idx, 19).value),
                    "can": cell_number(sheet.cell(row_idx, 20).value),
                },
                "direct": {
                    "keg": cell_number(sheet.cell(row_idx, 21).value),
                    "bottle": cell_number(sheet.cell(row_idx, 22).value),
                    "can": cell_number(sheet.cell(row_idx, 23).value),
                },
            },
            "note": note or "",
        }
        items.append(item)

    payload = {
        "clientName": infer_client_name(input_path),
        "monthLabel": infer_month_label(input_path),
        "items": items,
        "importMeta": {
            "sourceWorkbookPath": str(input_path),
            "sourceFileName": input_path.name,
            "worksheetName": sheet.title,
            "generatedAt": datetime.now().isoformat(timespec="seconds"),
        },
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
