// In /api/extract-text/route.ts

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const PDF_CO_API_KEY = process.env.PDF_CO_API_KEY;

export async function POST(request: Request) {
  // Check if the API key is loaded from .env.local
  if (!PDF_CO_API_KEY) {
    console.error("PDF.co API key is not configured in .env.local");
    return NextResponse.json({ error: 'Server configuration error.' }, { status: 500 });
  }

  try {
    const requestFormData = await request.formData();
    const file = requestFormData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    // STEP 1: Get presigned URL
    console.log("Step 1: Getting presigned URL from PDF.co...");
    const presignedUrlResponse = await fetch(
      `https://api.pdf.co/v1/file/upload/get-presigned-url?name=${encodeURIComponent(file.name)}`,
      { headers: { 'x-api-key': PDF_CO_API_KEY } }
    );
    const presignedData = await presignedUrlResponse.json();
    if (!presignedUrlResponse.ok || presignedData.error) {
      // This will now log the specific error from PDF.co
      console.error("PDF.co Error (Step 1):", presignedData);
      throw new Error(presignedData.message || "Failed to get presigned URL.");
    }
    console.log("Step 1: Success.");
    const { presignedUrl, url: fileUrl } = presignedData;

    // STEP 2: Upload file
    console.log("Step 2: Uploading file to presigned URL...");
    await fetch(presignedUrl, {
      method: 'PUT',
      body: await file.arrayBuffer(),
      headers: { 'Content-Type': 'application/pdf' },
    });
    console.log("Step 2: Success.");


    // STEP 3: Convert to Text
    console.log("Step 3: Triggering text conversion...");
    const conversionResponse = await fetch('https://api.pdf.co/v1/pdf/convert/to/text-simple', {
      method: 'POST',
      headers: {
        'x-api-key': PDF_CO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: fileUrl }),
    });

    const conversionData = await conversionResponse.json();
    if (!conversionResponse.ok || conversionData.error) {
      // This will now log the specific error from PDF.co
      console.error("PDF.co Error (Step 3):", conversionData);
      throw new Error(conversionData.message || "Failed to convert PDF to text.");
    }
    console.log("Step 3: Success.");

    return NextResponse.json({ text: conversionData.body });

  } catch (err) {
    const message = (err as Error)?.message ?? 'An unknown error occurred.';
    // The console.error from the steps above will give you the root cause
    return NextResponse.json({ error: 'Failed to process PDF.', detail: message }, { status: 500 });
  }
}