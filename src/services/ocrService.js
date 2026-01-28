import MlkitOcr from 'react-native-mlkit-ocr';
import {parseOCRDateToYYYYMMDD} from '../utils/dateUtils';

export const ocrService = {
  async processReceipt(imageUri) {
    try {
      const result = await MlkitOcr.detectFromUri(imageUri);
      if (result && result.length > 0) {
        const fullText = result.map(block => block.text).join('\n');
        const extractedData = this.extractReceiptData(fullText, result);
        
        return {
          success: true,
          rawText: fullText,
          blocks: result,
          data: extractedData,
        };
      } else {
        throw new Error('No text detected in image');
      }
    } catch (error) {
      console.error('OCR Error:', error);
      return {
        success: false,
        error: error.message || 'Failed to process receipt',
        data: null,
      };
    }
  },

  extractReceiptData(text, blocks = []) {
    const data = {
      amount: null,
      date: null,
      merchant: null,
      category: null,
      notes: null,
    };

    if (!text) return data;

    const lines = text.split('\n').filter(line => line.trim());

    const amountPatterns = [
      /(?:TOTAL|AMOUNT|SUBTOTAL|PAYABLE\s*AMOUNT|PAYABLE|DUE|BALANCE)[:\s]*[$₹€£]?\s*([\d,]+\.\d{2})/i,
      /(?:TOTAL|AMOUNT|SUBTOTAL|PAYABLE\s*AMOUNT|PAYABLE|DUE|BALANCE)[^0-9]*[$₹€£]?\s*([\d,]+\.\d{2})/i,
      /[$₹€£]\s*(\d+[.,]\d{2})/,
      /(\d+[.,]\d{2})\s*(?:USD|INR|EUR|GBP)/i,
      /\b(\d+\.\d{2})\b/,
      /\b(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\b/
    ];

    for (const pattern of amountPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const cleanAmount = match[1].replace(/,/g, '');
        const parsedAmount = parseFloat(cleanAmount);
        
        if (parsedAmount > 0 && parsedAmount < 1000000) {
          data.amount = parsedAmount.toFixed(2);
          break;
        }
      }
    }

    const datePatterns = [
      /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/,
      /\b(\d{4}[/-]\d{1,2}[/-]\d{1,2})\b/,
      /\b((?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Za-z]*[. ]\d{1,2}[, ]+\d{2,4})\b/i,
      /\b(\d{1,2}[ ]+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Za-z]*[ ]+\d{2,4})\b/i,
      /\b(\d{1,2}\.\d{1,2}\.\d{2,4})\b/,
    ];

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        data.date = match[1];
        break;
      }
    }

    const merchantPattern = /(?:Merchant|Vendor|Title|Store)[:\s]+(.+)/i;
    const merchantMatch = text.match(merchantPattern);
    if (merchantMatch && merchantMatch[1]) {
      data.merchant = merchantMatch[1].trim();
    }

    if (!data.merchant && lines.length > 0) {
      for (const line of lines) {
        const cleanLine = line.trim();
        const isLineItem = /.*\d+[.,]\d{2}\s*$/i.test(cleanLine);
        
        if (
          cleanLine.length > 3 &&
          !isLineItem && 
          !/TOTAL|DATE|TAX|RECEIPT|INVOICE|\d{3,}/i.test(cleanLine) &&
          !/^(Date|Time|Amount|Category|Categoty|Note|Total|Subtotal)[:]/i.test(cleanLine)
        ) {
          const dateIndex = cleanLine.search(/Date:|Time:/i);
          let merchantName = dateIndex > -1 ? cleanLine.substring(0, dateIndex).trim() : cleanLine;
          
          if (merchantName.length > 3) {
            data.merchant = merchantName.substring(0, 50);
            break;
          }
        }
      }
    }
      
    if (data.merchant) {
      data.merchant = data.merchant.replace(/[^a-zA-Z0-9\s&'-]/g, '').trim();
    }

    this.extractAdditionalInfo(text, data);

    return data;
  },

  extractAdditionalInfo(text, data) {
    const taxPattern = /(?:TAX|GST|VAT)[:\s]*[$₹€£]?\s*(\d+[.,]\d{2})/i;
    const taxMatch = text.match(taxPattern);
    if (taxMatch && taxMatch[1]) {
      data.tax = parseFloat(taxMatch[1].replace(/,/g, '')).toFixed(2);
    }

    const subtotalPattern = /(?:SUBTOTAL|SUB\s*TOTAL)[:\s]*[$₹€£]?\s*(\d+[.,]\d{2})/i;
    const subtotalMatch = text.match(subtotalPattern);
    if (subtotalMatch && subtotalMatch[1]) {
      data.subtotal = parseFloat(subtotalMatch[1].replace(/,/g, '')).toFixed(2);
    }

    const timePattern = /\b(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\b/i;
    const timeMatch = text.match(timePattern);
    if (timeMatch && timeMatch[1]) {
      data.time = timeMatch[1];
    }

    const phonePattern = /\b(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})\b/;
    const phoneMatch = text.match(phonePattern);
    if (phoneMatch && phoneMatch[1]) {
      data.phone = phoneMatch[1];
    }

    const categoryPattern = /(?:Category|Categoty|Type)[:\s]+(.+)/i;
    const categoryMatch = text.match(categoryPattern);
    if (categoryMatch && categoryMatch[1]) {
      data.category = categoryMatch[1].trim();
    } else {
      const lineItems = [];
      const lines = text.split('\n');
      
      for (const line of lines) {
        const cleanLine = line.trim();
        if (/\s+\d+[.,]\d{2}\s*$/i.test(cleanLine)) {
             if (!/TOTAL|AMOUNT|SUB|TAX|VAT|GST|DUE|PAYABLE/i.test(cleanLine)) {
                 lineItems.push(cleanLine);
             }
        }
      }
      
      if (lineItems.length > 0) {
          data.category = lineItems.join('\n');
      }
    }

    const notesPattern = /(?:Notes|Note|Memo|Terms)[:\s]+(.+)/i;
    const notesMatch = text.match(notesPattern);
    if (notesMatch && notesMatch[1]) {
      data.notes = notesMatch[1].trim();
    } else {
        const footerPattern = /(?:Please pay|Terms|Conditions).*/i;
        const footerMatch = text.match(footerPattern);
        if (footerMatch) {
            data.notes = footerMatch[0].trim();
        }
    }

    return data;
  },

  validateExtractedData(data) {
    const warnings = [];

    if (!data.amount) {
      warnings.push('Could not extract amount');
    }
    if (!data.date) {
      warnings.push('Could not extract date');
    }
    if (!data.merchant) {
      warnings.push('Could not extract merchant name');
    }
    if (!data.category) {
      warnings.push('Could not extract category');
    }

    return {
      isValid: warnings.length === 0,
      warnings,
      partialSuccess: warnings.length > 0 && warnings.length < 4,
    };
  },

  formatExtractedData(data) {
    if (!data) {
      return {
        title: '',
        amount: '',
        date: '',
        notes: '',
        category: '',
      };
    }
    const dateNormalized = data.date ? parseOCRDateToYYYYMMDD(data.date) : '';
    const amountStr = data.amount != null && data.amount !== '' ? String(data.amount) : '';
    const notesParts = [
      data.tax != null ? `Tax: $${data.tax}` : '',
      data.subtotal != null ? `Subtotal: $${data.subtotal}` : '',
      data.time ? `Time: ${data.time}` : '',
      data.phone ? `Phone: ${data.phone}` : '',
      data.notes ? String(data.notes) : '',
    ].filter(Boolean);
    return {
      title: data.merchant ? String(data.merchant).trim() : '',
      amount: amountStr,
      date: dateNormalized,
      notes: notesParts.join('\n'),
      category: data.category ? String(data.category).trim() : '',
    };
  },
};
