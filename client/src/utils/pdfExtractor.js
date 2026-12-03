import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Extracts text from a PDF file (File, Blob, or ArrayBuffer).
 * Uses PDF.js text layer first; if the PDF is scanned/image-only,
 * renders pages to an offscreen canvas and runs Tesseract.js OCR in the browser.
 */
export async function extractPdfTextWithOcr(fileOrBuffer, onProgress) {
  const buffer =
    fileOrBuffer instanceof ArrayBuffer
      ? fileOrBuffer
      : await fileOrBuffer.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;

  // 1. Fast text-layer check across all pages
  const pageTexts = [];
  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines = content.items.map((item) => item.str || '').join(' ').trim();
    pageTexts.push(lines);
  }

  const combinedText = pageTexts.filter(Boolean).join('\n\n').trim();
  if (combinedText.length >= 120) {
    return {
      text: pageTexts
        .map((txt, idx) => `--- Page ${idx + 1} ---\n${txt}`)
        .join('\n\n'),
      isScanned: false,
      numPages
    };
  }

  // 2. Scanned PDF fallback: render pages & run browser Tesseract OCR
  if (onProgress) {
    onProgress({ status: 'Loading OCR scanner...', page: 0, totalPages: numPages, pct: 5 });
  }

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  const ocrPages = [];

  try {
    for (let i = 1; i <= numPages; i++) {
      if (onProgress) {
        onProgress({
          status: `Scanning page ${i} of ${numPages} (OCR)...`,
          page: i,
          totalPages: numPages,
          pct: Math.round(((i - 1) / numPages) * 80) + 10
        });
      }

      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');

      await page.render({ canvasContext: ctx, viewport }).promise;
      const { data } = await worker.recognize(canvas);
      const pageTxt = (data?.text || '').trim();
      if (pageTxt) {
        ocrPages.push(`--- Page ${i} ---\n${pageTxt}`);
      }
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await worker.terminate();
  }

  return {
    text: ocrPages.join('\n\n'),
    isScanned: true,
    numPages
  };
}
