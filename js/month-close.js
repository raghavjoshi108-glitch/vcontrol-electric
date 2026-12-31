/**
 * V-CONTROL ELECTRIC — Month-End Closeout & Multi-Page Archive PDF Generator
 * Ported from V-CONTROL (NM) and adapted to V-CONTROL ELECTRIC's state schema.
 * Builds ONE complete offline A4 vector PDF archive, sends/shares to Director WhatsApp,
 * and supports archiving monthly transactions while PERMANENTLY preserving master data.
 */
window.MonthClose = (function () {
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

  function fmtInr(n) {
    return 'Rs. ' + Math.round(Number(n || 0)).toLocaleString('en-IN');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function currentMonthLabel() {
    return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  function computeSummary(state) {
    const st = state || {};
    const dealers = st.dealers || [];
    const inventory = st.inventory || [];
    const orders = st.orders || [];
    const tours = st.tourReports || [];
    const claims = st.tadaClaims || [];
    const leaves = st.leaveRequests || [];
    const tickets = st.serviceTickets || [];
    const electricians = st.electricians || [];
    const planner = st.plannerReminders || [];

    const totalDue = dealers.reduce((s, d) => s + (Number(d && d.due) || 0), 0);
    const critDue = dealers.filter((d) => Number(d && d.aging) > 30).reduce((s, d) => s + (Number(d && d.due) || 0), 0);
    const orderTotal = orders.reduce((s, o) => s + (Number(o && o.total) || 0), 0);
    const tourClaimTotal = tours.reduce((s, t) => s + (Number((t && (t.totalClaim ?? t.total ?? t.taDaTotal)) || 0)), 0);
    const tadaClaimsTotal = claims.reduce((s, c) => s + (Number((c && (c.total ?? c.amount)) || 0)), 0);
    const auditVerified = inventory.filter((p) => p && p.physicalQty != null && p.physicalQty !== '').length;
    const auditMismatched = inventory.filter((p) => p && p.physicalQty != null && p.physicalQty !== '' && Number(p.physicalQty) !== Number(p.stock)).length;

    return {
      dealersCount: dealers.length,
      productsCount: inventory.length,
      totalDue,
      critDue,
      ordersCount: orders.length,
      orderTotal,
      toursCount: tours.length,
      tourClaimTotal,
      claimsCount: claims.length,
      tadaClaimsTotal,
      leavesCount: leaves.length,
      auditVerified,
      auditMismatched,
      ticketsCount: tickets.length,
      electriciansCount: electricians.length,
      plannerCount: planner.length
    };
  }

  function generateMonthlyPdfBlob(state, monthLabel) {
    const st = state || {};
    const W = 595, H = 842, M = 32;
    const pages = [];
    let ops = [];
    let y = H - M;
    const label = monthLabel || currentMonthLabel();
    const sum = computeSummary(st);

    function text(x, yy, str, size = 9, bold = false) {
      ops.push('BT');
      ops.push(`/${bold ? 'F2' : 'F1'} ${size} Tf`);
      ops.push(`${x.toFixed(1)} ${yy.toFixed(1)} Td`);
      ops.push(`(${sanitizeAscii(str)}) Tj`);
      ops.push('ET');
    }
    function hline(yy) {
      ops.push(`0.5 w ${M} ${yy.toFixed(1)} m ${(W - M).toFixed(1)} ${yy.toFixed(1)} l S`);
    }
    function newPage() {
      if (ops.length) pages.push(ops.join('\n'));
      ops = [];
      y = H - M - 8;
      text(M, y, `V-CONTROL ELECTRIC - MONTHLY CLOSEOUT (${label})`, 10.5, true);
      text(W - M - 60, y, `Page ${pages.length + 1}`, 8.5, false);
      y -= 10;
      hline(y);
      y -= 16;
    }
    function ensureSpace(minNeeded = 28) {
      if (y - minNeeded < M + 20) newPage();
    }
    function sectionTitle(title) {
      ensureSpace(38);
      y -= 6;
      text(M, y, title, 10.5, true);
      y -= 6;
      hline(y);
      y -= 13;
    }
    function row(lineStr, size = 8.2, bold = false) {
      ensureSpace(13);
      text(M, y, String(lineStr || '').slice(0, 110), size, bold);
      y -= 11.5;
    }

    text(M, y - 10, 'V-CONTROL ELECTRIC - MONTHLY ARCHIVE REPORT', 15, true);
    y -= 26;
    text(M, y, `Nakshatra Marketing, Kalaburagi  |  Period: ${label}  |  Generated: ${new Date().toLocaleString('en-IN')}`, 8.2, false);
    y -= 10;
    hline(y);
    y -= 16;

    sectionTitle('1. EXECUTIVE SUMMARY');
    row(`Permanent Masters - Dealers: ${sum.dealersCount}  |  Stock SKUs: ${sum.productsCount}  |  Electricians: ${sum.electriciansCount}`);
    row(`Live Receivables (Tally): ${fmtInr(sum.totalDue)}  |  Critical Overdue (>30d): ${fmtInr(sum.critDue)}`);
    row(`Monthly Orders: ${sum.ordersCount} orders  |  Total Value: ${fmtInr(sum.orderTotal)}`);
    row(`Field Tours: ${sum.toursCount} logs  |  Tour TA/DA Est: ${fmtInr(sum.tourClaimTotal)}  |  Claims: ${sum.claimsCount} (${fmtInr(sum.tadaClaimsTotal)})`);
    row(`Physical Stock Audit: ${sum.auditVerified}/${sum.productsCount} counted  |  Variances: ${sum.auditMismatched}`);
    row(`Service Tickets: ${sum.ticketsCount}  |  Leave Requests: ${sum.leavesCount}  |  Planner Reminders: ${sum.plannerCount}`);

    sectionTitle(`2. ORDERS REGISTER (${sum.ordersCount})`);
    if (!(st.orders || []).length) row('No orders recorded in this period.');
    else {
      row('Order ID | Date | Dealer | Status | Qty | Total', 7.8, true);
      (st.orders || []).forEach((o) => {
        if (!o) return;
        row(`${o.id || '-'} | ${o.date || ''} | ${String(o.dealerName || '').slice(0, 28)} | ${o.status || ''} | ${o.qty || 0} | ${fmtInr(o.total)}`);
      });
    }

    sectionTitle(`3. FIELD TOURS & TA/DA CLAIMS (${sum.toursCount} tours, ${sum.claimsCount} claims)`);
    if (!(st.tourReports || []).length) row('No field tours logged.');
    else {
      row('Date | Employee | From -> To | KM | Total | Status', 7.8, true);
      (st.tourReports || []).forEach((t) => {
        if (!t) return;
        row(`${t.date || ''} | ${String(t.employee || '').slice(0, 14)} | ${String(t.fromPlace || '').slice(0, 16)} -> ${String(t.toPlace || '').slice(0, 16)} | ${t.km || 0} | ${fmtInr(t.totalClaim ?? t.total ?? 0)} | ${t.status || ''}`);
      });
    }

    sectionTitle(`4. PHYSICAL STOCK AUDIT & VARIANCES (${sum.productsCount} SKUs)`);
    if (!(st.inventory || []).length) row('No stock SKUs available.');
    else {
      row('Code | Product | Group | System Qty | Physical | Variance', 7.8, true);
      (st.inventory || []).forEach((p) => {
        if (!p) return;
        const has = p.physicalQty != null && p.physicalQty !== '';
        const diff = has ? Number(p.physicalQty) - Number(p.stock) : 'Pending';
        row(`${p.code || '-'} | ${String(p.name || '').slice(0, 30)} | ${String(p.category || '').slice(0, 16)} | ${p.stock || 0} ${p.unit || ''} | ${has ? p.physicalQty : '-'} | ${diff}`);
      });
    }

    sectionTitle(`5. DEALER MASTER & DUES SNAPSHOT (${sum.dealersCount} - PERMANENT)`);
    if (!(st.dealers || []).length) row('No dealers in master list.');
    else {
      row('Dealer | City | Phone | GSTIN | Due | Aging', 7.8, true);
      (st.dealers || []).forEach((d) => {
        if (!d) return;
        row(`${String(d.name || '').slice(0, 28)} | ${String(d.city || '').slice(0, 14)} | ${d.phone || '-'} | ${d.gstin || '-'} | ${fmtInr(d.due)} | ${d.aging || 0}d`);
      });
    }

    sectionTitle(`6. SERVICE TICKETS (${sum.ticketsCount})`);
    if (!(st.serviceTickets || []).length) row('No service tickets recorded.');
    else {
      (st.serviceTickets || []).forEach((t) => {
        if (!t) return;
        row(`${t.id || '-'} | ${String(t.callerName || t.dealer || '').slice(0, 22)} | ${String(t.issue || '').slice(0, 42)} | ${t.status || ''}`);
      });
    }

    sectionTitle(`7. ELECTRICIANS (${sum.electriciansCount}) & PLANNER REMINDERS (${sum.plannerCount})`);
    (st.electricians || []).slice(0, 60).forEach((e) => {
      if (!e) return;
      row(`Electrician: ${String(e.name || '').slice(0, 26)} | ${e.phone || '-'} | ${e.city || e.area || ''}`);
    });
    (st.plannerReminders || []).slice(0, 60).forEach((ev) => {
      if (!ev) return;
      row(`Planner: ${ev.date || ''} | ${String(ev.title || '').slice(0, 48)} | ${ev.owner || ev.scope || ''}`);
    });

    if (ops.length) pages.push(ops.join('\n'));

    // Multi-page PDF 1.4 binary assembly
    const objs = [];
    const pageIds = [];
    const fontRegularId = 3;
    const fontBoldId = 4;
    let nextId = 5;
    pages.forEach(() => {
      pageIds.push(nextId);
      nextId += 2; // page obj + content stream obj
    });

    objs.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
    objs.push(`2 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >> endobj`);
    objs.push(`${fontRegularId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`);
    objs.push(`${fontBoldId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj`);

    pages.forEach((stream, idx) => {
      const pId = pageIds[idx];
      const cId = pId + 1;
      objs.push(`${pId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${cId} 0 R >> endobj`);
      objs.push(`${cId} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`);
    });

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

  function printMonthlyReport(state, monthLabel) {
    const st = state || {};
    const label = monthLabel || currentMonthLabel();
    const sum = computeSummary(st);
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>V-CONTROL ELECTRIC Closeout - ${esc(label)}</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      body { font-family: system-ui, -apple-system, sans-serif; color: #111; font-size: 11px; }
      h1 { margin: 0 0 4px; font-size: 18px; border-bottom: 2px solid #D97706; padding-bottom: 6px; }
      h2 { font-size: 13px; margin: 14px 0 6px; color: #92400E; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 10px; }
      th, td { border: 1px solid #d1d5db; padding: 4px 6px; text-align: left; }
      th { background: #f3f4f6; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
      .kpi { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px; }
    </style></head><body>
      <h1>V-CONTROL ELECTRIC — Month-End Closeout (${esc(label)})</h1>
      <div class="grid">
        <div class="kpi"><strong>Dealers (Kept)</strong><br/>${sum.dealersCount} (${fmtInr(sum.totalDue)} due)</div>
        <div class="kpi"><strong>Orders</strong><br/>${sum.ordersCount} (${fmtInr(sum.orderTotal)})</div>
        <div class="kpi"><strong>Stock Audit</strong><br/>${sum.auditVerified}/${sum.productsCount} verified (${sum.auditMismatched} diff)</div>
      </div>
      <h2>Orders (${sum.ordersCount})</h2>
      <table><thead><tr><th>ID</th><th>Date</th><th>Dealer</th><th>Status</th><th>Total</th></tr></thead>
      <tbody>${(st.orders || []).map((o) => `<tr><td>${esc(o.id)}</td><td>${esc(o.date)}</td><td>${esc(o.dealerName)}</td><td>${esc(o.status)}</td><td>${fmtInr(o.total)}</td></tr>`).join('')}</tbody></table>
      <h2>Stock Audit (${sum.productsCount})</h2>
      <table><thead><tr><th>Code</th><th>Product</th><th>System</th><th>Physical</th><th>Variance</th></tr></thead>
      <tbody>${(st.inventory || []).map((p) => {
        const has = p.physicalQty != null && p.physicalQty !== '';
        const diff = has ? Number(p.physicalQty) - Number(p.stock) : 'Pending';
        return `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td>${p.stock}</td><td>${has ? p.physicalQty : '-'}</td><td>${diff}</td></tr>`;
      }).join('')}</tbody></table>
      <script>window.onload = function(){ window.print(); };</script>
    </body></html>`;
    const win = window.open('', '_blank');
    if (win) { win.document.write(html); win.document.close(); return true; }
    window.print();
    return false;
  }

  function downloadMonthlyPdf(state, monthLabel) {
    const label = monthLabel || currentMonthLabel();
    const safeSlug = String(label).replace(/[^a-z0-9]+/gi, '_');
    const blob = generateMonthlyPdfBlob(state, label);
    const fileName = `VCONTROL_ELECTRIC_Closeout_${safeSlug}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return fileName;
  }

  async function sendToOwnerWhatsApp(state, monthLabel, ownerPhone, onToast) {
    const label = monthLabel || currentMonthLabel();
    const safeSlug = String(label).replace(/[^a-z0-9]+/gi, '_');
    const blob = generateMonthlyPdfBlob(state, label);
    const fileName = `VCONTROL_ELECTRIC_Closeout_${safeSlug}.pdf`;
    const sum = computeSummary(state);
    const summaryText = `V-CONTROL ELECTRIC — Month-End Closeout (${label})\nOrders: ${sum.ordersCount} (${fmtInr(sum.orderTotal)})\nReceivables: ${fmtInr(sum.totalDue)} (>30d: ${fmtInr(sum.critDue)})\nTours: ${sum.toursCount} | TA/DA Claims: ${sum.claimsCount} (${fmtInr(sum.tadaClaimsTotal)})\nStock Audit: ${sum.auditVerified}/${sum.productsCount} verified (${sum.auditMismatched} variances)\nService Tickets: ${sum.ticketsCount}`;

    if (typeof File !== 'undefined' && navigator.canShare) {
      try {
        const file = new File([blob], fileName, { type: 'application/pdf' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: fileName, text: summaryText, files: [file] });
          if (onToast) onToast(`Shared ${fileName} via Share sheet / WhatsApp!`);
          return { sent: true, fileName };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return { sent: false, cancelled: true };
      }
    }

    downloadMonthlyPdf(state, label);
    const digits = String(ownerPhone || (state && state.settings && state.settings.helpline) || '').replace(/\D/g, '');
    const waTarget = digits.length >= 10 ? (digits.length === 10 ? '91' + digits : digits.slice(-12)) : '';
    window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener');
    if (onToast) onToast(`Downloaded ${fileName} & opened WhatsApp — attach the PDF!`);
    return { sent: true, fileName };
  }

  return { currentMonthLabel, computeSummary, generateMonthlyPdfBlob, downloadMonthlyPdf, printMonthlyReport, sendToOwnerWhatsApp };
})();
