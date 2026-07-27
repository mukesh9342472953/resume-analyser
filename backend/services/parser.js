const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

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

  if (mimeType === 'application/pdf' || filePath.endsWith('.pdf')) {
    try {
      const data = await pdfParse(fileBuffer);
      return data.text;
    } catch (err) {
      console.warn('pdf-parse failed, falling back to raw text extraction:', err.message);
      return fileBuffer.toString('utf8');
    }
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword' ||
    filePath.endsWith('.docx')
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      return result.value;
    } catch (err) {
      console.warn('mammoth parsing failed, falling back to raw text extraction:', err.message);
      return fileBuffer.toString('utf8');
    }
  } else {
    // Fallback: try plain text
    return fileBuffer.toString('utf8');
  }
}

module.exports = { parseResume };
