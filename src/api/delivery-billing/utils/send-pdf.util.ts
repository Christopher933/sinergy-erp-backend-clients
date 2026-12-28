export function sendPdf(res: any, file: { buffer: Buffer; fileName: string }): void {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${file.fileName}"`);
  res.send(file.buffer);
}
