/* AALKC Docs — signed verification QR for verify.aalkc.com.
 * Same protocol as the Aalkc Mac app (v3): P-256/SHA-256 signs the domain
 * string followed by the SHA-256 digest of the exact payload bytes. The
 * private key is generated in this browser and never leaves it; only the
 * public key is exported for the verifier's trusted-keys.json. */
(function () {
  'use strict';
  const A = window.AALKC;
  const n = A.num;
  const DOMAIN = 'AALKC-DOCUMENT-SIGNATURE-V3\n';
  const VERIFY_URL = 'https://verify.aalkc.com/#r=';
  // Tax invoices and tax notes carry only the ZATCA QR, never this one.
  const EXCLUDED = new Set(['tax-invoice', 'credit-note', 'debit-note']);
  const KIND = { receipt: 'receipt', quotation: 'quotation', 'payment-voucher': 'voucher' };

  const b64 = (bytes) => { let s = ''; new Uint8Array(bytes).forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
  const b64url = (str) => b64(new TextEncoder().encode(str)).replace(/\+/g, '-').replace(/\//g, '_');
  const amountStr = (v) => (v === '' || v === undefined || v === null || !Number.isFinite(n(v)) ? '' : String(Math.round(n(v) * 100) / 100));
  const dateOnly = (v) => String(v || '').slice(0, 10);

  // ---- key storage (IndexedDB, non-extractable; localStorage fallback) -----
  const DB = 'aalkc-docs', STORE = 'keys', ID = 'signing-v1', LS_KEY = 'aalkc.signingKey';
  function idb(mode, fn) {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
      const open = indexedDB.open(DB, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction(STORE, mode); const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => { open.result.close(); resolve(req && req.result); };
        tx.onerror = () => { open.result.close(); reject(tx.error); };
      };
    });
  }
  let keyPromise = null;
  function getKey() {
    if (!keyPromise) keyPromise = loadOrCreate().catch((e) => { keyPromise = null; throw e; });
    return keyPromise;
  }
  async function loadOrCreate() {
    const subtle = crypto.subtle;
    try {
      const rec = await idb('readonly', (s) => s.get(ID));
      if (rec && rec.privateKey && rec.publicKey) return rec;
      const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
      const raw = new Uint8Array(await subtle.exportKey('raw', pair.publicKey)).slice(1); // drop SEC1 04 prefix
      const made = { privateKey: pair.privateKey, publicKey: b64(raw), created: new Date().toISOString() };
      await idb('readwrite', (s) => s.put(made, ID));
      return made;
    } catch (e) { // e.g. a browser that refuses IndexedDB for local files
      const saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (saved) return { privateKey: await subtle.importKey('jwk', saved.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), publicKey: saved.publicKey, created: saved.created };
      const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const raw = new Uint8Array(await subtle.exportKey('raw', pair.publicKey)).slice(1);
      const rec = { jwk: await subtle.exportKey('jwk', pair.privateKey), publicKey: b64(raw), created: new Date().toISOString() };
      localStorage.setItem(LS_KEY, JSON.stringify(rec));
      return { privateKey: pair.privateKey, publicKey: rec.publicKey, created: rec.created };
    }
  }

  // ---- what gets signed ---------------------------------------------------
  const supports = (def) => !EXCLUDED.has(def.id);
  function headline(def, d, calc) {
    if (calc.t) return calc.t.total;
    if (d.amount !== undefined && d.amount !== '') return d.amount;
    const strong = def.blocks.filter((b) => b.type === 'calc').flatMap((b) => b.rows).filter((r) => r.strong && !r.check).pop();
    if (strong) return strong.v(calc.s, d);
    return '';
  }
  function fields(def, d, co, partyOf) {
    const calc = A.compute(def, d);
    const kind = KIND[def.id] || 'document';
    const sar = !d.currency || d.currency === 'SAR';
    const f = {
      kind, company: co.nameEn || '', vat: co.vat || '', cr: co.cr || '',
      number: String(d.no || ''), date: dateOnly(d.date || d.issued || d.pay_date || d.as_at || ''),
      party: String(partyOf(d) || ''), amount: sar ? amountStr(headline(def, d, calc)) : '', currency: 'SAR',
    };
    if (kind === 'receipt') Object.assign(f, { category: d.method || '', status: 'Received', notes: d.purpose || '', invoice: d.invoice_ref || '', reference: d.cheque_no || '', bank: d.bank || '' });
    else if (kind === 'quotation') Object.assign(f, { validUntil: dateOnly(d.valid_until), status: 'Issued', subject: d.subject || '' });
    else if (kind === 'voucher') Object.assign(f, { category: d.account || d.method || '', status: 'Paid', notes: d.purpose || '' });
    else {
      const t = calc.t;
      const summary = [d.subject, d.title, d.period, d.project, d.position, d.emp_title && d.emp_name ? `${d.emp_name}, ${d.emp_title}` : ''].find((x) => x) || '';
      Object.assign(f, { docType: def.short || def.en, summary: String(summary) + (!sar && t ? ` (${d.currency} ${A.money(t.total)})` : '') });
    }
    ['invoice', 'reference', 'bank'].forEach((k) => { if (f[k] === '') delete f[k]; }); // optional on the verifier
    Object.keys(f).forEach((k) => { f[k] = String(f[k]).slice(0, 300); });
    return f;
  }

  // ---- signing ------------------------------------------------------------
  const cache = new Map();
  async function sign(f) {
    const payloadText = JSON.stringify(f);
    if (cache.has(payloadText)) return cache.get(payloadText);
    const key = await getKey();
    const payload = new TextEncoder().encode(payloadText);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', payload));
    const message = new Uint8Array([...new TextEncoder().encode(DOMAIN), ...digest]);
    const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key.privateKey, message));
    const token = b64url(JSON.stringify({ version: 3, payload: b64(payload), digest: b64(digest), signature: b64(signature), publicKey: key.publicKey }));
    const url = VERIFY_URL + token;
    if (cache.size > 50) cache.clear();
    cache.set(payloadText, url);
    return url;
  }
  const cached = (f) => cache.get(JSON.stringify(f)) || null;

  function qrSvg(url) {
    const q = window.qrcode(0, 'L'); q.addData(url); q.make();
    return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
  }

  async function exportKey(co) {
    const key = await getKey();
    return { keys: [{ publicKey: key.publicKey, company: co.nameEn || '', vat: co.vat || '', cr: co.cr || '', enabled: true, label: 'AALKC Docs web app', created: key.created }] };
  }

  A.verify = { supports, fields, sign, cached, qrSvg, getKey, exportKey, DOMAIN };
})();
