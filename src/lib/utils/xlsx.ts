/**
 * Pure TypeScript OOXML (.xlsx) multi-sheet Excel generator and browser downloader.
 * Builds standards-compliant ZIP/XML workbooks with Royal Maroon headers, auto-sized
 * columns, numeric cells, and Excel-safe text escaping with zero external dependencies.
 */

export interface ExcelSheetDefinition {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null | undefined>>;
  totalsRow?: Array<string | number | null>;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeSheetName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[:\\/?*\[\]]/g, " ").trim().slice(0, 31);
  return cleaned || fallback;
}

function sanitizeSpreadsheetText(raw: string): string {
  return /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
}

export function colIndexToLetters(zeroIdx: number): string {
  let n = zeroIdx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function buildCellXml(
  colIdx: number,
  rowNum1Based: number,
  val: string | number | boolean | null | undefined,
  styleId: number,
  allowFormula = false
): string {
  const ref = `${colIndexToLetters(colIdx)}${rowNum1Based}`;
  if (typeof val === "number" && Number.isFinite(val)) {
    return `<c r="${ref}" s="${styleId}" t="n"><v>${val}</v></c>`;
  }
  if (typeof val === "boolean") {
    return `<c r="${ref}" s="${styleId}" t="b"><v>${val ? 1 : 0}</v></c>`;
  }
  const str = val === null || val === undefined ? "" : String(val);
  if (allowFormula && str.startsWith("=")) {
    return `<c r="${ref}" s="${styleId}"><f>${escapeXml(str.slice(1))}</f></c>`;
  }
  const safe = sanitizeSpreadsheetText(str);
  return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t>${escapeXml(safe)}</t></is></c>`;
}

function buildWorksheetXml(sheet: ExcelSheetDefinition): string {
  const allRows: Array<Array<string | number | boolean | null | undefined>> = [
    sheet.headers,
    ...sheet.rows,
  ];
  const colWidths = sheet.headers.map((h, ci) => {
    let maxLen = h.length;
    for (const r of sheet.rows) {
      const len = String(r[ci] ?? "").length;
      if (len > maxLen) maxLen = len;
    }
    if (sheet.totalsRow?.[ci] !== undefined && sheet.totalsRow?.[ci] !== null) {
      const len = String(sheet.totalsRow[ci]).length;
      if (len > maxLen) maxLen = len;
    }
    return Math.min(44, Math.max(11, maxLen + 3));
  });

  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join("");

  const rowsXml: string[] = [];

  // Header row (style 1: Royal Maroon fill + white bold text)
  const headerCells = allRows[0]
    .map((cell, ci) => buildCellXml(ci, 1, cell, 1))
    .join("");
  rowsXml.push(`<row r="1" ht="22" customHeight="1">${headerCells}</row>`);

  // Data rows
  sheet.rows.forEach((row, rIdx) => {
    const rNum = rIdx + 2;
    const cells = sheet.headers
      .map((_, ci) => {
        const val = row[ci];
        const styleId = typeof val === "number" ? 3 : 0;
        return buildCellXml(ci, rNum, val, styleId);
      })
      .join("");
    rowsXml.push(`<row r="${rNum}">${cells}</row>`);
  });

  // Totals row (style 2: Cream-Maroon highlight + bold)
  if (sheet.totalsRow && sheet.totalsRow.length > 0) {
    const tRowNum = sheet.rows.length + 2;
    const cells = sheet.headers
      .map((_, ci) => buildCellXml(ci, tRowNum, sheet.totalsRow?.[ci] ?? "", 2, true))
      .join("");
    rowsXml.push(`<row r="${tRowNum}" ht="20" customHeight="1">${cells}</row>`);
  }

  const lastCol = colIndexToLetters(Math.max(0, sheet.headers.length - 1));
  const lastRow = sheet.rows.length + 1 + (sheet.totalsRow ? 1 : 0);

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${lastCol}${lastRow}"/>
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml.join("")}</sheetData>
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><color rgb="FF1F1216"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF7A0D27"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF7A0D27"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDF2F4"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFEADCDF"/></left>
      <right style="thin"><color rgb="FFEADCDF"/></right>
      <top style="thin"><color rgb="FFEADCDF"/></top>
      <bottom style="thin"><color rgb="FFEADCDF"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
  </cellXfs>
</styleSheet>`;

// Standard CRC-32 lookup table for PKZIP archive entries
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function writeU16(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val & 0xffff, true);
}

function writeU32(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, true);
}

function buildZipStore(entries: Array<{ path: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const dataBytes = encoder.encode(entry.content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(localHeader.buffer);
    writeU32(ldv, 0, 0x04034b50); // Local file header signature
    writeU16(ldv, 4, 20); // Version needed
    writeU16(ldv, 6, 0x0800); // UTF-8 filename flag
    writeU16(ldv, 8, 0); // Compression: STORE
    writeU16(ldv, 10, 0);
    writeU16(ldv, 12, 0);
    writeU32(ldv, 14, checksum);
    writeU32(ldv, 18, dataBytes.length);
    writeU32(ldv, 22, dataBytes.length);
    writeU16(ldv, 26, nameBytes.length);
    writeU16(ldv, 28, 0);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(centralHeader.buffer);
    writeU32(cdv, 0, 0x02014b50); // Central directory signature
    writeU16(cdv, 4, 20);
    writeU16(cdv, 6, 20);
    writeU16(cdv, 8, 0x0800);
    writeU16(cdv, 10, 0);
    writeU16(cdv, 12, 0);
    writeU16(cdv, 14, 0);
    writeU32(cdv, 16, checksum);
    writeU32(cdv, 20, dataBytes.length);
    writeU32(cdv, 24, dataBytes.length);
    writeU16(cdv, 28, nameBytes.length);
    writeU16(cdv, 30, 0);
    writeU16(cdv, 32, 0);
    writeU16(cdv, 34, 0);
    writeU16(cdv, 36, 0);
    writeU32(cdv, 38, 0);
    writeU32(cdv, 42, offset);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  writeU32(edv, 0, 0x06054b50); // End of central directory signature
  writeU16(edv, 4, 0);
  writeU16(edv, 6, 0);
  writeU16(edv, 8, entries.length);
  writeU16(edv, 10, entries.length);
  writeU32(edv, 12, centralSize);
  writeU32(edv, 16, offset);
  writeU16(edv, 20, 0);

  return concatBytes([...localParts, ...centralParts, eocd]);
}

/**
 * Generates an Office Open XML `.xlsx` binary workbook containing one or more formatted sheets.
 */
export function buildXlsxWorkbookBytes(sheets: ExcelSheetDefinition[]): Uint8Array {
  const normalized = sheets.map((s, idx) => ({
    ...s,
    name: sanitizeSheetName(s.name, `Sheet${idx + 1}`),
  }));

  const sheetOverrides = normalized
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("");

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${normalized
      .map(
        (s, idx) =>
          `<sheet name="${escapeXml(s.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
      )
      .join("")}
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${normalized
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join("")}
  <Relationship Id="rId${normalized.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipEntries: Array<{ path: string; content: string }> = [
    { path: "[Content_Types].xml", content: contentTypesXml },
    { path: "_rels/.rels", content: rootRelsXml },
    { path: "xl/workbook.xml", content: workbookXml },
    { path: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { path: "xl/styles.xml", content: STYLES_XML },
    ...normalized.map((s, idx) => ({
      path: `xl/worksheets/sheet${idx + 1}.xml`,
      content: buildWorksheetXml(s),
    })),
  ];

  return buildZipStore(zipEntries);
}

/**
 * Triggers browser download of a formatted `.xlsx` Excel workbook.
 */
export function downloadXlsxWorkbook(
  filename: string,
  sheets: ExcelSheetDefinition[]
): void {
  const bytes = buildXlsxWorkbookBytes(sheets);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
