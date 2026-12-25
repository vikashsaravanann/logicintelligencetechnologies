export interface ExportColumn {
  title: string;
  /** Share of the width in the PDF. */
  width: number;
  align?: "right";
  bold?: boolean;
  lead?: boolean;
}

export interface ExportReport {
  title: string;
  subtitle: string;
  filename: string;
  /** Up to four boxes under the title; the last one stands out. */
  facts: [label: string, value: string][];
  summary: { title: string; label: string; rows: [label: string, count: string, amount: string][] }[];
  list: { title: string; columns: ExportColumn[]; rows: string[][]; empty: string };
  csv: { headers: string[]; rows: (string | number | null)[][] };
}

export const EXPORT_KINDS = ["payments", "enquiries", "clients"] as const;
export type ExportKind = (typeof EXPORT_KINDS)[number];
export const isExportKind = (value: string): value is ExportKind => (EXPORT_KINDS as readonly string[]).includes(value);
