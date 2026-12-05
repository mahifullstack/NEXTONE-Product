/**
 * Quotation Template Service
 * Generates formatted document representations (HTML / Print layout data)
 */

const formatQuotationHtml = (quotation, customer) => {
  const itemsHtml = quotation.items
    .map(
      (item, index) => `
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
      <td style="padding: 8px; border: 1px solid #ddd;"><strong>${item.product}</strong><br/><small>${item.description || ''}</small></td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">₹${Number(item.rate).toFixed(2)}</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${item.discount || 0}%</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${item.tax_percentage || 18}%</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">₹${Number(item.amount).toFixed(2)}</td>
    </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Quotation - ${quotation.quotation_no} (v${quotation.version})</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #333; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0056b3; padding-bottom: 20px; }
    .company { font-size: 24px; font-weight: bold; color: #0056b3; }
    .quote-title { font-size: 20px; color: #555; text-align: right; }
    .info-section { display: flex; justify-content: space-between; margin: 30px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f2f2f2; padding: 10px; border: 1px solid #ddd; text-align: left; }
    .total-box { margin-top: 20px; float: right; width: 300px; }
    .terms { clear: both; margin-top: 50px; font-size: 13px; color: #666; }
  </style>
</head>
<body>
  <div class="header">
    <div class="company">NILTONE CRM</div>
    <div class="quote-title">
      QUOTATION<br/>
      <strong>${quotation.quotation_no}</strong> (v${quotation.version})<br/>
      <small>Date: ${new Date(quotation.createdAt || Date.now()).toLocaleDateString()}</small>
    </div>
  </div>

  <div class="info-section">
    <div>
      <strong>Customer:</strong><br/>
      ${customer ? customer.companyName : 'Customer'}<br/>
      ${customer ? customer.mobile : ''}<br/>
      ${customer ? customer.email || '' : ''}<br/>
      ${customer ? `${customer.city}, ${customer.country}` : ''}
    </div>
    <div style="text-align: right;">
      <strong>Status:</strong> ${quotation.status}<br/>
      <strong>Template:</strong> ${quotation.template_used}<br/>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 40px;">#</th>
        <th>Product & Specification</th>
        <th style="width: 60px; text-align: center;">Qty</th>
        <th style="width: 90px; text-align: right;">Rate</th>
        <th style="width: 70px; text-align: right;">Disc</th>
        <th style="width: 60px; text-align: right;">Tax</th>
        <th style="width: 110px; text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml}
    </tbody>
  </table>

  <div class="total-box">
    <table style="border: none;">
      <tr>
        <td><strong>Total Amount:</strong></td>
        <td style="text-align: right; font-size: 18px; color: #0056b3;"><strong>₹${Number(quotation.total_amount).toFixed(2)}</strong></td>
      </tr>
    </table>
  </div>

  <div class="terms">
    <strong>Terms & Conditions:</strong><br/>
    <pre style="font-family: inherit; white-space: pre-line;">${quotation.terms_and_conditions || 'Standard Terms Apply.'}</pre>
  </div>
</body>
</html>
  `.trim();
};

module.exports = {
  formatQuotationHtml,
};
