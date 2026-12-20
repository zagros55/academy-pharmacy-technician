/**
 * Generates a valid, self-contained PDF 1.4 document buffer for academy study handouts
 * without external binary dependencies.
 */
export function buildAcademyHandoutPdf(title: string, subtitle: string, lines: string[]): Buffer {
  const safeAscii = (input: string) =>
    input.replace(/[^\x20-\x7E]/g, ' ').replace(/[()\\]/g, (c) => `\\${c}`).trim();

  const headerLine = safeAscii(title) || 'Pharmacy Technician Education Academy';
  const subLine = safeAscii(subtitle) || 'Course Handout & Clinical Reference';
  const bodyLines = lines
    .map((l) => safeAscii(l))
    .filter((l) => l.length > 0)
    .slice(0, 22);

  const streamOps: string[] = [
    'BT',
    '/F1 18 Tf',
    '50 760 Td',
    `(${headerLine}) Tj`,
    '/F1 12 Tf',
    '0 -28 Td',
    `(${subLine}) Tj`,
    '/F1 10 Tf',
    '0 -28 Td',
    '(Pharmacy Technician Education Academy - Clinical Reference Guide) Tj',
    '0 -24 Td',
    '(----------------------------------------------------------------------) Tj',
  ];

  for (const line of bodyLines) {
    streamOps.push('0 -18 Td', `(${line.slice(0, 88)}) Tj`);
  }
  streamOps.push('ET');

  const contentStream = streamOps.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    const off = String(offsets[i]).padStart(10, '0');
    pdf += `${off} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
