// In /app/api/extract-text/route.ts

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const PDFREST_API_KEY = process.env.PDFREST_API_KEY;

export async function POST(request: Request) {
  if (!PDFREST_API_KEY) {
    console.error("PDF REST API key is not configured. Please check your .env.local file.");
    return NextResponse.json({
      error: 'Server configuration error.',
      detail: 'API key is missing on the server.'
    }, { status: 500 });
  }

  try {
    const requestFormData = await request.formData();
    const file = requestFormData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file was uploaded.' }, { status: 400 });
    }

    const formData = new FormData();
    formData.append('file', file);

    console.log("Sending file to PDF REST for text extraction...");

    const response = await fetch('https://api.pdfrest.com/extracted-text', {
      method: 'POST',
      headers: {
        'Api-Key': PDFREST_API_KEY,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("PDF REST API Error:", errorData);
      throw new Error(errorData.error || 'Failed to extract text from the PDF.');
    }

    const extractedText = await response.text();
    console.log("Successfully extracted text.");

    // ✅ **NEW LINE:** Remove the watermark string from the text.
    // The '/g' flag ensures all occurrences are replaced.
    const cleanedText = extractedText.replace(/\[pdfRest Free Demo\]/g, "").trim();

    // Return the cleaned text to the frontend
    return NextResponse.json({ text: cleanedText });

  } catch (err) {
    const message = (err as Error)?.message ?? 'An unknown error occurred.';
    console.error("Caught error in POST /api/extract-text:", err);
    return NextResponse.json({
      error: 'Failed to process PDF.',
      detail: message
    }, { status: 500 });
  }
}