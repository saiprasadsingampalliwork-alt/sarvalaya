/**
 * Reading and writing CSV (the format Excel, Google Sheets and Numbers all save as). Handles quoted
 * cells with commas, quotes and line breaks inside, Excel's byte-order mark, and the semicolons
 * some Excel setups use instead of commas.
 */

export function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, "");
  const firstLine = source.slice(0, source.search(/\r?\n|$/));
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  // Drop empty lines (Excel adds them at the end).
  return rows.filter((cells) => cells.some((value) => value.trim() !== ""));
}

/** Rows of a CSV with a header line, as objects keyed by the (lower-cased) column names. */
export function csvRecords(text: string): { columns: string[]; records: Record<string, string>[] } {
  const [header = [], ...rows] = parseCsv(text);
  const columns = header.map((name) =>
    name
      .trim()
      .toLowerCase()
      .replace(/\(.*?\)/g, "")
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, ""),
  );
  return { columns, records: rows.map((cells) => Object.fromEntries(columns.map((column, index) => [column, (cells[index] ?? "").trim()]))) };
}

const quote = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function toCsv(rows: string[][]) {
  return rows.map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}
