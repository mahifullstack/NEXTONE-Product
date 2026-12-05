const PDFDocument = require('pdfkit');

/**
 * Formats a number into Indian Rupee currency format (e.g. 12,345.00)
 */
const formatCurrency = (num) => {
  if (num === undefined || num === null || isNaN(num)) return '0.00';
  return Number(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * Formats a Date object to YYYY-MM-DD string
 */
const formatDate = (date) => {
  if (!date) return '-';
  const d = new Date(date);
  return isNaN(d.getTime()) ? '-' : d.toISOString().split('T')[0];
};

/**
 * Generates a professional, print-ready PDF buffer for a Niltone quotation
 * @param {Object} quotation - Populated quotation document
 * @param {Object} [customer] - Optional populated customer document
 * @returns {Promise<Buffer>}
 */
const generateQuotationPdfBuffer = (quotation, customer = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Quotation ${quotation.quotationNo}`,
          Author: 'Niltone Powder Coating',
          Subject: `Quotation for ${quotation.companyName || (customer && customer.companyName) || 'Customer'}`,
        },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      const primaryColor = '#1e3a8a'; // Deep Navy Blue
      const secondaryColor = '#475569'; // Slate
      const borderColor = '#cbd5e1'; // Light Grey
      const lightBg = '#f8fafc'; // Off-white
      const leftMargin = 40;
      const rightMargin = 555;
      const pageWidth = rightMargin - leftMargin;

      // ==========================================
      // 1. Header Banner
      // ==========================================
      doc.rect(leftMargin, 35, pageWidth, 60).fill(lightBg);
      doc.rect(leftMargin, 35, 6, 60).fill(primaryColor);

      doc.fillColor(primaryColor).fontSize(22).font('Helvetica-Bold');
      doc.text('NILTONE', leftMargin + 18, 45);

      doc.fillColor(secondaryColor).fontSize(9).font('Helvetica');
      doc.text('Custom Powder Coating & Surface Finishing Solutions', leftMargin + 18, 70);

      doc.fillColor(primaryColor).fontSize(18).font('Helvetica-Bold');
      doc.text('QUOTATION', rightMargin - 150, 45, { width: 140, align: 'right' });

      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold');
      doc.text(quotation.quotationNo || 'QT-00000', rightMargin - 150, 68, { width: 140, align: 'right' });

      let currentY = 108;

      // ==========================================
      // 2. Meta Details & Status
      // ==========================================
      doc.rect(leftMargin, currentY, pageWidth, 28).strokeColor(borderColor).stroke();

      doc.fillColor(secondaryColor).fontSize(9).font('Helvetica-Bold');
      doc.text('Date:', leftMargin + 10, currentY + 9);
      doc.font('Helvetica').fillColor('#0f172a');
      doc.text(formatDate(quotation.quotationDate), leftMargin + 40, currentY + 9);

      doc.font('Helvetica-Bold').fillColor(secondaryColor);
      doc.text('Valid Until:', leftMargin + 130, currentY + 9);
      doc.font('Helvetica').fillColor('#0f172a');
      doc.text(formatDate(quotation.validUntil), leftMargin + 185, currentY + 9);

      doc.font('Helvetica-Bold').fillColor(secondaryColor);
      doc.text('Revision:', leftMargin + 285, currentY + 9);
      doc.font('Helvetica').fillColor('#0f172a');
      doc.text(`v${quotation.revisionNumber || 0}`, leftMargin + 335, currentY + 9);

      doc.font('Helvetica-Bold').fillColor(secondaryColor);
      doc.text('Status:', leftMargin + 395, currentY + 9);

      const statusColor =
        quotation.status === 'APPROVED' || quotation.status === 'ACCEPTED'
          ? '#16a34a'
          : quotation.status === 'SENT'
          ? '#2563eb'
          : quotation.status === 'REJECTED' || quotation.status === 'CANCELLED'
          ? '#dc2626'
          : '#d97706';

      doc.font('Helvetica-Bold').fillColor(statusColor);
      doc.text(quotation.status || 'DRAFT', leftMargin + 435, currentY + 9);

      currentY += 38;

      // ==========================================
      // 3. Customer & Supplier Info Boxes
      // ==========================================
      const boxWidth = (pageWidth - 15) / 2;
      const boxHeight = 100;

      // Customer Box (Left)
      doc.rect(leftMargin, currentY, boxWidth, boxHeight).strokeColor(borderColor).stroke();
      doc.rect(leftMargin, currentY, boxWidth, 20).fill('#f1f5f9');
      doc.fillColor(primaryColor).fontSize(9).font('Helvetica-Bold');
      doc.text('QUOTATION TO (CUSTOMER)', leftMargin + 10, currentY + 6);

      const custCompany = quotation.companyName || (customer && customer.companyName) || 'N/A';
      const custCode = quotation.customerCode || (customer && customer.customerCode) || '-';
      const niltoneCode = (customer && customer.niltoneCode) || '-';
      const contactPerson = quotation.contactPerson || (customer && customer.contactPersons && customer.contactPersons[0]) || {};
      const billingAddr = (customer && customer.billingAddress) || {};
      const gstNum = (customer && customer.gstDetails && customer.gstDetails.gstNumber) || '-';

      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold');
      doc.text(custCompany, leftMargin + 10, currentY + 26, { width: boxWidth - 20, ellipsis: true });

      doc.fontSize(8).font('Helvetica').fillColor(secondaryColor);
      doc.text(`Customer Code: ${custCode}  |  Niltone Code: ${niltoneCode}`, leftMargin + 10, currentY + 41);
      doc.text(`Contact: ${contactPerson.name || '-'} (${contactPerson.mobile || '-'})`, leftMargin + 10, currentY + 53);
      doc.text(`GSTIN: ${gstNum}`, leftMargin + 10, currentY + 65);

      const addrStr = [billingAddr.addressLine1, billingAddr.city, billingAddr.state, billingAddr.pincode]
        .filter(Boolean)
        .join(', ');
      doc.text(`Address: ${addrStr || '-'}`, leftMargin + 10, currentY + 77, {
        width: boxWidth - 20,
        height: 18,
        ellipsis: true,
      });

      // Supplier / Niltone Box (Right)
      const rightBoxX = leftMargin + boxWidth + 15;
      doc.rect(rightBoxX, currentY, boxWidth, boxHeight).strokeColor(borderColor).stroke();
      doc.rect(rightBoxX, currentY, boxWidth, 20).fill('#f1f5f9');
      doc.fillColor(primaryColor).fontSize(9).font('Helvetica-Bold');
      doc.text('ISSUED BY', rightBoxX + 10, currentY + 6);

      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold');
      doc.text('NILTONE POWDER COATING', rightBoxX + 10, currentY + 26);

      doc.fontSize(8).font('Helvetica').fillColor(secondaryColor);
      doc.text('GIDC Industrial Area', rightBoxX + 10, currentY + 41);
      doc.text('Gujarat, India', rightBoxX + 10, currentY + 53);
      doc.text('Phone: +91 63511 78511', rightBoxX + 10, currentY + 65);
      doc.text('Email: info@niltone.com', rightBoxX + 10, currentY + 77);

      currentY += boxHeight + 15;

      // ==========================================
      // 4. Line Items Table
      // ==========================================
      const col = {
        sr: { x: leftMargin, w: 25 },
        desc: { x: leftMargin + 25, w: 190 },
        uom: { x: leftMargin + 215, w: 50 },
        qty: { x: leftMargin + 265, w: 45 },
        rate: { x: leftMargin + 310, w: 55 },
        disc: { x: leftMargin + 365, w: 40 },
        tax: { x: leftMargin + 405, w: 40 },
        amt: { x: leftMargin + 445, w: 70 },
      };

      // Table Header Row
      doc.rect(leftMargin, currentY, pageWidth, 20).fill(primaryColor);
      doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold');
      doc.text('#', col.sr.x + 3, currentY + 6, { width: col.sr.w, align: 'center' });
      doc.text('Product / Description', col.desc.x + 5, currentY + 6, { width: col.desc.w });
      doc.text('UOM', col.uom.x, currentY + 6, { width: col.uom.w, align: 'center' });
      doc.text('Qty', col.qty.x, currentY + 6, { width: col.qty.w, align: 'right' });
      doc.text('Rate', col.rate.x, currentY + 6, { width: col.rate.w, align: 'right' });
      doc.text('Disc%', col.disc.x, currentY + 6, { width: col.disc.w, align: 'right' });
      doc.text('Tax%', col.tax.x, currentY + 6, { width: col.tax.w, align: 'right' });
      doc.text('Amount (₹)', col.amt.x, currentY + 6, { width: col.amt.w, align: 'right' });

      currentY += 20;

      // Table Items
      const items = Array.isArray(quotation.items) ? quotation.items : [];
      doc.font('Helvetica').fontSize(8);

      items.forEach((item, index) => {
        // Page break guard
        if (currentY > 680) {
          doc.addPage();
          currentY = 40;
        }

        const niltoneColorVal = item.colourCode || item.colorCode || item.colour || item.color || item.niltoneColor || item.niltoneColour || '';
        const subtitleSnippets = [
          item.customerColourCode ? `Cust Color: ${item.customerColourCode}` : '',
          niltoneColorVal ? `Color: ${niltoneColorVal}` : '',
          item.sizeMm ? `Dim: ${item.sizeMm}` : '',
        ].filter(Boolean);

        const hasSubtitles = subtitleSnippets.length > 0;
        const rowHeight = hasSubtitles ? 28 : 22;

        const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(leftMargin, currentY, pageWidth, rowHeight).fill(rowBg);
        doc.rect(leftMargin, currentY, pageWidth, rowHeight).strokeColor(borderColor).stroke();

        doc.fillColor('#0f172a');
        doc.text(String(index + 1), col.sr.x + 3, currentY + 6, { width: col.sr.w, align: 'center' });

        const titleText = item.productOrService || item.description || 'Item';
        doc.font('Helvetica-Bold').text(titleText, col.desc.x + 5, currentY + 5, {
          width: col.desc.w - 8,
          ellipsis: true,
        });

        if (hasSubtitles) {
          doc.fontSize(7).font('Helvetica').fillColor('#64748b');
          doc.text(subtitleSnippets.join('  |  '), col.desc.x + 5, currentY + 16, {
            width: col.desc.w - 8,
            ellipsis: true,
          });
          doc.fontSize(8).fillColor('#0f172a');
        }

        doc.font('Helvetica');
        doc.text(item.uom || item.unit || 'PCS', col.uom.x, currentY + 6, { width: col.uom.w, align: 'center' });
        doc.text(String(item.quantity), col.qty.x, currentY + 6, { width: col.qty.w, align: 'right' });
        doc.text(formatCurrency(item.rate), col.rate.x, currentY + 6, { width: col.rate.w, align: 'right' });
        doc.text(`${item.discount || 0}%`, col.disc.x, currentY + 6, { width: col.disc.w, align: 'right' });
        doc.text(`${item.taxPercent || 18}%`, col.tax.x, currentY + 6, { width: col.tax.w, align: 'right' });
        doc.text(formatCurrency(item.amount), col.amt.x, currentY + 6, { width: col.amt.w, align: 'right' });

        currentY += rowHeight;
      });

      currentY += 10;

      // ==========================================
      // 5. Commercial Terms (Left) & Totals (Right)
      // ==========================================
      if (currentY > 640) {
        doc.addPage();
        currentY = 40;
      }

      const summaryWidth = 200;
      const summaryX = rightMargin - summaryWidth;
      const termsWidth = summaryX - leftMargin - 15;

      // Terms Block (Left)
      doc.rect(leftMargin, currentY, termsWidth, 120).strokeColor(borderColor).stroke();
      doc.rect(leftMargin, currentY, termsWidth, 18).fill('#f1f5f9');
      doc.fillColor(primaryColor).fontSize(8).font('Helvetica-Bold');
      doc.text('TERMS & CONDITIONS', leftMargin + 8, currentY + 5);

      doc.fillColor(secondaryColor).fontSize(7.5).font('Helvetica');
      doc.text(`Payment Terms: ${quotation.paymentTerms || '50% advance, 50% on delivery'}`, leftMargin + 8, currentY + 24, {
        width: termsWidth - 16,
      });
      doc.text(`Delivery Terms: ${quotation.deliveryTerms || 'As discussed'}`, leftMargin + 8, currentY + 38, {
        width: termsWidth - 16,
      });

      const tc = quotation.termsAndConditions || '1. Quotation valid until validity date.\n2. Taxes extra as applicable.';
      doc.text(`Terms:\n${tc}`, leftMargin + 8, currentY + 52, {
        width: termsWidth - 16,
        height: 40,
        ellipsis: true,
      });

      if (quotation.notes) {
        doc.text(`Notes: ${quotation.notes}`, leftMargin + 8, currentY + 96, {
          width: termsWidth - 16,
          ellipsis: true,
        });
      }

      // Summary Block (Right)
      doc.rect(summaryX, currentY, summaryWidth, 120).strokeColor(borderColor).stroke();

      const summaryLine = (label, val, y, isBold = false) => {
        doc.font(isBold ? 'Helvetica-Bold' : 'Helvetica').fontSize(isBold ? 9 : 8.5);
        doc.fillColor(isBold ? primaryColor : secondaryColor);
        doc.text(label, summaryX + 10, y);
        doc.text(`₹ ${formatCurrency(val)}`, summaryX + 90, y, { width: summaryWidth - 100, align: 'right' });
      };

      summaryLine('Subtotal:', quotation.subtotal, currentY + 10);
      summaryLine('Discount:', quotation.discountTotal, currentY + 28);
      summaryLine('Taxable Amount:', quotation.taxableAmount, currentY + 46);
      summaryLine('Total Tax (GST):', quotation.taxTotal, currentY + 64);

      // Grand Total Highlight
      doc.rect(summaryX, currentY + 84, summaryWidth, 36).fill('#f1f5f9');
      doc.rect(summaryX, currentY + 84, summaryWidth, 36).strokeColor(primaryColor).stroke();
      doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold');
      doc.text('Grand Total:', summaryX + 10, currentY + 97);
      doc.text(`₹ ${formatCurrency(quotation.grandTotal)}`, summaryX + 90, currentY + 97, {
        width: summaryWidth - 100,
        align: 'right',
      });

      currentY += 135;

      // ==========================================
      // 6. Sign-off & Footer
      // ==========================================
      if (currentY > 740) {
        doc.addPage();
        currentY = 40;
      }

      doc.fillColor(secondaryColor).fontSize(8).font('Helvetica');
      doc.text('This is a computer-generated quotation.', leftMargin, currentY + 25);

      doc.fillColor(primaryColor).fontSize(8.5).font('Helvetica-Bold');
      doc.text('For NILTONE POWDER COATING', rightMargin - 160, currentY + 10, { width: 150, align: 'right' });
      doc.fillColor(secondaryColor).fontSize(8).font('Helvetica');
      doc.text('Authorized Signatory', rightMargin - 160, currentY + 35, { width: 150, align: 'right' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = {
  generateQuotationPdfBuffer,
};
