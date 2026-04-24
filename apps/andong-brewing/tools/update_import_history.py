from __future__ import annotations

import json
import sys
from pathlib import Path


def load_history_from_js(path: Path) -> list[dict]:
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    prefix = "window.ANDONG_BREWING_IMPORT_HISTORY = "
    if not text.startswith(prefix):
        return []
    json_text = text[len(prefix):].strip()
    if json_text.endswith(";"):
        json_text = json_text[:-1]
    return json.loads(json_text)


def main() -> int:
    if len(sys.argv) < 4:
        print("usage: python update_import_history.py <input.json> <bundle.js> <history.js>")
        return 1

    input_json = Path(sys.argv[1])
    bundle_js = Path(sys.argv[2])
    history_js = Path(sys.argv[3])

    payload = json.loads(input_json.read_text(encoding="utf-8"))
    bundle_text = bundle_js.read_text(encoding="utf-8")
    bundle_prefix = "window.ANDONG_BREWING_LATEST_IMPORT = "
    bundle_json = bundle_text[len(bundle_prefix):].strip()
    if bundle_json.endswith(";"):
        bundle_json = bundle_json[:-1]
    bundle = json.loads(bundle_json)

    history = load_history_from_js(history_js)
    entry = {
        "label": bundle.get("label", input_json.stem),
        "monthLabel": bundle.get("monthLabel", ""),
        "clientName": bundle.get("clientName", ""),
        "itemCount": bundle.get("itemCount", len(payload.get("items", []))),
        "sourceFileName": bundle.get("sourceFileName", ""),
        "sourceWorkbookPath": bundle.get("sourceWorkbookPath", ""),
        "generatedAt": bundle.get("generatedAt", ""),
        "worksheetName": bundle.get("worksheetName", ""),
        "importMeta": bundle.get("importMeta", {}),
        "payload": payload,
    }

    deduped = [
        existing for existing in history
        if not (
            existing.get("monthLabel") == entry["monthLabel"]
            and existing.get("sourceFileName") == entry["sourceFileName"]
            and existing.get("generatedAt") == entry["generatedAt"]
        )
    ]
    deduped.insert(0, entry)
    deduped = deduped[:24]

    history_js.parent.mkdir(parents=True, exist_ok=True)
    history_js.write_text(
        "window.ANDONG_BREWING_IMPORT_HISTORY = " + json.dumps(deduped, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {history_js}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
