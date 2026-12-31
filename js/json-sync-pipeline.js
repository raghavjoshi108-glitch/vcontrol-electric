/* ==========================================================================
   V-CONTROL ELECTRIC — Reliable JSON Data Import & Sync Pipeline
   1. Upsert & Merge Logic (no duplicates: ID -> GSTIN -> Dealer Name)
   2. Explicit Schema / Field Mapping (never silently drops unknown keys)
   3. Strict Data Type Validation (numbers, ISO dates, phone, GSTIN, PIN)
   4. Null & Missing Field Handling (safe defaults, reject missing criticals)
   5. Controlled Batch Processing (100-250 records/batch, non-blocking)
   6. Row-Level Error Isolation & Logging (rowId, field, reason)
   7. Reconciliation Report (received, inserted, updated, failed, totals)
   ========================================================================== */
window.JsonSyncPipeline = (() => {
  'use strict';

  const FIELD_MAPPING = {
    id: ['id', 'customer_id', 'customerid', 'dealer_id', 'dealerid', 'party_code', 'partycode', 'ledger_code', 'ledgercode', 'unique_id', 'uniqueid', 'uid', 'code'],
    name: ['name', 'customer_name', 'customername', 'dealer_name', 'dealername', 'party_name', 'partyname', 'ledger_name', 'ledgername', 'mailing_name', 'mailingname', 'account_name', 'accountname'],
    phone: ['phone', 'phone_number', 'phonenumber', 'mobile', 'mobile_no', 'mobileno', 'mobile_number', 'mobilenumber', 'ledger_mobile', 'ledgermobile', 'contact', 'contact_no', 'contactno', 'whatsapp', 'tel', 'telephone'],
    gstin: ['gstin', 'gst_no', 'gstno', 'gst_number', 'gstnumber', 'party_gstin', 'partygstin', 'gst', 'tin'],
    due: ['due', 'outstanding', 'outstanding_balance', 'outstandingbalance', 'balance', 'closing_balance', 'closingbalance', 'pending_amount', 'pendingamount', 'opening_balance', 'openingbalance', 'amount', 'net_due', 'netdue', 'bill_amount', 'billamount', 'total_due', 'totaldue'],
    creditLimit: ['credit_limit', 'creditlimit', 'limit', 'max_credit', 'maxcredit'],
    creditDays: ['credit_days', 'creditdays', 'bill_credit_period', 'billcreditperiod', 'terms_days', 'termsdays', 'credit_period', 'creditperiod'],
    dueDate: ['due_date', 'duedate', 'bill_due_date', 'billduedate', 'payment_due_date', 'paymentduedate', 'bill_date', 'billdate'],
    overdueDays: ['overdue_days', 'overduedays', 'overdue', 'days_overdue', 'daysoverdue', 'age_days', 'agedays', 'ageing_days', 'ageingdays'],
    address: ['address', 'street', 'full_address', 'fulladdress', 'billing_address', 'billingaddress', 'ledger_address', 'ledgeraddress'],
    city: ['city', 'town', 'place', 'district', 'location', 'area', 'state'],
    pin: ['pin', 'pincode', 'pin_code', 'postal_code', 'postalcode', 'zip', 'zipcode'],
    assignedEmployee: ['assigned_employee', 'assignedemployee', 'employee', 'sales_person', 'salesperson', 'salesman', 'executive', 'rep']
  };

  // Build reverse lookup once: normalized source key -> canonical field name
  const KEY_TO_FIELD = Object.create(null);
  Object.keys(FIELD_MAPPING).forEach((field) => {
    FIELD_MAPPING[field].forEach((alias) => {
      KEY_TO_FIELD[normalizeKey(alias)] = field;
    });
  });

  const MONTHS = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };

  function normalizeKey(k) {
    return String(k || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function isNullLike(v) {
    if (v === null || v === undefined) return true;
    if (typeof v === 'string') {
      const s = v.trim().toLowerCase();
      return s === '' || s === 'null' || s === 'undefined' || s === 'n/a' || s === 'na' || s === '-' || s === '—';
    }
    return false;
  }

  function parseNumeric(val, fieldName) {
    if (isNullLike(val)) return { ok: true, value: null };
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return { ok: false, error: `${fieldName} is not a finite number` };
      return { ok: true, value: val };
    }
    let s = String(val).trim();
    const isCr = /\bcr\.?\s*$/i.test(s);
    const isDr = /\bdr\.?\s*$/i.test(s);
    s = s.replace(/[₹$,\s]/g, '').replace(/(dr|cr)\.?$/i, '');
    if (!/^-?\d+(\.\d+)?$/.test(s)) {
      return { ok: false, error: `${fieldName} expected numeric value, got "${val}"` };
    }
    let n = Number(s);
    if (!Number.isFinite(n)) return { ok: false, error: `${fieldName} overflow/invalid number "${val}"` };
    // In Tally, Sundry Debtor Dr = receivable (+), Cr = advance (-)
    if (isCr && n > 0) n = -n;
    if (isDr && n < 0) n = Math.abs(n);
    return { ok: true, value: n };
  }

  function parseDateISO(val) {
    if (isNullLike(val)) return { ok: true, value: null };
    const s = String(val).trim();

    // YYYY-MM-DD
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return checkValidYMD(Number(m[1]), Number(m[2]), Number(m[3]), s);

    // DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (m) {
      let yr = Number(m[3]);
      if (yr < 100) yr += yr < 70 ? 2000 : 1900;
      return checkValidYMD(yr, Number(m[2]), Number(m[1]), s);
    }

    // Tally DD-MMM-YYYY or DD-MMM-YY (e.g. 15-Nov-2026)
    m = s.match(/^(\d{1,2})[\/\-\s]([A-Za-z]{3,})[\/\-\s](\d{2,4})$/);
    if (m) {
      const mon = MONTHS[m[2].slice(0, 3).toLowerCase()];
      let yr = Number(m[3]);
      if (yr < 100) yr += yr < 70 ? 2000 : 1900;
      if (mon) return checkValidYMD(yr, mon, Number(m[1]), s);
    }

    return { ok: false, error: `dueDate invalid format "${s}" (use YYYY-MM-DD, DD/MM/YYYY, or DD-MMM-YYYY)` };
  }

  function checkValidYMD(y, mo, d, raw) {
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) {
      return { ok: false, error: `dueDate out of range "${raw}"` };
    }
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return { ok: false, error: `dueDate is not a valid calendar date "${raw}"` };
    }
    const mm = String(mo).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return { ok: true, value: `${y}-${mm}-${dd}` };
  }

  function normalizePhone(val) {
    if (isNullLike(val)) return { ok: true, value: null };
    const raw = String(val).trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 10) {
      return { ok: false, error: `phone must have at least 10 digits, got "${raw}"` };
    }
    const ten = digits.length > 10 ? digits.slice(-10) : digits;
    return { ok: true, value: '+91 ' + ten.slice(0, 5) + ' ' + ten.slice(5) };
  }

  function normalizeGstin(val) {
    if (isNullLike(val)) return { ok: true, value: null };
    const clean = String(val).trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[0-9A-Z]{15}$/.test(clean)) {
      return { ok: false, error: `gstin must be 15 alphanumeric characters, got "${val}"` };
    }
    return { ok: true, value: clean };
  }

  function normalizePin(val) {
    if (isNullLike(val)) return { ok: true, value: null };
    const digits = String(val).replace(/\D/g, '');
    if (digits.length !== 6) {
      return { ok: false, error: `pin must be 6 digits, got "${val}"` };
    }
    return { ok: true, value: digits };
  }

  function computeRisk(due, overdueDays) {
    if (overdueDays > 60 || due > 300000) return 'Critical';
    if (overdueDays > 30 || due > 150000) return 'High';
    if (overdueDays > 0 || due > 50000) return 'Watch';
    return 'Healthy';
  }

  function extractRowsFromJSON(rawInput) {
    let data = rawInput;
    if (typeof rawInput === 'string') {
      const cleaned = rawInput.replace(/^\uFEFF/, '').trim();
      if (!cleaned) throw new Error('Empty JSON input');
      data = JSON.parse(cleaned);
    }
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const candidates = ['dealers', 'customers', 'ledgers', 'records', 'data', 'items', 'rows', 'parties', 'ENVELOPE'];
      for (const key of candidates) {
        if (Array.isArray(data[key])) return data[key];
      }
      // Deep search first array of objects
      for (const key of Object.keys(data)) {
        if (Array.isArray(data[key]) && data[key].length && typeof data[key][0] === 'object') {
          return data[key];
        }
      }
      return [data];
    }
    throw new Error('JSON must be an array of objects or an object containing a records array');
  }

  function mapAndValidateRow(rawRow, rowIndex, options) {
    if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
      return { ok: false, rowIndex, rowId: `Row ${rowIndex + 1}`, field: 'row', reason: 'Row is not a JSON object' };
    }

    const mapped = {};
    const unmapped = [];
    const mappedPairs = [];

    Object.keys(rawRow).forEach((srcKey) => {
      const norm = normalizeKey(srcKey);
      const targetField = KEY_TO_FIELD[norm];
      if (targetField) {
        if (mapped[targetField] === undefined || isNullLike(mapped[targetField])) {
          mapped[targetField] = rawRow[srcKey];
          mappedPairs.push(`${srcKey} → ${targetField}`);
        }
      } else {
        unmapped.push(srcKey);
      }
    });

    const rowId = !isNullLike(mapped.id)
      ? String(mapped.id).trim()
      : (!isNullLike(mapped.name) ? String(mapped.name).trim() : (!isNullLike(mapped.gstin) ? String(mapped.gstin).trim() : `Row ${rowIndex + 1}`));

    // Critical required field: Customer / Dealer Name (unless updating an existing row matched by ID/GSTIN later)
    const cleanName = isNullLike(mapped.name) ? '' : String(mapped.name).trim().replace(/\s+/g, ' ');
    const hasUniqueId = !isNullLike(mapped.id) || !isNullLike(mapped.gstin);
    if (!cleanName && !hasUniqueId) {
      return { ok: false, rowIndex, rowId, field: 'name', reason: 'Missing critical required field: Dealer/Customer Name or Unique ID (Customer ID / GSTIN)', unmapped };
    }

    // Validate field types
    const dueRes = parseNumeric(mapped.due, 'due');
    if (!dueRes.ok) return { ok: false, rowIndex, rowId, field: 'due', reason: dueRes.error, unmapped };

    const limitRes = parseNumeric(mapped.creditLimit, 'creditLimit');
    if (!limitRes.ok) return { ok: false, rowIndex, rowId, field: 'creditLimit', reason: limitRes.error, unmapped };

    const daysRes = parseNumeric(mapped.creditDays, 'creditDays');
    if (!daysRes.ok) return { ok: false, rowIndex, rowId, field: 'creditDays', reason: daysRes.error, unmapped };

    const overdueRes = parseNumeric(mapped.overdueDays, 'overdueDays');
    if (!overdueRes.ok) return { ok: false, rowIndex, rowId, field: 'overdueDays', reason: overdueRes.error, unmapped };

    const dateRes = parseDateISO(mapped.dueDate);
    if (!dateRes.ok) return { ok: false, rowIndex, rowId, field: 'dueDate', reason: dateRes.error, unmapped };

    const phoneRes = normalizePhone(mapped.phone);
    if (!phoneRes.ok) return { ok: false, rowIndex, rowId, field: 'phone', reason: phoneRes.error, unmapped };

    const gstRes = normalizeGstin(mapped.gstin);
    if (!gstRes.ok) return { ok: false, rowIndex, rowId, field: 'gstin', reason: gstRes.error, unmapped };

    const pinRes = normalizePin(mapped.pin);
    if (!pinRes.ok) return { ok: false, rowIndex, rowId, field: 'pin', reason: pinRes.error, unmapped };

    if (options.requireStrictContact) {
      const miss = [];
      if (!gstRes.value) miss.push('gstin');
      if (!phoneRes.value) miss.push('phone');
      if (isNullLike(mapped.address) && isNullLike(mapped.city)) miss.push('address');
      if (miss.length) {
        return { ok: false, rowIndex, rowId, field: miss.join(','), reason: `Missing required contact field(s): ${miss.join(', ')}`, unmapped };
      }
    }

    const record = {
      id: isNullLike(mapped.id) ? null : String(mapped.id).trim(),
      name: cleanName || null,
      phone: phoneRes.value,
      gstin: gstRes.value,
      due: dueRes.value, // null if omitted (so upsert won't overwrite existing due unless provided)
      creditLimit: limitRes.value,
      creditDays: daysRes.value != null ? Math.max(0, Math.round(daysRes.value)) : null,
      dueDate: dateRes.value,
      overdueDays: overdueRes.value != null ? Math.max(0, Math.round(overdueRes.value)) : null,
      address: isNullLike(mapped.address) ? null : String(mapped.address).trim(),
      city: isNullLike(mapped.city) ? null : String(mapped.city).trim(),
      pin: pinRes.value,
      assignedEmployee: isNullLike(mapped.assignedEmployee) ? null : String(mapped.assignedEmployee).trim()
    };

    return { ok: true, rowIndex, rowId, record, unmapped, mappedPairs };
  }

  function buildIndexes(dealers) {
    const byId = new Map();
    const byGstin = new Map();
    const byName = new Map();
    dealers.forEach((d, idx) => {
      if (d.id) byId.set(String(d.id).trim().toLowerCase(), idx);
      if (d.gstin && /^[0-9A-Z]{15}$/.test(String(d.gstin).trim().toUpperCase())) {
        byGstin.set(String(d.gstin).trim().toUpperCase(), idx);
      }
      if (d.name) byName.set(String(d.name).trim().toLowerCase().replace(/\s+/g, ' '), idx);
    });
    return { byId, byGstin, byName };
  }

  function findExistingIndex(rec, indexes) {
    if (rec.id) {
      const k = rec.id.toLowerCase();
      if (indexes.byId.has(k)) return indexes.byId.get(k);
    }
    if (rec.gstin && indexes.byGstin.has(rec.gstin)) {
      return indexes.byGstin.get(rec.gstin);
    }
    if (rec.name) {
      const k = rec.name.toLowerCase().replace(/\s+/g, ' ');
      if (indexes.byName.has(k)) return indexes.byName.get(k);
    }
    return -1;
  }

  function indexDealer(d, idx, indexes) {
    if (d.id) indexes.byId.set(String(d.id).trim().toLowerCase(), idx);
    if (d.gstin && /^[0-9A-Z]{15}$/.test(String(d.gstin).trim().toUpperCase())) {
      indexes.byGstin.set(String(d.gstin).trim().toUpperCase(), idx);
    }
    if (d.name) indexes.byName.set(String(d.name).trim().toLowerCase().replace(/\s+/g, ' '), idx);
  }

  /**
   * Async batched upsert pipeline.
   * Mutates a cloned copy of existingDealers and returns { dealers, report }.
   */
  async function syncJsonBatch(rawInput, existingDealers, userOptions = {}) {
    const startedAt = new Date();
    const batchSize = Math.min(250, Math.max(100, Number(userOptions.batchSize || 150)));
    const options = {
      batchSize,
      requireStrictContact: !!userOptions.requireStrictContact,
      defaultEmployee: userOptions.defaultEmployee || '',
      onProgress: typeof userOptions.onProgress === 'function' ? userOptions.onProgress : null
    };

    const rows = extractRowsFromJSON(rawInput);
    const dealers = Array.isArray(existingDealers) ? existingDealers.map((d) => ({ ...d })) : [];
    const indexes = buildIndexes(dealers);

    const errors = [];
    const unmappedSet = new Set();
    const mappedExampleSet = new Set();
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    let sourceTotalOutstanding = 0;

    const totalBatches = Math.max(1, Math.ceil(rows.length / batchSize));

    for (let b = 0; b < totalBatches; b++) {
      const start = b * batchSize;
      const end = Math.min(rows.length, start + batchSize);

      for (let i = start; i < end; i++) {
        try {
          const result = mapAndValidateRow(rows[i], i, options);
          if (result.unmapped) result.unmapped.forEach((k) => unmappedSet.add(k));
          if (result.mappedPairs) result.mappedPairs.forEach((p) => { if (mappedExampleSet.size < 30) mappedExampleSet.add(p); });

          if (!result.ok) {
            errors.push({
              rowIndex: i + 1,
              rowId: result.rowId,
              field: result.field,
              reason: result.reason
            });
            continue;
          }

          const rec = result.record;
          if (rec.due != null) sourceTotalOutstanding += rec.due;

          const existingIdx = findExistingIndex(rec, indexes);
          if (existingIdx >= 0) {
            const target = dealers[existingIdx];
            let changed = false;

            const textFields = ['name', 'phone', 'gstin', 'dueDate', 'address', 'city'];
            textFields.forEach((f) => {
              if (rec[f] != null && rec[f] !== target[f]) {
                target[f] = rec[f];
                changed = true;
              }
            });

            if (rec.due != null && Number(target.due || 0) !== rec.due) {
              target.due = rec.due;
              changed = true;
            }
            if (rec.creditLimit != null && Number(target.limit || 0) !== rec.creditLimit) {
              target.limit = rec.creditLimit;
              changed = true;
            }
            if (rec.creditDays != null && Number(target.creditDays || 0) !== rec.creditDays) {
              target.creditDays = rec.creditDays;
              changed = true;
            }
            if (rec.overdueDays != null && Number(target.aging || 0) !== rec.overdueDays) {
              target.aging = rec.overdueDays;
              changed = true;
            }
            if (!target.city && target.address) target.city = target.address;
            if (rec.pin && !target.pincode) { target.pincode = rec.pin; changed = true; }
            if (rec.assignedEmployee && !target.assignedTo) { target.assignedTo = rec.assignedEmployee; changed = true; }
            target.risk = computeRisk(Number(target.due || 0), Number(target.aging || 0));
            indexDealer(target, existingIdx, indexes);

            if (changed) updated++;
            else unchanged++;
          } else {
            if (!rec.name) {
              errors.push({
                rowIndex: i + 1,
                rowId: result.rowId,
                field: 'name',
                reason: 'New record is missing critical Dealer/Customer Name (no existing match found for ID/GSTIN)'
              });
              continue;
            }
            const nextId = rec.id || ('D-' + (100 + dealers.length + 1));
            const due = rec.due != null ? rec.due : 0;
            const overdueDays = rec.overdueDays != null ? rec.overdueDays : 0;
            const newDealer = {
              id: nextId,
              name: rec.name,
              phone: rec.phone || '',
              gstin: rec.gstin || '',
              address: rec.address || rec.city || '',
              city: rec.city || rec.address || '',
              limit: rec.creditLimit != null ? rec.creditLimit : 100000,
              pincode: rec.pin || '',
              pin: (typeof generateStrong6Pin === 'function' ? generateStrong6Pin() : String(100000 + Math.floor(Math.random() * 899999))),
              discountPct: 0,
              creditDays: rec.creditDays != null ? rec.creditDays : 30,
              due,
              dueDate: rec.dueDate || '',
              aging: overdueDays,
              risk: computeRisk(due, overdueDays),
              assignedTo: rec.assignedEmployee || options.defaultEmployee || 'Suresh'
            };
            const newIdx = dealers.length;
            dealers.push(newDealer);
            indexDealer(newDealer, newIdx, indexes);
            inserted++;
          }
        } catch (err) {
          errors.push({
            rowIndex: i + 1,
            rowId: `Row ${i + 1}`,
            field: 'unexpected',
            reason: err && err.message ? err.message : String(err)
          });
        }
      }

      if (options.onProgress) {
        options.onProgress({
          done: end,
          total: rows.length,
          batchIndex: b + 1,
          totalBatches
        });
      }
      // Yield to event loop between batches to prevent UI freezes / timeouts
      if (b < totalBatches - 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const syncedTotalOutstanding = dealers.reduce((s, d) => s + Number(d.due || 0), 0);
    const finishedAt = new Date();

    const report = {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: Math.max(0, finishedAt - startedAt),
      batchSize,
      totalBatches,
      totalReceived: rows.length,
      inserted,
      updated,
      unchanged,
      failed: errors.length,
      sourceTotalOutstanding: Math.round(sourceTotalOutstanding * 100) / 100,
      syncedTotalOutstanding: Math.round(syncedTotalOutstanding * 100) / 100,
      unmappedKeys: Array.from(unmappedSet),
      mappedKeyExamples: Array.from(mappedExampleSet),
      errors
    };

    return { dealers, report };
  }

  function errorsToCsv(errors) {
    const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Row #', 'Row Identifier', 'Field', 'Reason'].map(escCsv).join(',');
    const lines = (errors || []).map((e) => [e.rowIndex, e.rowId, e.field, e.reason].map(escCsv).join(','));
    return [header, ...lines].join('\n');
  }

  return {
    FIELD_MAPPING,
    syncJsonBatch,
    extractRowsFromJSON,
    mapAndValidateRow,
    parseNumeric,
    parseDateISO,
    normalizePhone,
    normalizeGstin,
    errorsToCsv
  };
})();
