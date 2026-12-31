/**
 * V-CONTROL ELECTRIC — Pan-India Places & PIN Code Directory
 * Features:
 *   1. Pre-installed offline index of States, Districts, Taluks, Villages & PINs (Karnataka-deep + Pan-India hubs)
 *   2. Instant live lookup for ANY 6-digit Indian PIN code or village/post office name via India Post public API
 */
window.IndiaPlaces = (function () {
  'use strict';

  const LOCAL_DB = [
    // Karnataka — Kalaburagi (HQ) & Kalyana-Karnataka
    { pin: '585101', village: 'Kalaburagi HO', taluk: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585102', village: 'Super Market / Jagat', taluk: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585103', village: 'Brahmpur', taluk: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585104', village: 'M.S.K. Mill', taluk: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585105', village: 'Sedam Road / Jewargi Cross', taluk: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585222', village: 'Sedam', taluk: 'Sedam', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585301', village: 'Aland', taluk: 'Aland', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585302', village: 'Afzalpur', taluk: 'Afzalpur', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585305', village: 'Chincholi', taluk: 'Chincholi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585211', village: 'Chittapur', taluk: 'Chittapur', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585310', village: 'Jewargi', taluk: 'Jewargi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585312', village: 'Kalagi', taluk: 'Kalagi', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585313', village: 'Shahabad', taluk: 'Shahabad', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585325', village: 'Wadi', taluk: 'Chittapur', district: 'Kalaburagi', state: 'Karnataka' },
    { pin: '585401', village: 'Bidar HO', taluk: 'Bidar', district: 'Bidar', state: 'Karnataka' },
    { pin: '585326', village: 'Aurad', taluk: 'Aurad', district: 'Bidar', state: 'Karnataka' },
    { pin: '585327', village: 'Basavakalyan', taluk: 'Basavakalyan', district: 'Bidar', state: 'Karnataka' },
    { pin: '585328', village: 'Bhalki', taluk: 'Bhalki', district: 'Bidar', state: 'Karnataka' },
    { pin: '585330', village: 'Humnabad', taluk: 'Humnabad', district: 'Bidar', state: 'Karnataka' },
    { pin: '585201', village: 'Yadgir HO', taluk: 'Yadgir', district: 'Yadgir', state: 'Karnataka' },
    { pin: '585223', village: 'Shahapur', taluk: 'Shahapur', district: 'Yadgir', state: 'Karnataka' },
    { pin: '585224', village: 'Shorapur', taluk: 'Shorapur', district: 'Yadgir', state: 'Karnataka' },
    { pin: '585214', village: 'Gurmitkal', taluk: 'Gurmitkal', district: 'Yadgir', state: 'Karnataka' },
    { pin: '584101', village: 'Raichur HO', taluk: 'Raichur', district: 'Raichur', state: 'Karnataka' },
    { pin: '584115', village: 'Devadurga', taluk: 'Devadurga', district: 'Raichur', state: 'Karnataka' },
    { pin: '584122', village: 'Lingasugur', taluk: 'Lingasugur', district: 'Raichur', state: 'Karnataka' },
    { pin: '584123', village: 'Manvi', taluk: 'Manvi', district: 'Raichur', state: 'Karnataka' },
    { pin: '584128', village: 'Sindhanur', taluk: 'Sindhanur', district: 'Raichur', state: 'Karnataka' },
    { pin: '586101', village: 'Vijayapura HO', taluk: 'Vijayapura', district: 'Vijayapura', state: 'Karnataka' },
    { pin: '586113', village: 'Basavana Bagewadi', taluk: 'Basavana Bagewadi', district: 'Vijayapura', state: 'Karnataka' },
    { pin: '586209', village: 'Indi', taluk: 'Indi', district: 'Vijayapura', state: 'Karnataka' },
    { pin: '586212', village: 'Muddebihal', taluk: 'Muddebihal', district: 'Vijayapura', state: 'Karnataka' },
    { pin: '586128', village: 'Sindagi', taluk: 'Sindagi', district: 'Vijayapura', state: 'Karnataka' },
    { pin: '587101', village: 'Bagalkot HO', taluk: 'Bagalkot', district: 'Bagalkot', state: 'Karnataka' },
    { pin: '583231', village: 'Koppal HO', taluk: 'Koppal', district: 'Koppal', state: 'Karnataka' },
    { pin: '583227', village: 'Gangavathi', taluk: 'Gangavathi', district: 'Koppal', state: 'Karnataka' },
    { pin: '583101', village: 'Ballari HO', taluk: 'Ballari', district: 'Ballari', state: 'Karnataka' },
    { pin: '583201', village: 'Hosapete', taluk: 'Hosapete', district: 'Vijayanagara', state: 'Karnataka' },
    // Karnataka — Rest of State
    { pin: '560058', village: 'Peenya Industrial Area', taluk: 'Bengaluru North', district: 'Bengaluru Urban', state: 'Karnataka' },
    { pin: '560002', village: 'S.P. Road / Chickpet', taluk: 'Bengaluru South', district: 'Bengaluru Urban', state: 'Karnataka' },
    { pin: '570001', village: 'Mysuru HO', taluk: 'Mysuru', district: 'Mysuru', state: 'Karnataka' },
    { pin: '570017', village: 'Vijayanagar', taluk: 'Mysuru', district: 'Mysuru', state: 'Karnataka' },
    { pin: '571401', village: 'Mandya HO', taluk: 'Mandya', district: 'Mandya', state: 'Karnataka' },
    { pin: '571428', village: 'Maddur', taluk: 'Maddur', district: 'Mandya', state: 'Karnataka' },
    { pin: '573201', village: 'Hassan HO', taluk: 'Hassan', district: 'Hassan', state: 'Karnataka' },
    { pin: '577101', village: 'Chikkamagaluru HO', taluk: 'Chikkamagaluru', district: 'Chikkamagaluru', state: 'Karnataka' },
    { pin: '577201', village: 'Shivamogga HO', taluk: 'Shivamogga', district: 'Shivamogga', state: 'Karnataka' },
    { pin: '577301', village: 'Bhadravati', taluk: 'Bhadravati', district: 'Shivamogga', state: 'Karnataka' },
    { pin: '577001', village: 'Davanagere HO', taluk: 'Davanagere', district: 'Davanagere', state: 'Karnataka' },
    { pin: '572101', village: 'Tumakuru HO', taluk: 'Tumakuru', district: 'Tumakuru', state: 'Karnataka' },
    { pin: '580020', village: 'Hubballi HO', taluk: 'Hubballi', district: 'Dharwad', state: 'Karnataka' },
    { pin: '590001', village: 'Belagavi HO', taluk: 'Belagavi', district: 'Belagavi', state: 'Karnataka' },
    { pin: '575001', village: 'Mangaluru HO', taluk: 'Mangaluru', district: 'Dakshina Kannada', state: 'Karnataka' },
    // Pan-India Key Distribution Hubs
    { pin: '413001', village: 'Solapur HO', taluk: 'Solapur North', district: 'Solapur', state: 'Maharashtra' },
    { pin: '411002', village: 'Pune City', taluk: 'Pune', district: 'Pune', state: 'Maharashtra' },
    { pin: '400002', village: 'Lohar Chawl / Kalbadevi', taluk: 'Mumbai City', district: 'Mumbai', state: 'Maharashtra' },
    { pin: '413512', village: 'Latur HO', taluk: 'Latur', district: 'Latur', state: 'Maharashtra' },
    { pin: '500003', village: 'Secunderabad / Ranigunj', taluk: 'Secunderabad', district: 'Hyderabad', state: 'Telangana' },
    { pin: '509001', village: 'Mahabubnagar HO', taluk: 'Mahabubnagar', district: 'Mahabubnagar', state: 'Telangana' },
    { pin: '518001', village: 'Kurnool HO', taluk: 'Kurnool', district: 'Kurnool', state: 'Andhra Pradesh' },
    { pin: '515001', village: 'Anantapur HO', taluk: 'Anantapur', district: 'Anantapur', state: 'Andhra Pradesh' },
    { pin: '600001', village: 'Parrys / Broadway', taluk: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' },
    { pin: '641001', village: 'Coimbatore HO', taluk: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu' },
    { pin: '682001', village: 'Ernakulam / Kochi', taluk: 'Kanayannur', district: 'Ernakulam', state: 'Kerala' },
    { pin: '380001', village: 'Ahmedabad GPO', taluk: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat' },
    { pin: '302001', village: 'Jaipur GPO', taluk: 'Jaipur', district: 'Jaipur', state: 'Rajasthan' },
    { pin: '110006', village: 'Bhagirath Palace / Chandni Chowk', taluk: 'Central Delhi', district: 'Delhi', state: 'Delhi' },
    { pin: '226001', village: 'Lucknow GPO', taluk: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh' },
    { pin: '700001', village: 'Kolkata GPO', taluk: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
    { pin: '452001', village: 'Indore GPO', taluk: 'Indore', district: 'Indore', state: 'Madhya Pradesh' },
    { pin: '141001', village: 'Ludhiana HO', taluk: 'Ludhiana', district: 'Ludhiana', state: 'Punjab' },
    { pin: '751001', village: 'Bhubaneswar GPO', taluk: 'Bhubaneswar', district: 'Khordha', state: 'Odisha' },
    { pin: '800001', village: 'Patna GPO', taluk: 'Patna', district: 'Patna', state: 'Bihar' }
  ];

  function searchLocal(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return LOCAL_DB.slice(0, 12);
    return LOCAL_DB.filter((p) =>
      p.pin.includes(q) ||
      p.village.toLowerCase().includes(q) ||
      p.taluk.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.state.toLowerCase().includes(q)
    );
  }

  /**
   * Lookup ANY Indian PIN code (6 digits) or post office/village name online via India Post API,
   * automatically falling back to LOCAL_DB when offline.
   */
  async function lookupOnline(query) {
    const q = String(query || '').trim();
    const localHits = searchLocal(q);
    if (!q || (localHits.length > 0 && !/^\d{6}$/.test(q))) {
      return { results: localHits, source: 'offline-db' };
    }
    const isPin = /^\d{6}$/.test(q);
    const url = isPin
      ? `https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`
      : `https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`;
    try {
      const _ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const _t = _ctrl ? setTimeout(() => _ctrl.abort(), 8000) : null;
      let resp;
      try { resp = await fetch(url, _ctrl ? { signal: _ctrl.signal } : {}); } finally { if (_t) clearTimeout(_t); }
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const offices = data?.[0]?.PostOffice || [];
      if (offices.length === 0) return { results: localHits, source: 'offline-db' };
      const mapped = offices.map((o) => ({
        pin: o.Pincode || q,
        village: o.Name || '',
        taluk: o.Block && o.Block !== 'NA' ? o.Block : (o.Division || o.District || ''),
        district: o.District || '',
        state: o.State || 'India'
      }));
      return { results: mapped, source: 'india-post-live' };
    } catch (_) {
      return { results: localHits, source: 'offline-db' };
    }
  }

  const GMAPS_KEY_STORAGE = 'v_control_nm_gmaps_key';
  let gmapsLoading = null;
  let gmapsService = null;

  function getGoogleKey() {
    try { return (localStorage.getItem(GMAPS_KEY_STORAGE) || '').trim(); } catch (_) { return ''; }
  }

  function setGoogleKey(key) {
    const clean = String(key || '').trim();
    try {
      if (clean) localStorage.setItem(GMAPS_KEY_STORAGE, clean);
      else localStorage.removeItem(GMAPS_KEY_STORAGE);
    } catch (_) {}
    gmapsService = null;
    gmapsLoading = null;
    return clean;
  }

  function loadGoogleMaps(apiKey) {
    const key = (apiKey || getGoogleKey()).trim();
    if (!key) return Promise.resolve(null);
    if (window.google?.maps?.places?.AutocompleteService) {
      if (!gmapsService) gmapsService = new window.google.maps.places.AutocompleteService();
      return Promise.resolve(gmapsService);
    }
    if (gmapsLoading) return gmapsLoading;
    gmapsLoading = new Promise((resolve) => {
      const existing = document.getElementById('gmapsPlacesSdk');
      if (existing) existing.remove();
      const s = document.createElement('script');
      s.id = 'gmapsPlacesSdk';
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places`;
      s.async = true;
      s.defer = true;
      s.onload = () => {
        if (window.google?.maps?.places?.AutocompleteService) {
          gmapsService = new window.google.maps.places.AutocompleteService();
          resolve(gmapsService);
        } else {
          resolve(null);
        }
      };
      s.onerror = () => {
        gmapsLoading = null;
        resolve(null);
      };
      document.head.appendChild(s);
    });
    return gmapsLoading;
  }

  function queryGooglePredictions(query) {
    return new Promise((resolve) => {
      loadGoogleMaps().then((svc) => {
        if (!svc) return resolve([]);
        try {
          svc.getPlacePredictions(
            { input: query, componentRestrictions: { country: 'in' } },
            (predictions, status) => {
              if (status === 'OK' && Array.isArray(predictions)) {
                resolve(predictions.map((p) => ({
                  label: p.structured_formatting?.main_text || p.description.split(',')[0],
                  sub: p.structured_formatting?.secondary_text || p.description,
                  value: p.description.replace(/, India$/i, ''),
                  source: 'Google Maps'
                })));
              } else {
                resolve([]);
              }
            }
          );
        } catch (_) {
          resolve([]);
        }
      });
    });
  }

  /**
   * Unified live autocomplete for From / To inputs:
   * 1. Google Maps Places API (when API key is configured)
   * 2. Pre-loaded Pan-India directory (instant, works offline)
   * 3. India Post live PIN/post-office fallback (when online & no local hit)
   */
  async function suggestPlaces(query) {
    const q = String(query || '').trim();
    if (!q) {
      return LOCAL_DB.slice(0, 8).map((p) => ({
        label: p.village,
        sub: `${p.taluk}, ${p.district} · ${p.pin}`,
        value: `${p.village} (${p.pin})`,
        source: 'Pre-loaded'
      }));
    }

    const hasKey = !!getGoogleKey();
    if (hasKey && q.length >= 2) {
      const gHits = await queryGooglePredictions(q);
      if (gHits.length) return gHits.slice(0, 8);
    }

    const localHits = searchLocal(q).slice(0, 8).map((p) => ({
      label: p.village,
      sub: `${p.taluk}, ${p.district}, ${p.state} · ${p.pin}`,
      value: `${p.village} (${p.pin})`,
      source: 'Pre-loaded'
    }));

    if (localHits.length > 0 && !/^\d{6}$/.test(q)) {
      return localHits;
    }

    const online = await lookupOnline(q);
    if (online.source === 'india-post-live' && online.results.length) {
      return online.results.slice(0, 8).map((p) => ({
        label: p.village,
        sub: `${p.taluk}, ${p.district}, ${p.state} · ${p.pin}`,
        value: `${p.village} (${p.pin})`,
        source: 'India Post'
      }));
    }
    return localHits;
  }

  // Built-in lat/lng coordinates for instant offline road-KM estimation (Haversine × 1.24)
  const COORDS = {
    'kalaburagi': [17.3297, 76.8343], 'gulbarga': [17.3297, 76.8343], '585101': [17.3297, 76.8343],
    '585102': [17.3350, 76.8320], '585103': [17.3210, 76.8350], '585104': [17.3450, 76.8200], '585105': [17.3180, 76.8550],
    'sedam': [17.1797, 77.2856], '585222': [17.1797, 77.2856],
    'aland': [17.5625, 76.5678], '585301': [17.5625, 76.5678],
    'afzalpur': [17.2044, 76.3578], '585302': [17.2044, 76.3578],
    'chincholi': [17.4660, 77.4196], '585305': [17.4660, 77.4196],
    'chittapur': [17.1167, 77.0833], '585211': [17.1167, 77.0833],
    'jewargi': [17.0156, 76.7746], 'jevargi': [17.0156, 76.7746], '585310': [17.0156, 76.7746],
    'kalagi': [17.3489, 77.1520], '585312': [17.3489, 77.1520],
    'shahabad': [17.1292, 76.9396], '585313': [17.1292, 76.9396],
    'wadi': [17.0539, 76.9936], '585325': [17.0539, 76.9936],
    'bidar': [17.9104, 77.5199], '585401': [17.9104, 77.5199],
    'aurad': [18.2481, 77.4194], '585326': [18.2481, 77.4194],
    'basavakalyan': [17.8744, 76.9491], '585327': [17.8744, 76.9491],
    'bhalki': [18.0468, 77.2139], '585328': [18.0468, 77.2139],
    'humnabad': [17.7706, 77.1319], '585330': [17.7706, 77.1319],
    'yadgir': [16.7702, 77.1376], '585201': [16.7702, 77.1376],
    'shahapur': [16.6956, 76.8427], '585223': [16.6956, 76.8427],
    'shorapur': [16.5208, 76.7575], '585224': [16.5208, 76.7575],
    'gurmitkal': [16.8672, 77.3822], '585214': [16.8672, 77.3822],
    'raichur': [16.2120, 77.3439], '584101': [16.2120, 77.3439],
    'devadurga': [16.4167, 76.9333], '584115': [16.4167, 76.9333],
    'lingasugur': [16.1567, 76.5236], '584122': [16.1567, 76.5236],
    'manvi': [15.9936, 77.0499], '584123': [15.9936, 77.0499],
    'sindhanur': [15.7753, 76.7556], '584128': [15.7753, 76.7556],
    'vijayapura': [16.8302, 75.7100], 'bijapur': [16.8302, 75.7100], '586101': [16.8302, 75.7100],
    'basavana bagewadi': [16.5714, 75.9708], '586113': [16.5714, 75.9708],
    'indi': [17.1774, 75.9636], '586209': [17.1774, 75.9636],
    'muddebihal': [16.3372, 76.1322], '586212': [16.3372, 76.1322],
    'sindagi': [16.9178, 76.2356], '586128': [16.9178, 76.2356],
    'bagalkot': [16.1691, 75.6615], '587101': [16.1691, 75.6615],
    'koppal': [15.3547, 76.1548], '583231': [15.3547, 76.1548],
    'gangavathi': [15.4319, 76.5280], '583227': [15.4319, 76.5280],
    'ballari': [15.1394, 76.9214], 'bellary': [15.1394, 76.9214], '583101': [15.1394, 76.9214],
    'hosapete': [15.2689, 76.3909], '583201': [15.2689, 76.3909],
    'bengaluru': [12.9716, 77.5946], 'bangalore': [12.9716, 77.5946], '560058': [13.0285, 77.5197], '560002': [12.9634, 77.5855],
    'mysuru': [12.2958, 76.6394], 'mysore': [12.2958, 76.6394], '570001': [12.3051, 76.6551],
    'mandya': [12.5218, 76.8951], '571401': [12.5218, 76.8951],
    'maddur': [12.5841, 77.0445], '571428': [12.5841, 77.0445],
    'hassan': [13.0033, 76.1004], '573201': [13.0033, 76.1004],
    'chikkamagaluru': [13.3161, 75.7720], '577101': [13.3161, 75.7720],
    'shivamogga': [13.9299, 75.5681], '577201': [13.9299, 75.5681],
    'bhadravati': [13.8485, 75.7050], '577301': [13.8485, 75.7050],
    'davanagere': [14.4644, 75.9218], '577001': [14.4644, 75.9218],
    'tumakuru': [13.3379, 77.1173], '572101': [13.3379, 77.1173],
    'hubballi': [15.3647, 75.1240], 'hubli': [15.3647, 75.1240], '580020': [15.3647, 75.1240],
    'dharwad': [15.4589, 75.0078],
    'belagavi': [15.8497, 74.4977], 'belgaum': [15.8497, 74.4977], '590001': [15.8497, 74.4977],
    'mangaluru': [12.9141, 74.8560], '575001': [12.9141, 74.8560],
    'solapur': [17.6599, 75.9064], '413001': [17.6599, 75.9064],
    'latur': [18.4088, 76.5604], '413512': [18.4088, 76.5604],
    'pune': [18.5204, 73.8567], '411002': [18.5204, 73.8567],
    'mumbai': [19.0760, 72.8777], '400002': [18.9475, 72.8282],
    'hyderabad': [17.3850, 78.4867], 'secunderabad': [17.4399, 78.4983], '500003': [17.4399, 78.4983],
    'mahabubnagar': [16.7488, 78.0035], '509001': [16.7488, 78.0035],
    'kurnool': [15.8281, 78.0373], '518001': [15.8281, 78.0373],
    'anantapur': [14.6819, 77.6006], '515001': [14.6819, 77.6006],
    'chennai': [13.0827, 80.2707], '600001': [13.0878, 80.2785],
    'coimbatore': [11.0168, 76.9558], '641001': [11.0168, 76.9558],
    'kochi': [9.9312, 76.2673], 'ernakulam': [9.9816, 76.2999], '682001': [9.9816, 76.2999],
    'ahmedabad': [23.0225, 72.5714], '380001': [23.0225, 72.5714],
    'jaipur': [26.9124, 75.7873], '302001': [26.9124, 75.7873],
    'delhi': [28.6139, 77.2090], '110006': [28.6562, 77.2300],
    'lucknow': [26.8467, 80.9462], '226001': [26.8467, 80.9462],
    'kolkata': [22.5726, 88.3639], '700001': [22.5726, 88.3639],
    'indore': [22.7196, 75.8577], '452001': [22.7196, 75.8577],
    'ludhiana': [30.9010, 75.8573], '141001': [30.9010, 75.8573],
    'bhubaneswar': [20.2961, 85.8245], '751001': [20.2961, 85.8245],
    'patna': [25.5941, 85.1376], '800001': [25.5941, 85.1376]
  };

  function findCoord(str) {
    const raw = String(str || '').trim().toLowerCase();
    if (!raw) return null;
    const pin = raw.match(/\b(\d{6})\b/);
    if (pin && COORDS[pin[1]]) return COORDS[pin[1]];
    for (const k of Object.keys(COORDS)) {
      if (k.length >= 4 && !/^\d+$/.test(k) && raw.includes(k)) return COORDS[k];
    }
    return null;
  }

  function haversineRoadKm(a, b) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
    const airKm = 2 * R * Math.asin(Math.sqrt(h));
    if (airKm < 1) return 2;
    return Math.round(airKm * 1.24);
  }

  function queryGoogleDistance(fromStr, toStr) {
    return new Promise((resolve) => {
      loadGoogleMaps().then(() => {
        if (!window.google?.maps?.DistanceMatrixService) return resolve(null);
        try {
          const svc = new window.google.maps.DistanceMatrixService();
          svc.getDistanceMatrix(
            {
              origins: [fromStr.includes('India') ? fromStr : `${fromStr}, India`],
              destinations: [toStr.includes('India') ? toStr : `${toStr}, India`],
              travelMode: 'DRIVING',
              unitSystem: window.google.maps.UnitSystem?.METRIC ?? 0
            },
            (res, status) => {
              const el = res?.rows?.[0]?.elements?.[0];
              if (status === 'OK' && el?.status === 'OK' && el.distance?.value != null) {
                resolve({ km: Math.max(1, Math.round(el.distance.value / 1000)), source: 'Google Maps' });
              } else {
                resolve(null);
              }
            }
          );
        } catch (_) {
          resolve(null);
        }
      });
    });
  }

  /**
   * Automatically calculates road kilometers between From and To:
   * 1. Google Maps DistanceMatrixService (when Google Maps API key is saved)
   * 2. Instant offline road-KM estimate using pre-loaded coordinates (Haversine × 1.24)
   */
  async function estimateRoadKm(fromStr, toStr) {
    const f = String(fromStr || '').trim();
    const t = String(toStr || '').trim();
    if (!f || !t || f.toLowerCase() === t.toLowerCase()) return null;
    if (getGoogleKey()) {
      const gDist = await queryGoogleDistance(f, t);
      if (gDist) return gDist;
    }
    const c1 = findCoord(f);
    const c2 = findCoord(t);
    if (c1 && c2) {
      return { km: haversineRoadKm(c1, c2), source: 'Est. Road KM' };
    }
    return null;
  }

  // Pre-loaded fallback lodges for Kalyana-Karnataka & major hubs (used when offline / no Google Maps key)
  const LODGE_DB = [
    { name: 'Hotel Atharva Grand', city: 'Kalaburagi', phone: '+91 84722 25511' },
    { name: 'Hotel Heritage Inn', city: 'Kalaburagi', phone: '+91 84722 61200' },
    { name: 'Citrus Hotel Kalaburagi', city: 'Kalaburagi', phone: '+91 84722 78900' },
    { name: 'Hotel Sapna International', city: 'Vijayapura', phone: '+91 83522 44011' },
    { name: 'Hotel Pearl Vijayapura', city: 'Vijayapura', phone: '+91 83522 50300' },
    { name: 'Hotel Sun Residency', city: 'Sindagi', phone: '+91 84882 31144' },
    { name: 'Hotel Mayura Lodge', city: 'Jewargi', phone: '+91 84422 36220' },
    { name: 'Hotel Ashoka Residency', city: 'Bidar', phone: '+91 84822 28800' },
    { name: 'Hotel BlackBuck Lodge', city: 'Bidar', phone: '+91 84822 25100' },
    { name: 'Hotel Sri Krishna Lodge', city: 'Yadgir', phone: '+91 84732 52108' },
    { name: 'Hotel Nrupatunga Residency', city: 'Raichur', phone: '+91 85322 27111' },
    { name: 'Hotel Naveen Lakeside', city: 'Hubballi', phone: '+91 83622 79000' },
    { name: 'Hotel Balaji Sarovar Premiere', city: 'Solapur', phone: '+91 21723 02000' }
  ];

  function getGooglePlacePhone(placeId) {
    return new Promise((resolve) => {
      if (!placeId || !window.google?.maps?.places?.PlacesService) return resolve('');
      try {
        const div = document.createElement('div');
        const ps = new window.google.maps.places.PlacesService(div);
        ps.getDetails(
          { placeId, fields: ['formatted_phone_number', 'international_phone_number'] },
          (place, status) => {
            if (status === 'OK' && place) {
              resolve(place.international_phone_number || place.formatted_phone_number || '');
            } else {
              resolve('');
            }
          }
        );
      } catch (_) {
        resolve('');
      }
    });
  }

  function queryGoogleLodges(query, nearCity) {
    return new Promise((resolve) => {
      loadGoogleMaps().then((svc) => {
        if (!svc) return resolve([]);
        try {
          const input = nearCity && !query.toLowerCase().includes(nearCity.toLowerCase())
            ? `${query} ${nearCity}`
            : (query || `lodge hotel ${nearCity || 'Karnataka'}`);
          svc.getPlacePredictions(
            { input, types: ['lodging'], componentRestrictions: { country: 'in' } },
            (predictions, status) => {
              if (status === 'OK' && Array.isArray(predictions)) {
                resolve(predictions.slice(0, 8).map((p) => ({
                  name: p.structured_formatting?.main_text || p.description.split(',')[0],
                  city: p.structured_formatting?.secondary_text || '',
                  placeId: p.place_id,
                  phone: '',
                  source: 'Google Maps'
                })));
              } else {
                resolve([]);
              }
            }
          );
        } catch (_) {
          resolve([]);
        }
      });
    });
  }

  async function suggestLodges(query, nearCity) {
    const q = String(query || '').trim().toLowerCase();
    const city = String(nearCity || '').trim().toLowerCase().replace(/\(\d{6}\)/g, '').trim();
    if (getGoogleKey() && (q.length >= 2 || city.length >= 3)) {
      const gHits = await queryGoogleLodges(query || '', city);
      if (gHits.length) return gHits;
    }
    const hits = LODGE_DB.filter((l) => {
      const matchQ = !q || l.name.toLowerCase().includes(q) || l.city.toLowerCase().includes(q);
      const matchC = !city || l.city.toLowerCase().includes(city) || city.includes(l.city.toLowerCase());
      return matchQ && (q ? true : matchC);
    });
    return (hits.length ? hits : LODGE_DB.slice(0, 6)).slice(0, 8).map((l) => ({
      ...l,
      placeId: '',
      source: 'Pre-loaded'
    }));
  }

  function formatLabel(p) {
    return `${p.village} (${p.taluk}, ${p.district}, ${p.state} - ${p.pin})`;
  }

  return {
    LOCAL_DB, searchLocal, lookupOnline, formatLabel,
    getGoogleKey, setGoogleKey, loadGoogleMaps, suggestPlaces, estimateRoadKm,
    suggestLodges, getGooglePlacePhone
  };
})();
