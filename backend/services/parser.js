const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Checks whether a buffer looks like readable UTF-8 text (e.g. plain-text fallback).
 * @param {Buffer} buffer
 * @returns {boolean}
 */
function isReadablePlainText(buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 2048));
  let nonPrintable = 0;
  for (const byte of sample) {
    if (byte === 0 || (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13)) {
      nonPrintable++;
    }
  }
  return sample.length > 0 && nonPrintable / sample.length < 0.05;
}

/**
 * Parses a file (PDF or DOCX) and extracts its text content.
 * @param {string} filePath - Absolute path to the uploaded file.
 * @param {string} mimeType - The mime type of the file.
 * @returns {Promise<string>} - Extracted text content.
 */
async function parseResume(filePath, mimeType) {
  if (!fs.existsSync(filePath)) {
    throw new Error('File does not exist at path: ' + filePath);
  }

  const fileBuffer = fs.readFileSync(filePath);
  const lowerPath = filePath.toLowerCase();
  let extractedText = '';

  if (mimeType === 'application/pdf' || lowerPath.endsWith('.pdf')) {
    const isBinaryPdf = fileBuffer.subarray(0, 5).toString('utf8') === '%PDF-';
    if (isBinaryPdf) {
      const parser = new PDFParse({ data: fileBuffer });
      try {
        const data = await parser.getText();
        extractedText = data?.text || '';
      } catch (err) {
        throw new Error('Could not extract readable text from PDF: ' + err.message);
      } finally {
        if (typeof parser.destroy === 'function') {
          await parser.destroy().catch(() => {});
        }
      }
    } else if (isReadablePlainText(fileBuffer)) {
      extractedText = fileBuffer.toString('utf8');
    } else {
      throw new Error('Invalid or corrupted PDF file.');
    }
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword' ||
    lowerPath.endsWith('.docx')
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      extractedText = result?.value || '';
    } catch (err) {
      throw new Error('Could not extract readable text from DOCX: ' + err.message);
    }
  } else if (isReadablePlainText(fileBuffer)) {
    extractedText = fileBuffer.toString('utf8');
  } else {
    throw new Error('Unsupported or unreadable file format.');
  }

  const cleanedText = extractedText.replace(/\u0000/g, '').trim();
  if (cleanedText.replace(/\s+/g, '').length < 30) {
    throw new Error(
      'No readable text could be extracted from this document. If it is a scanned image-only PDF, please upload a text-based PDF or DOCX.'
    );
  }

  return cleanedText;
}

module.exports = { parseResume };
