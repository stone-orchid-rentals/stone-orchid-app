import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/** Renders plain text as a simple paginated PDF (monospace, wrapped at ~95 chars). */
export async function textToPdf(title: string, body: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Courier);
  const titleFont = await doc.embedFont(StandardFonts.CourierBold);

  const pageWidth = 612; // US Letter
  const pageHeight = 792;
  const margin = 50;
  const fontSize = 10;
  const lineHeight = fontSize * 1.4;
  const maxCharsPerLine = Math.floor((pageWidth - margin * 2) / (fontSize * 0.6));

  const lines: string[] = [];
  for (const rawLine of body.split("\n")) {
    if (rawLine.length <= maxCharsPerLine) {
      lines.push(rawLine);
      continue;
    }
    let remaining = rawLine;
    while (remaining.length > maxCharsPerLine) {
      lines.push(remaining.slice(0, maxCharsPerLine));
      remaining = remaining.slice(maxCharsPerLine);
    }
    lines.push(remaining);
  }

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  page.drawText(title, { x: margin, y, size: 14, font: titleFont, color: rgb(0, 0, 0) });
  y -= lineHeight * 2;

  for (const line of lines) {
    if (y < margin) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
    y -= lineHeight;
  }

  return doc.save();
}
