/*
 * Exporter — download readings as CSV or Excel (dependency-free).
 * Excel output is SpreadsheetML 2003 (.xls), which Excel and LibreOffice
 * open natively; no SheetJS bundle required.
 */
(function (S) {
  "use strict";

  const { Format } = S.utils;
  const HEADERS = ["Timestamp", "Magnitude", "Status", "X", "Y", "Z"];

  const toRow = (r, formatTime) => [
    formatTime(r.timestamp),
    r.magnitude.toFixed(4),
    r.status,
    r.x.toFixed(4),
    r.y.toFixed(4),
    r.z.toFixed(4),
  ];

  const csvCell = (value) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const xmlEscape = (value) =>
    String(value).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);

  const Exporter = {
    /**
     * @param rows     readings to export
     * @param isoTime  ISO-8601 timestamps (header "Download") instead of
     *                 human-readable ones (event-table "CSV")
     */
    csv(rows, { isoTime = false } = {}) {
      const formatTime = isoTime ? (ts) => new Date(ts).toISOString() : Format.timestamp;
      const lines = [HEADERS, ...rows.map((r) => toRow(r, formatTime))].map((row) => row.map(csvCell).join(","));
      Exporter.download(
        new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }),
        `seismic-events-${Format.fileStamp()}.csv`,
      );
    },

    excel(rows) {
      const cell = (value, type = "String") => `<Cell><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
      const header = `<Row>${HEADERS.map((h) => cell(h)).join("")}</Row>`;
      const body = rows
        .map(
          (r) =>
            `<Row>${cell(Format.timestamp(r.timestamp))}${cell(r.magnitude, "Number")}${cell(r.status)}` +
            `${cell(r.x, "Number")}${cell(r.y, "Number")}${cell(r.z, "Number")}</Row>`,
        )
        .join("");
      const xml =
        '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>' +
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
        `<Worksheet ss:Name="Seismic Events"><Table>${header}${body}</Table></Worksheet></Workbook>`;
      Exporter.download(
        new Blob([xml], { type: "application/vnd.ms-excel" }),
        `seismic-events-${Format.fileStamp()}.xls`,
      );
    },

    download(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement("a"), { href: url, download: filename });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  };

  S.utils.Exporter = Exporter;
})(window.Seismic);
