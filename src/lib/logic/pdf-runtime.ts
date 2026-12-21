// pdfjs (inside pdf-parse) needs the browser globals DOMMatrix, ImageData and
// Path2D. Locally it finds them by loading @napi-rs/canvas with a dynamic
// require, but the Vercel file tracer cannot follow a dynamic require, so the
// package was never shipped and every PDF failed with "DOMMatrix is not
// defined". The static import below makes the tracer ship it, and the globals
// are installed before pdf-parse is first loaded.
import { DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";

export function installPdfGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.DOMMatrix === "undefined") g.DOMMatrix = DOMMatrix;
  if (typeof g.ImageData === "undefined") g.ImageData = ImageData;
  if (typeof g.Path2D === "undefined") g.Path2D = Path2D;
}

/** Load pdf-parse with the globals it needs already in place. */
export async function loadPdfParse(): Promise<typeof import("pdf-parse")> {
  installPdfGlobals();
  return import("pdf-parse");
}
