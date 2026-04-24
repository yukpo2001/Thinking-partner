from __future__ import annotations

import json
import sys
from pathlib import Path


def main() -> int:
    if len(sys.argv) < 3:
        print("usage: python build_import_bundle.py <input.json> <output.js> [label]")
        return 1

    input_json = Path(sys.argv[1])
    output_js = Path(sys.argv[2])
    label = sys.argv[3] if len(sys.argv) > 3 else input_json.stem

    payload = json.loads(input_json.read_text(encoding="utf-8"))
    import_meta = payload.get("importMeta", {})
    bundle = {
        "label": label,
        "generatedFrom": str(input_json),
        "monthLabel": payload.get("monthLabel", ""),
        "clientName": payload.get("clientName", ""),
        "itemCount": len(payload.get("items", [])),
        "importMeta": import_meta,
        "sourceFileName": import_meta.get("sourceFileName", ""),
        "sourceWorkbookPath": import_meta.get("sourceWorkbookPath", ""),
        "generatedAt": import_meta.get("generatedAt", ""),
        "worksheetName": import_meta.get("worksheetName", ""),
        "payload": payload,
    }

    output_js.parent.mkdir(parents=True, exist_ok=True)
    script = "window.ANDONG_BREWING_LATEST_IMPORT = " + json.dumps(bundle, ensure_ascii=False, indent=2) + ";\n"
    output_js.write_text(script, encoding="utf-8")
    print(f"wrote {output_js}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
