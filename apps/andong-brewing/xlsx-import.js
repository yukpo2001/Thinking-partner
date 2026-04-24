(function attachXlsxImport(globalScope) {
  const textDecoder = new TextDecoder("utf-8");
  const DEFAULT_CLIENT_NAME = "안동맥주";

  async function importWorkbookFile(file) {
    const arrayBuffer = await file.arrayBuffer();
    const zipArchive = parseZipEntries(arrayBuffer);
    const workbookXml = await readZipText(zipArchive, "xl/workbook.xml");
    const workbookRelsXml = await readZipText(zipArchive, "xl/_rels/workbook.xml.rels");
    const sharedStringsXml = zipArchive.entries.has("xl/sharedStrings.xml")
      ? await readZipText(zipArchive, "xl/sharedStrings.xml")
      : "";

    const sharedStrings = sharedStringsXml ? parseSharedStrings(sharedStringsXml) : [];
    const sheetPath = parseFirstWorksheetPath(workbookXml, workbookRelsXml);
    const worksheetXml = await readZipText(zipArchive, sheetPath);

    return buildImportedState({
      fileName: file.name,
      worksheetXml,
      sharedStrings
    });
  }

  function buildImportedState({ fileName, worksheetXml, sharedStrings }) {
    const rows = parseWorksheetRows(worksheetXml, sharedStrings);
    const items = [];

    for (const [rowNumber, columns] of rows) {
      const name = getCellValue(columns, 3);
      const normalizedName = String(name || "").trim();
      const note = getCellValue(columns, 36);
      const hasNumbers = Array.from({ length: 31 }, (_, index) => index + 5)
        .some((columnIndex) => Number(getCellValue(columns, columnIndex)) > 0);

      if (!normalizedName || normalizedName === "이름") continue;
      if (!note && !hasNumbers) continue;

      items.push({
        id: `xlsx-${rowNumber}`,
        name: normalizedName,
        batchSize: getCellValue(columns, 4) || "",
        costs: {
          keg: toNumber(getCellValue(columns, 8)),
          bottle: toNumber(getCellValue(columns, 9)),
          can: toNumber(getCellValue(columns, 10))
        },
        prices: {
          wholesale: {
            keg: toNumber(getCellValue(columns, 12)),
            bottle: toNumber(getCellValue(columns, 13)),
            can: toNumber(getCellValue(columns, 14))
          },
          direct: {
            keg: toNumber(getCellValue(columns, 15)),
            bottle: toNumber(getCellValue(columns, 16)),
            can: toNumber(getCellValue(columns, 17))
          }
        },
        orders: {
          wholesale: {
            keg: toNumber(getCellValue(columns, 18)),
            bottle: toNumber(getCellValue(columns, 19)),
            can: toNumber(getCellValue(columns, 20))
          },
          direct: {
            keg: toNumber(getCellValue(columns, 21)),
            bottle: toNumber(getCellValue(columns, 22)),
            can: toNumber(getCellValue(columns, 23))
          }
        },
        note: note || ""
      });
    }

    return {
      clientName: inferClientName(fileName),
      monthLabel: inferMonthLabel(fileName),
      items,
      importMeta: {
        importSource: "browser-xlsx",
        sourceFileName: fileName,
        importedAt: new Date().toISOString()
      }
    };
  }

  function inferClientName(fileName) {
    if (/안동맥주|andong/i.test(fileName)) {
      return DEFAULT_CLIENT_NAME;
    }

    return DEFAULT_CLIENT_NAME;
  }

  function inferMonthLabel(fileName) {
    const stem = fileName.replace(/\.[^.]+$/, "");
    const compactMatch = stem.match(/\b(20\d{2})[-_. ]?(\d{2})\b/);
    if (compactMatch) {
      const month = Number(compactMatch[2]);
      if (month >= 1 && month <= 12) {
        return `${compactMatch[1]}-${String(month).padStart(2, "0")}`;
      }
    }

    const patterns = [
      /(20\d{2}).*?(\d{1,2})\s*월/i,
      /(20\d{2})[-_. ]+(\d{1,2})(?:$|[-_. ])/,
      /(20\d{2}).*?[^0-9](\d{1,2})(?:$|[^0-9])/
    ];

    for (const pattern of patterns) {
      const match = stem.match(pattern);
      if (!match) continue;
      const month = Number(match[2]);
      if (month >= 1 && month <= 12) {
        return `${match[1]}-${String(month).padStart(2, "0")}`;
      }
    }

    return "";
  }

  function parseWorksheetRows(worksheetXml, sharedStrings) {
    const documentXml = new DOMParser().parseFromString(worksheetXml, "application/xml");
    const rowNodes = Array.from(documentXml.getElementsByTagName("row"));
    return rowNodes.map((rowNode) => {
      const rowNumber = Number(rowNode.getAttribute("r") || 0);
      const columns = new Map();

      for (const cellNode of Array.from(rowNode.getElementsByTagName("c"))) {
        const ref = cellNode.getAttribute("r") || "";
        const columnIndex = columnLettersToNumber(ref.replace(/\d+/g, ""));
        const type = cellNode.getAttribute("t") || "";
        columns.set(columnIndex, parseCellValue(cellNode, type, sharedStrings));
      }

      return [rowNumber, columns];
    });
  }

  function parseCellValue(cellNode, type, sharedStrings) {
    if (type === "inlineStr") {
      return getInlineString(cellNode);
    }

    const valueNode = cellNode.getElementsByTagName("v")[0];
    if (!valueNode) return "";
    const rawValue = valueNode.textContent || "";

    if (type === "s") {
      return sharedStrings[Number(rawValue)] || "";
    }

    return rawValue;
  }

  function getInlineString(cellNode) {
    const textNodes = Array.from(cellNode.getElementsByTagName("t"));
    return textNodes.map((node) => node.textContent || "").join("");
  }

  function parseSharedStrings(sharedStringsXml) {
    const documentXml = new DOMParser().parseFromString(sharedStringsXml, "application/xml");
    return Array.from(documentXml.getElementsByTagName("si")).map((node) =>
      Array.from(node.getElementsByTagName("t")).map((textNode) => textNode.textContent || "").join("")
    );
  }

  function parseFirstWorksheetPath(workbookXml, workbookRelsXml) {
    const workbookDocument = new DOMParser().parseFromString(workbookXml, "application/xml");
    const relsDocument = new DOMParser().parseFromString(workbookRelsXml, "application/xml");
    const firstSheet = workbookDocument.getElementsByTagName("sheet")[0];
    if (!firstSheet) {
      throw new Error("No worksheet found in workbook.");
    }

    const relationId = firstSheet.getAttribute("r:id");
    const relations = Array.from(relsDocument.getElementsByTagName("Relationship"));
    const relation = relations.find((entry) => entry.getAttribute("Id") === relationId);
    if (!relation) {
      throw new Error("Worksheet relationship not found.");
    }

    const target = relation.getAttribute("Target") || "";
    return target.startsWith("xl/") ? target : `xl/${target.replace(/^\//, "")}`;
  }

  function parseZipEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const endOffset = findEndOfCentralDirectory(view);
    const entryCount = view.getUint16(endOffset + 10, true);
    const centralDirectoryOffset = view.getUint32(endOffset + 16, true);
    let cursor = centralDirectoryOffset;
    const entries = new Map();

    for (let index = 0; index < entryCount; index += 1) {
      const signature = view.getUint32(cursor, true);
      if (signature !== 0x02014b50) {
        throw new Error("Invalid ZIP central directory.");
      }

      const compressionMethod = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const uncompressedSize = view.getUint32(cursor + 24, true);
      const fileNameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localHeaderOffset = view.getUint32(cursor + 42, true);
      const fileName = decodeBytes(new Uint8Array(arrayBuffer, cursor + 46, fileNameLength));

      entries.set(fileName, {
        compressionMethod,
        compressedSize,
        uncompressedSize,
        localHeaderOffset
      });

      cursor += 46 + fileNameLength + extraLength + commentLength;
    }

    return { arrayBuffer, entries };
  }

  function findEndOfCentralDirectory(view) {
    for (let offset = view.byteLength - 22; offset >= 0; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) {
        return offset;
      }
    }

    throw new Error("ZIP end of central directory not found.");
  }

  async function readZipText(zipArchive, targetPath) {
    const bytes = await readZipBytes(zipArchive, targetPath);
    return decodeBytes(bytes);
  }

  async function readZipBytes(zipArchive, targetPath) {
    const entry = zipArchive.entries.get(targetPath);
    if (!entry) {
      throw new Error(`ZIP entry not found: ${targetPath}`);
    }

    const view = new DataView(zipArchive.arrayBuffer);
    const localOffset = entry.localHeaderOffset;
    if (view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new Error(`Invalid local file header: ${targetPath}`);
    }

    const fileNameLength = view.getUint16(localOffset + 26, true);
    const extraLength = view.getUint16(localOffset + 28, true);
    const dataOffset = localOffset + 30 + fileNameLength + extraLength;
    const compressedBytes = new Uint8Array(zipArchive.arrayBuffer, dataOffset, entry.compressedSize);

    if (entry.compressionMethod === 0) {
      return new Uint8Array(compressedBytes);
    }

    if (entry.compressionMethod !== 8) {
      throw new Error(`Unsupported ZIP compression method: ${entry.compressionMethod}`);
    }

    const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const decompressedBuffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(decompressedBuffer);
  }

  function decodeBytes(bytes) {
    return textDecoder.decode(bytes);
  }

  function columnLettersToNumber(letters) {
    let value = 0;
    for (const letter of letters) {
      value = (value * 26) + (letter.toUpperCase().charCodeAt(0) - 64);
    }
    return value;
  }

  function getCellValue(columns, index) {
    return columns.get(index) ?? "";
  }

  function toNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  globalScope.AndongBrewingXlsxImport = {
    importWorkbookFile
  };
})(typeof window !== "undefined" ? window : globalThis);
