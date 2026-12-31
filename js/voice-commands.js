/**
 * V-CONTROL ELECTRIC — Voice Interaction / Dictation Command Engine
 * Ported from V-CONTROL (NM) and adapted to V-CONTROL ELECTRIC tabs & state schema.
 * Speech-to-text INPUT ONLY — previews every data change before applying.
 */
window.VoiceCommands = (function () {
  'use strict';

  const SpeechRec = (typeof window !== 'undefined') ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
  let activeRec = null;

  function isSupported() {
    return !!SpeechRec;
  }

  function startListening(lang, onResult, onStatus) {
    if (!SpeechRec) {
      if (onStatus) onStatus(false, 'Microphone dictation not supported in this browser — type your command below.');
      return false;
    }
    stopListening();
    try {
      const rec = new SpeechRec();
      activeRec = rec;
      rec.lang = lang || 'en-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = () => onStatus && onStatus(true, 'Listening... speak your command clearly.');
      rec.onresult = (ev) => {
        let transcript = '';
        let isFinal = false;
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          transcript += ev.results[i][0].transcript;
          if (ev.results[i].isFinal) isFinal = true;
        }
        if (onResult) onResult(transcript.trim(), isFinal);
      };
      rec.onerror = (ev) => onStatus && onStatus(false, `Mic stopped: ${ev.error || 'permission denied'}`);
      rec.onend = () => {
        if (activeRec === rec) activeRec = null;
        if (onStatus) onStatus(false, 'Ready — tap Mic to dictate again.');
      };
      rec.start();
      return true;
    } catch (err) {
      if (onStatus) onStatus(false, 'Could not start microphone: ' + (err.message || err));
      return false;
    }
  }

  function stopListening() {
    if (activeRec) {
      try { activeRec.stop(); } catch (_) {}
      activeRec = null;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function findProduct(state, query) {
    const q = norm(query);
    if (!q) return null;
    const words = q.split(' ').filter((w) => w.length >= 2);
    const list = (state && state.inventory) || [];
    return list.find((p) => {
      if (!p) return false;
      const hay = norm(`${p.name || ''} ${p.code || ''} ${p.hsn || ''}`);
      return hay.includes(q) || (words.length && words.every((w) => hay.includes(w)));
    }) || list.find((p) => {
      if (!p) return false;
      const hay = norm(`${p.name || ''} ${p.code || ''}`);
      return words.some((w) => w.length >= 3 && hay.includes(w));
    }) || null;
  }

  function findDealer(state, query, roleId, roleName) {
    const q = norm(query);
    if (!q) return null;
    const all = (state && state.dealers) || [];
    const pool = roleId === 'sales'
      ? all.filter((d) => d && String(d.assignedTo || '').toLowerCase() === String(roleName || '').toLowerCase())
      : all;
    const words = q.split(' ').filter((w) => w.length >= 2);
    return pool.find((d) => {
      if (!d) return false;
      const hay = norm(`${d.name || ''} ${d.city || ''} ${d.taluk || ''}`);
      return hay.includes(q) || (words.length && words.every((w) => hay.includes(w)));
    }) || pool.find((d) => {
      if (!d) return false;
      const hay = norm(d.name || '');
      return words.some((w) => w.length >= 3 && hay.includes(w));
    }) || null;
  }

  function parseCommand(rawText, state, roleId, roleName) {
    const text = String(rawText || '').trim();
    const lower = text.toLowerCase();
    if (!text) return { type: 'empty', summary: 'Speak or type a command first.' };

    // 1) Navigation commands mapped to V-CONTROL ELECTRIC tab IDs
    const navMap = [
      { keys: ['month close', 'month end', 'monthly report', 'close month', 'monthly pdf'], tab: 'monthClose', label: 'Month-End Closeout', ownerOnly: true },
      { keys: ['tally sync', 'tally', 'import', 'hygiene'], tab: 'tallySync', label: 'Tally Sync Center' },
      { keys: ['dashboard', 'home', 'command center'], tab: 'dashboard', label: 'Dashboard' },
      { keys: ['orders', 'dispatch', 'pipeline'], tab: 'orders', label: 'Orders & Dispatch' },
      { keys: ['dealers', 'dealer list'], tab: 'dealers', label: 'Dealers' },
      { keys: ['market', 'prospect', 'electrician'], tab: 'marketHub', label: 'Prospects & Electricians' },
      { keys: ['stock audit', 'physical audit', 'audit'], tab: 'inventory', subView: 'audit', label: 'Physical Stock Audit' },
      { keys: ['stock', 'godown', 'inventory'], tab: 'inventory', label: 'Godown Stock' },
      { keys: ['employee', 'targets', 'kyc', 'team', 'staff'], tab: 'targets', label: 'Employees & Targets' },
      { keys: ['whatsapp', 'inbox', 'chats'], tab: 'waInbox', label: 'WhatsApp Inbox' },
      { keys: ['gmail', 'email', 'mail'], tab: 'gmailHub', label: 'Gmail Hub' },
      { keys: ['news', 'radar', 'industry'], tab: 'industryNews', label: 'Live News' },
      { keys: ['greeting', 'festival', 'broadcast'], tab: 'greetings', label: 'Festival Greetings' },
      { keys: ['offer', 'scheme', 'pin', 'growth'], tab: 'growth', label: 'Offers, Service & PINs' },
      { keys: ['planner', 'calendar', 'schedule'], tab: 'planner', label: 'Planner Calendar' },
      { keys: ['tour', 'visit', 'ta da'], tab: 'tourVisits', label: 'Tour Visits & TA/DA' },
      { keys: ['service', 'ticket', 'warranty'], tab: 'serviceDesk', label: 'Service Desk' },
      { keys: ['leave', 'holiday'], tab: 'leaves', label: 'Leaves' }
    ];
    if (/^(open|go to|show|navigate to|view)\b/.test(lower) && !/\b(order for|stock of|phone of)\b/.test(lower)) {
      for (const n of navMap) {
        if (n.keys.some((k) => lower.includes(k))) {
          if (n.ownerOnly && roleId !== 'owner') {
            return { type: 'denied', summary: `"${n.label}" is restricted to Director only.` };
          }
          return { type: 'navigate', tab: n.tab, subView: n.subView || '', summary: `Open ${n.label}`, needsConfirm: false };
        }
      }
    }

    // 2) Update physical stock count: "update stock of <product> to <qty>"
    let m = text.match(/(?:update|set|change|count)\s+(?:physical\s+)?(?:stock|count|qty|quantity)\s+(?:of|for)\s+(.+?)\s+(?:to|as|=)\s+(\d+)/i);
    if (m) {
      const prod = findProduct(state, m[1]);
      const qty = Math.max(0, Number(m[2]));
      if (!prod) return { type: 'not_found', summary: `Could not find SKU matching "${m[1]}".` };
      return {
        type: 'update_stock',
        skuId: prod.id,
        skuCode: prod.code,
        productName: prod.name,
        oldVal: prod.physicalQty != null && prod.physicalQty !== '' ? prod.physicalQty : `System ${prod.stock}`,
        newQty: qty,
        summary: `Set Physical Count for "${prod.name}" (${prod.code}) -> ${qty} ${prod.unit || "No's"} (System: ${prod.stock})`,
        needsConfirm: true
      };
    }

    // 3) Update dealer phone: "set phone of <dealer> to <number>"
    m = text.match(/(?:update|set|change)\s+(?:phone|mobile|number|whatsapp)\s+(?:of|for)\s+(.+?)\s+(?:to|as|=)\s+([+\d\s\-]{7,18})/i);
    if (m) {
      const dealer = findDealer(state, m[1], roleId, roleName);
      const phone = m[2].replace(/\D/g, '').slice(-10);
      if (!dealer) return { type: 'not_found', summary: `Could not find dealer matching "${m[1]}".` };
      if (!/^[6-9]\d{9}$/.test(phone)) return { type: 'invalid', summary: `"${m[2]}" is not a valid 10-digit Indian mobile number.` };
      return {
        type: 'update_dealer_phone',
        dealerId: dealer.id,
        dealerName: dealer.name,
        oldVal: dealer.phone || 'Empty',
        newPhone: phone,
        summary: `Update phone of "${dealer.name}" from ${dealer.phone || 'empty'} -> ${phone}`,
        needsConfirm: true
      };
    }

    // 4) Add reminder to Planner: "add reminder <text>"
    m = text.match(/(?:add|create|set)\s+(?:a\s+)?(?:reminder|note|event|task)\s+(.+)/i);
    if (m) {
      const note = m[1].trim();
      return { type: 'add_planner', title: note, summary: `Add Planner reminder for today: "${note}"`, needsConfirm: true };
    }

    // 5) Draft Order: "add order for <dealer> <qty> <product>"
    m = text.match(/(?:add|create|place|take)\s+order\s+(?:for\s+)?(.+?)\s+(\d+)\s+(.+)/i);
    if (m) {
      const dealer = findDealer(state, m[1], roleId, roleName);
      const qty = Math.max(1, Number(m[2]));
      const prod = findProduct(state, m[3]);
      if (!dealer) return { type: 'not_found', summary: `Could not find dealer matching "${m[1]}".` };
      if (!prod) return { type: 'not_found', summary: `Could not find SKU matching "${m[3]}".` };
      return {
        type: 'draft_order',
        dealerId: dealer.id,
        dealerName: dealer.name,
        skuId: prod.id,
        productName: prod.name,
        qty,
        summary: `Pre-fill Order Draft for "${dealer.name}": ${qty} x ${prod.name}`,
        needsConfirm: true
      };
    }

    // 6) Search SKU / Dealer
    m = text.match(/(?:search|find|lookup)\s+(?:dealer\s+)?(.+)/i);
    if (m) {
      const isDealer = /\bdealer\b/i.test(lower);
      return {
        type: isDealer ? 'search_dealer' : 'search_product',
        query: m[1].trim(),
        summary: `Search ${isDealer ? 'Dealers' : 'Stock Catalog'} for "${m[1].trim()}"`,
        needsConfirm: false
      };
    }

    return {
      type: 'unknown',
      summary: `Didn't recognize "${text}". Try: "Open month close", "Open stock audit", "Update stock of 244 to 40", "Set phone of Ganesh to 9845011204", "Add reminder call Bidar dealer", or "Search 244".`
    };
  }

  return { isSupported, startListening, stopListening, parseCommand };
})();
