declare module 'pdf-parse' {
  interface PdfParseData {
    numpages?: number
    numrender?: number
    info?: unknown
    metadata?: unknown
    text?: string
  }

  function pdfParse(data: Buffer | Uint8Array): Promise<PdfParseData>
  export = pdfParse
}