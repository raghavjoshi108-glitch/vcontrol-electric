/**
 * V-CONTROL ELECTRIC — Zero-Dependency Native Vector PDF Order Generator & WhatsApp Sharer
 * Ported from V-CONTROL (NM) and enhanced with per-line GST rates & V-CONTROL ELECTRIC branding.
 * Supports exact A4 (210 x 297 mm) and A5 (148 x 210 mm) formats offline in pure browser JS.
 */
window.OrderPDF = (function () {
  'use strict';

  function sanitizeAscii(str) {
    return String(str == null ? '' : str)
      .replace(/₹/g, 'Rs. ')
      .replace(/→/g, '->')
      .replace(/–|—/g, '-')
      .replace(/·/g, '|')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function fmtInrAscii(n) {
    return 'Rs. ' + Math.round(Number(n || 0)).toLocaleString('en-IN');
  }

  function computeTotals(order) {
    const lines = Array.isArray(order && order.lines) ? order.lines : [];
    let subtotal = 0;
    let gst = 0;
    lines.forEach((l) => {
      const qty = Number(l.qty || 0);
      const price = Number(l.price ?? l.rate ?? 0);
      const gstPct = l.gstPct !== undefined ? Number(l.gstPct) : (l.gst !== undefined ? Number(l.gst) : 18);
      const lineSub = qty * price;
      subtotal += lineSub;
      gst += lineSub * (gstPct / 100);
    });
    const roundSub = Math.round(subtotal);
    const roundGst = Math.round(gst);
    const total = order && Number(order.total) > 0 && !lines.length ? Math.round(Number(order.total)) : (roundSub + roundGst);
    return { lines, subtotal: roundSub, gst: roundGst, total };
  }

  function generatePdfBlob(order, format = 'A5') {
    const isA5 = String(format).toUpperCase() === 'A5';
    const W = isA5 ? 420 : 595; // pt (1/72 in)
    const H = isA5 ? 595 : 842;
    const M = isA5 ? 24 : 36;
    const fontBase = isA5 ? 9 : 11;
    const lineH = isA5 ? 13 : 16;

    const ops = [];
    const text = (x, y, str, size = fontBase, bold = false) => {
      ops.push('BT');
      ops.push(`/${bold ? 'F2' : 'F1'} ${size} Tf`);
      ops.push(`${x.toFixed(1)} ${y.toFixed(1)} Td`);
      ops.push(`(${sanitizeAscii(str)}) Tj`);
      ops.push('ET');
    };
    const hline = (y) => {
      ops.push(`0.6 w ${M} ${y.toFixed(1)} m ${(W - M).toFixed(1)} ${y.toFixed(1)} l S`);
    };

    let y = H - M - 8;
    text(M, y, 'V-CONTROL ELECTRIC - ORDER VOUCHER', isA5 ? 12.5 : 16.5, true);
    text(W - M - (isA5 ? 74 : 92), y, `FORMAT: ${isA5 ? 'A5' : 'A4'}`, fontBase, true);
    y -= lineH;
    text(M, y, 'Nakshatra Marketing, Kalaburagi, KA | app.vcontrol.in', isA5 ? 8 : 9, false);
    y -= lineH * 0.8;
    hline(y);
    y -= lineH * 1.1;

    const ord = order || {};
    text(M, y, `Order No: ${ord.id || 'DRAFT'}`, fontBase, true);
    text(W - M - (isA5 ? 115 : 140), y, `Date: ${ord.date || new Date().toISOString().slice(0, 10)}`, fontBase, false);
    y -= lineH;
    text(M, y, `Dealer: ${ord.dealer || ord.dealerName || 'N/A'}${ord.isNewDealer ? ' (NEW)' : ''}`, fontBase, true);
    y -= lineH;
    text(M, y, `GSTIN: ${ord.gstin || 'Unregistered / Pending'}    Mobile: ${ord.phone || 'N/A'}`, fontBase - 0.5, false);
    y -= lineH;
    if (ord.place) {
      text(M, y, `City / Route: ${ord.place}`, fontBase - 0.5, false);
      y -= lineH;
    }
    text(M, y, `Status: ${ord.status || 'Pending'}${ord.transporter ? ' | Transport: ' + ord.transporter : ''}${ord.lr ? ' | LR: ' + ord.lr : ''}`, fontBase - 0.5, false);
    y -= lineH * 0.8;
    hline(y);
    y -= lineH * 1.1;

    const colQty = W - M - (isA5 ? 142 : 192);
    const colRate = W - M - (isA5 ? 102 : 136);
    const colGst = W - M - (isA5 ? 64 : 84);
    const colAmt = W - M - (isA5 ? 36 : 46);
    text(M, y, 'Product Description', fontBase, true);
    text(colQty, y, 'Qty', fontBase, true);
    text(colRate, y, 'Rate', fontBase, true);
    text(colGst, y, 'GST', fontBase, true);
    text(colAmt, y, 'Total', fontBase, true);
    y -= lineH * 0.5;
    hline(y);
    y -= lineH;

    const { lines, subtotal, gst, total } = computeTotals(ord);
    const maxNameChars = isA5 ? 28 : 44;
    lines.forEach((ln) => {
      if (y < M + 100) return;
      const qty = Number(ln.qty || 0);
      const price = Number(ln.price ?? ln.rate ?? 0);
      const gstPct = ln.gstPct !== undefined ? Number(ln.gstPct) : (ln.gst !== undefined ? Number(ln.gst) : 18);
      const name = String(ln.name || ln.skuName || '').slice(0, maxNameChars);
      text(M, y, name, fontBase - 0.5, false);
      text(colQty, y, String(qty), fontBase - 0.5, false);
      text(colRate, y, String(Math.round(price)), fontBase - 0.5, false);
      text(colGst, y, `${gstPct}%`, fontBase - 0.5, false);
      text(colAmt, y, String(Math.round(qty * price * (1 + gstPct / 100))), fontBase - 0.5, false);
      y -= lineH;
    });

    y -= lineH * 0.3;
    hline(y);
    y -= lineH * 1.2;

    text(colRate - 50, y, 'Taxable Subtotal:', fontBase, false);
    text(colAmt - 18, y, fmtInrAscii(subtotal), fontBase, false);
    y -= lineH;
    text(colRate - 50, y, 'GST Total:', fontBase, false);
    text(colAmt - 18, y, fmtInrAscii(gst), fontBase, false);
    y -= lineH * 1.1;
    text(colRate - 50, y, 'Grand Total:', fontBase + 1, true);
    text(colAmt - 18, y, fmtInrAscii(total), fontBase + 1, true);

    const footY = M + 36;
    hline(footY + 26);
    text(M, footY, 'Dealer Signature', fontBase - 1, false);
    text(W - M - 115, footY, 'Authorized Signatory', fontBase - 1, false);
    text(M, M + 8, 'Generated offline by V-CONTROL ELECTRIC | Subject to TallyPrime Final Invoice', isA5 ? 6.8 : 8, false);

    const stream = ops.join('\n');
    const objs = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj`,
      '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
      `6 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objs.forEach((o) => {
      offsets.push(pdf.length);
      pdf += o + '\n';
    });
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objs.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  function downloadPdf(order, format = 'A5') {
    const fmt = String(format).toUpperCase() === 'A4' ? 'A4' : 'A5';
    const blob = generatePdfBlob(order, fmt);
    const fileName = `VCONTROL-ELECTRIC-${(order && order.id) || 'Order'}-${fmt}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return fileName;
  }

  async function shareWhatsAppPDF(order, format = 'A5', onToast) {
    const fmt = String(format).toUpperCase() === 'A4' ? 'A4' : 'A5';
    const blob = generatePdfBlob(order, fmt);
    const fileName = `VCONTROL-ELECTRIC-${(order && order.id) || 'Order'}-${fmt}.pdf`;
    const { total } = computeTotals(order);
    const summaryText = `V-CONTROL ELECTRIC Order ${(order && order.id) || 'DRAFT'} (${fmt} PDF)\nDealer: ${(order && (order.dealer || order.dealerName)) || 'N/A'}\nGSTIN: ${(order && order.gstin) || 'Pending'}\nTotal (incl. GST): Rs. ${total.toLocaleString('en-IN')}\nPlease find the attached ${fmt} PDF order voucher.`;

    if (typeof File !== 'undefined' && navigator.canShare) {
      try {
        const file = new File([blob], fileName, { type: 'application/pdf' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: fileName, text: summaryText, files: [file] });
          if (onToast) onToast(`Shared ${fmt} PDF via Share sheet / WhatsApp!`);
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    downloadPdf(order, fmt);
    const phoneDigits = String((order && order.phone) || '').replace(/\D/g, '');
    const waTarget = phoneDigits.length >= 10 ? (phoneDigits.length === 10 ? '91' + phoneDigits : phoneDigits) : '';
    window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener');
    if (onToast) onToast(`Downloaded ${fileName} & opened WhatsApp — attach the PDF!`);
  }

  return { generatePdfBlob, downloadPdf, shareWhatsAppPDF, computeTotals };
})();
