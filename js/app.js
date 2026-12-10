/* AALKC Docs — application shell: routing, storage, forms, preview. */
(function () {
  'use strict';
  const A = window.AALKC;
  const { esc, DOCS, GROUPS } = A;
  const $ = (s, el = document) => el.querySelector(s);
  const byId = Object.fromEntries(DOCS.map((d) => [d.id, d]));

  // ---- storage ------------------------------------------------------------
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) {
        alert('Could not save: the browser storage is full. Export a backup from Company profile and delete old documents.');
        return false;
      }
    },
  };
  const DEFAULT_CO = {
    nameEn: 'Amanat Al-Kalima Company', nameAr: 'شركة أمانة الكلمة', cr: '7050308233', vat: '',
    addressEn: '3508, 7260 Al Qatif 1, An Nabiyah 32517, Kingdom of Saudi Arabia', addressAr: '',
    phone: '+966 551 811 700', email: 'info@aalkc.com', web: 'www.aalkc.com', bank: '', iban: '',
    signatory: 'SHAHIDUL ISLAM ABDUR RAZZAK', signatoryTitle: 'General Manager', signatureImg: '', stampImg: '',
  };
  let company = Object.assign({}, DEFAULT_CO, LS.get('aalkc.company', {}));
  let docs = LS.get('aalkc.docs', []);
  let counters = LS.get('aalkc.counters', {});
  let current = null; // { id, type, data, created, updated, saved }
  let zoom = LS.get('aalkc.zoom', 'fit');

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const year = () => new Date().getFullYear();
  const counterKey = (def) => def.p + '-' + year();
  const nextNo = (def) => `${def.p}-${year()}-${String((counters[counterKey(def)] || 0) + 1).padStart(4, '0')}`;
  const partyOf = (d) => d.cust_name || d.b_name || d.emp_name || d.payer || d.payee || d.c_name || d.to_name || d.consignee || d.sup_name || d.at_name || d.p_name || d.client || d.title || d.subject || d.period || '';

  function persist(doc) {
    const def = byId[doc.type];
    if (!doc.saved) {
      if (doc.data.no === nextNo(def)) { counters[counterKey(def)] = (counters[counterKey(def)] || 0) + 1; LS.set('aalkc.counters', counters); }
      doc.saved = true; doc.created = new Date().toISOString();
    }
    doc.updated = new Date().toISOString();
    const rec = { id: doc.id, type: doc.type, created: doc.created, updated: doc.updated, data: doc.data };
    const i = docs.findIndex((x) => x.id === doc.id);
    if (i >= 0) docs[i] = rec; else docs.unshift(rec);
    return LS.set('aalkc.docs', docs);
  }

  // ---- sidebar ------------------------------------------------------------
  function renderSidebar() {
    const q = ($('#search').value || '').trim().toLowerCase();
    const activeType = current && location.hash.startsWith('#/doc/') ? current.type : null;
    $('#doclist').innerHTML = GROUPS.map((g) => {
      const items = DOCS.filter((d) => d.g === g && (!q || (d.en + ' ' + (d.short || '') + ' ' + d.ar + ' ' + d.p).toLowerCase().includes(q)));
      if (!items.length) return '';
      return `<h4>${esc(g)}</h4>` + items.map((d) => `<a href="#/new/${d.id}" class="${d.id === activeType ? 'on' : ''}"><span class="num">${d.n}</span>${esc(d.short || d.en)}</a>`).join('');
    }).join('') || '<p class="empty">No match</p>';
    const route = location.hash.split('/')[1] || 'home';
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === (route === '' ? 'home' : route)));
  }

  // ---- views --------------------------------------------------------------
  function setTop(html) { $('#topbar').innerHTML = html; }

  function viewHome() {
    current = null;
    setTop('<h1>AALKC Business Documents <small>مستندات الشركة</small></h1><span class="sp"></span><a class="btn" href="#/saved">Saved documents</a>');
    const recent = docs.slice().sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 6);
    $('#view').innerHTML = `<div class="home">
      <div class="hero"><div><h3>Create a document</h3><p>${DOCS.length} templates on the AALKC letterhead. Fill the form, check the preview, print or save as PDF.</p></div><a class="btn" href="#/company">Company profile</a></div>
      ${!company.vat ? '<div class="warn">Your company VAT number is empty. Add it in <a href="#/company">Company profile</a> so tax invoices and their ZATCA QR codes are complete.</div>' : ''}
      ${recent.length ? `<h2>Recent</h2><div class="cards">${recent.map((r) => { const def = byId[r.type]; return def ? `<a class="card" href="#/doc/${r.id}"><span class="n">${esc(r.data.no || '')}</span><b>${esc(def.short || def.en)}</b><span class="ar-txt">${esc(partyOf(r.data))}</span></a>` : ''; }).join('')}</div>` : ''}
      ${GROUPS.map((g) => `<h2>${esc(g)}</h2><div class="cards">${DOCS.filter((d) => d.g === g).map((d) => `<a class="card" href="#/new/${d.id}"><span class="n">${d.n}</span><b>${esc(d.short || d.en)}</b><span class="ar-txt" lang="ar">${esc(d.ar)}</span></a>`).join('')}</div>`).join('')}
    </div>`;
  }

  function viewSaved() {
    current = null;
    setTop('<h1>Saved documents</h1><span class="sp"></span><input class="search" id="sv-q" style="width:240px;margin:0" type="search" placeholder="Search saved…" aria-label="Search saved documents">');
    const draw = () => {
      const q = ($('#sv-q').value || '').toLowerCase();
      const list = docs.filter((r) => byId[r.type]).filter((r) => !q || [r.data.no, byId[r.type].en, partyOf(r.data)].join(' ').toLowerCase().includes(q))
        .sort((a, b) => b.updated.localeCompare(a.updated));
      $('#view').innerHTML = `<div class="panel">${list.length ? `<table class="list"><thead><tr><th>No.</th><th>Type</th><th>Party / Title</th><th>Last edited</th><th></th></tr></thead><tbody>${list.map((r) => `<tr><td><a href="#/doc/${r.id}">${esc(r.data.no || '—')}</a></td><td>${esc(byId[r.type].short || byId[r.type].en)}</td><td>${esc(partyOf(r.data))}</td><td>${esc(new Date(r.updated).toLocaleString())}</td><td style="text-align:right;white-space:nowrap"><a class="btn sm" href="#/doc/${r.id}">Open</a> <button class="btn sm" data-dup="${r.id}">Duplicate</button> <button class="btn sm danger" data-del="${r.id}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No saved documents yet. Pick a type on the left to start one.</div>'}</div>`;
    };
    $('#sv-q').addEventListener('input', draw);
    $('#view').onclick = (e) => {
      const dup = e.target.dataset.dup, del = e.target.dataset.del;
      if (dup) duplicate(docs.find((r) => r.id === dup));
      if (del && confirm('Delete this document? This cannot be undone.')) { docs = docs.filter((r) => r.id !== del); LS.set('aalkc.docs', docs); draw(); }
    };
    draw();
  }

  const CO_FIELDS = [
    ['nameEn', 'Company name (English)'], ['nameAr', 'Company name (Arabic)'], ['cr', 'Commercial Registration (C.R.) No.'], ['vat', 'VAT Registration No. (15 digits)'],
    ['addressEn', 'Address (English)', 1], ['addressAr', 'Address (Arabic)', 1], ['phone', 'Phone'], ['email', 'Email'], ['web', 'Website'], ['bank', 'Bank name'], ['iban', 'IBAN'],
    ['signatory', 'Authorized signatory'], ['signatoryTitle', 'Signatory title'],
  ];
  function viewCompany() {
    current = null;
    setTop('<h1>Company profile <small>بيانات الشركة</small></h1><span class="sp"></span><span class="status" id="co-status">Changes save automatically</span>');
    $('#view').innerHTML = `<div class="panel">
      <details class="fs" open><summary>Company details <span class="ar-txt">بيانات الشركة</span></summary><div class="fs-body">
        ${CO_FIELDS.map(([k, l, wide]) => `<label class="fld${wide ? ' wide' : ''}"><span>${esc(l)}</span><input data-co="${k}" value="${esc(company[k])}"${k === 'nameAr' || k === 'addressAr' ? ' dir="rtl" lang="ar"' : ''}></label>`).join('')}
        <p class="hint">New documents copy these details. Documents you already saved keep the details they were created with.</p>
      </div></details>
      <details class="fs" open><summary>Signature &amp; stamp <span class="ar-txt">التوقيع والختم</span></summary><div class="fs-body">
        ${['signatureImg', 'stampImg'].map((k) => `<div class="fld"><span>${k === 'stampImg' ? 'Company stamp' : 'Signatory signature'} (PNG with transparent background works best)</span><div class="imgbox">${company[k] ? `<img src="${esc(company[k])}" alt="">` : '<span class="status">None</span>'}</div><div style="display:flex;gap:6px"><label class="btn sm">Choose image…<input type="file" accept="image/png,image/jpeg" data-img="${k}" hidden></label>${company[k] ? `<button class="btn sm danger" data-clear="${k}">Remove</button>` : ''}</div></div>`).join('')}
        <p class="hint">Kept only in this browser on this Mac. They print in the company authorization band and on company signature blocks when "Company signature &amp; stamp" is ticked on a document.</p>
      </div></details>
      <details class="fs" open><summary>Verification key <span class="ar-txt">مفتاح التحقق</span></summary><div class="fs-body one">
        <p class="hint" style="margin:0">Documents carry a QR that opens verify.aalkc.com and proves they were signed here. This browser holds its own private signing key; it never leaves this Mac. For the QR to show "verified", export the public key and add its entry to the verifier's <code>trusted-keys.json</code> (keep the existing entries), then redeploy the site. Export again whenever the company name, VAT or C.R. above changes.</p>
        <div style="display:flex;gap:8px;align-items:center"><button class="btn" id="vk-export">Export verification key</button><span class="status" id="vk-id">Public key: loading…</span></div>
      </div></details>
      <details class="fs" open><summary>Backup <span class="ar-txt">النسخ الاحتياطي</span></summary><div class="fs-body one">
        <p class="hint" style="margin:0">Everything is stored in this browser only (${docs.length} saved document${docs.length === 1 ? '' : 's'}). Export a backup file regularly; import it to restore or move to another browser.</p>
        <div style="display:flex;gap:8px"><button class="btn" id="bk-export">Export backup</button><label class="btn">Import backup…<input type="file" accept="application/json,.json" id="bk-import" hidden></label></div>
      </div></details></div>`;
    const v = $('#view');
    v.oninput = (e) => { const k = e.target.dataset.co; if (k) { company[k] = e.target.value; LS.set('aalkc.company', company); $('#co-status').textContent = 'Saved'; } };
    v.onclick = (e) => { const k = e.target.dataset.clear; if (k) { company[k] = ''; LS.set('aalkc.company', company); viewCompany(); } };
    v.onchange = async (e) => {
      const k = e.target.dataset.img;
      if (k && e.target.files[0]) { company[k] = await shrinkImage(e.target.files[0], 700); LS.set('aalkc.company', company); viewCompany(); }
      if (e.target.id === 'bk-import' && e.target.files[0]) importBackup(e.target.files[0]);
    };
    $('#bk-export').onclick = exportBackup;
    A.verify.getKey().then((k) => { const el = $('#vk-id'); if (el) el.textContent = 'Public key: ' + k.publicKey.slice(0, 16) + '…'; })
      .catch(() => { const el = $('#vk-id'); if (el) el.textContent = 'This browser cannot create a signing key.'; });
    $('#vk-export').onclick = async () => {
      const json = await A.verify.exportKey(company);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }));
      a.download = 'aalkc-docs-verification-key.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }

  function shrinkImage(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); alert('That file could not be read as an image.'); reject(new Error('bad image')); };
      img.src = url;
    });
  }
  function exportBackup() {
    const blob = new Blob([JSON.stringify({ app: 'aalkc-docs', version: 1, exported: new Date().toISOString(), company, counters, docs }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `aalkc-docs-backup-${A.isoDate(new Date())}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importBackup(file) {
    let b; try { b = JSON.parse(await file.text()); } catch (e) { b = null; }
    if (!b || b.app !== 'aalkc-docs' || !Array.isArray(b.docs)) { alert('This is not an AALKC Docs backup file.'); return; }
    if (!confirm(`Import ${b.docs.length} documents and the company profile from this backup? Documents with the same ID are replaced; others are kept.`)) return;
    const ids = new Set(b.docs.map((r) => r.id));
    docs = b.docs.filter((r) => r && r.id && byId[r.type] && r.data).concat(docs.filter((r) => !ids.has(r.id)));
    company = Object.assign({}, DEFAULT_CO, b.company || {});
    Object.entries(b.counters || {}).forEach(([k, v]) => { counters[k] = Math.max(counters[k] || 0, +v || 0); });
    LS.set('aalkc.docs', docs); LS.set('aalkc.company', company); LS.set('aalkc.counters', counters);
    viewCompany();
  }

  // ---- editor -------------------------------------------------------------
  function newDoc(type) {
    const def = byId[type]; if (!def) return null;
    return { id: uid(), type, data: A.newData(def, company, nextNo(def)), saved: false };
  }
  function duplicate(rec) {
    const def = byId[rec.type];
    const d = JSON.parse(JSON.stringify(rec.data)); d.no = nextNo(def);
    current = { id: uid(), type: rec.type, data: d, saved: false };
    persist(current); location.hash = '#/doc/' + current.id;
  }

  function viewEditor(doc) {
    current = doc;
    const def = byId[doc.type];
    setTop(`<a class="btn" href="#/" title="Home">←</a><h1>${esc(def.short || def.en)} <small>${esc(def.ar)}</small></h1><span class="status" id="st">${doc.saved ? 'Saved' : 'Not saved yet — saves when you edit'}</span><span class="sp"></span>
      <select class="btn" id="zoom" aria-label="Zoom">${[['fit', 'Fit width'], ['0.6', '60%'], ['0.75', '75%'], ['1', '100%']].map(([v, l]) => `<option value="${v}"${String(zoom) === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn" id="b-new">New</button><button class="btn" id="b-dup">Duplicate</button>${doc.saved ? '<button class="btn danger" id="b-del">Delete</button>' : ''}<button class="btn primary" id="b-print">Print / Save PDF</button>`);
    $('#view').innerHTML = '<div class="editor"><div class="form" id="form"></div><div class="preview" id="preview"><div id="pages"></div></div></div>';
    buildForm(); renderPreview();
    $('#zoom').onchange = (e) => { zoom = e.target.value; LS.set('aalkc.zoom', zoom); applyZoom(); };
    $('#b-new').onclick = () => { location.hash = '#/new/' + doc.type; };
    $('#b-dup').onclick = () => { if (!current.saved) persist(current); duplicate(current); };
    if ($('#b-del')) $('#b-del').onclick = () => { if (confirm('Delete this document? This cannot be undone.')) { docs = docs.filter((r) => r.id !== doc.id); LS.set('aalkc.docs', docs); location.hash = '#/saved'; } };
    $('#b-print').onclick = printDoc;
    const form = $('#form');
    form.addEventListener('input', onInput);
    form.addEventListener('change', onInput);
    form.addEventListener('click', onAction);
  }

  const fieldInput = (f, v) => {
    const a = `data-k="${f.k}" aria-label="${esc(f.en)}"`;
    if (f.t === 'textarea') return `<textarea ${a}>${esc(v)}</textarea>`;
    if (f.t === 'select') return `<select ${a}>${f.opts.map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const type = { date: 'date', datetime: 'datetime-local', number: 'number', money: 'number' }[f.t] || 'text';
    return `<input ${a} type="${type}"${f.t === 'money' ? ' step="0.01"' : ''} value="${esc(v)}">`;
  };
  const fld = (f, d) => `<label class="fld${f.wide ? ' wide' : ''}"><span>${esc(f.en)}</span>${fieldInput(f, d[f.k] ?? '')}</label>`;
  const fs = (title, ar, body, cls = '') => `<details class="fs" open><summary>${esc(title)} <span class="ar-txt">${esc(ar || '')}</span></summary><div class="fs-body ${cls}">${body}</div></details>`;

  function buildForm() {
    const def = byId[current.type]; const d = current.data;
    const form = $('#form'); const scroll = form.scrollTop;
    let h = '';
    const hasNo = def.blocks.some((b) => b.fields && b.fields.some((f) => f.k === 'no'));
    h += fs('Document', 'المستند', `${hasNo ? '' : `<label class="fld"><span>Document No.</span><input data-k="no" value="${esc(d.no)}"></label>`}
      <label class="fld"><span>Page size</span><select data-k="_size" aria-label="Page size">${Object.entries(A.SIZES).map(([k, z]) => `<option value="${k}"${(d._size || def.size) === k ? ' selected' : ''}>${esc(z.label)}${k === def.size ? ' (default)' : ''}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" data-opt="_letterhead"${d._letterhead ? ' checked' : ''}> Print on AALKC letterhead</label>
      ${A.verify.supports(def) ? `<label class="chk"><input type="checkbox" data-opt="_verify"${d._verify !== false ? ' checked' : ''}> Verification QR (verify.aalkc.com)</label>` : ''}
      <label class="chk"><input type="checkbox" data-opt="_auth"${d._auth ? ' checked' : ''}> Company signature &amp; stamp${company.signatureImg || company.stampImg ? '' : ' <a href="#/company">(add images)</a>'}</label>`);
    def.blocks.forEach((b) => {
      switch (b.type) {
        case 'meta': h += fs('Details', 'التفاصيل', b.fields.map((f) => fld(f, d)).join('')); break;
        case 'fields': h += fs(b.en || 'Details', b.ar, b.fields.map((f) => fld(f, d)).join('')); break;
        case 'totals': if (b.fields && b.fields.length) h += fs('Totals', 'الإجماليات', b.fields.map((f) => fld(f, d)).join('')); break;
        case 'text': h += fs(b.en || 'Body', b.ar, `<label class="fld wide big"><span>Text — {field} placeholders are filled in from this form</span><textarea data-k="${b.k}">${esc(d[b.k])}</textarea></label>`, 'one'); break;
        case 'clauses': {
          const list = d[b.k] || [];
          h += fs(b.en, b.ar, list.map((c, i) => `<div class="cl"><div class="cl-top"><input data-cl="${b.k}" data-i="${i}" data-part="h" value="${esc(c.h)}" placeholder="Heading (optional)" aria-label="Clause heading"><button class="icon" data-act="up-cl" data-b="${b.k}" data-i="${i}" title="Move up" aria-label="Move up">↑</button><button class="icon" data-act="down-cl" data-b="${b.k}" data-i="${i}" title="Move down" aria-label="Move down">↓</button><button class="icon" data-act="del-cl" data-b="${b.k}" data-i="${i}" title="Remove" aria-label="Remove clause">✕</button></div><textarea data-cl="${b.k}" data-i="${i}" data-part="t" aria-label="Clause text">${esc(c.t)}</textarea></div>`).join('')
            + `<div><button class="btn sm" data-act="add-cl" data-b="${b.k}">+ Add ${b.k === 'resolutions' ? 'resolution' : b.k === 'steps' ? 'step' : 'clause'}</button></div><p class="hint">Text in {braces} is replaced with the matching form field, e.g. {b_name}.</p>`, 'one');
          break;
        }
        case 'table': {
          const cols = b.cols.filter((c) => !c.f && !c.run && c.t !== 'index' && c.t !== 'blank');
          const rows = d[b.k] || [];
          h += fs(b.en, b.ar, `<div class="rows"><table><thead><tr>${cols.map((c) => `<th>${esc(c.en)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r, i) => `<tr>${cols.map((c) => `<td${c.w ? ` style="min-width:${Math.max(56, Math.min(c.w, 110))}px"` : ' style="min-width:150px"'}><input data-t="${b.k}" data-r="${i}" data-c="${c.k}" ${['money', 'number'].includes(c.t) ? `type="number" class="numi"${c.t === 'money' ? ' step="0.01"' : ''}` : c.t === 'date' ? 'type="date"' : ''} value="${esc(r[c.k] ?? '')}" aria-label="${esc(c.en)} row ${i + 1}"></td>`).join('')}<td class="x"><button class="icon" data-act="del-row" data-b="${b.k}" data-i="${i}" title="Remove row" aria-label="Remove row ${i + 1}">✕</button></td></tr>`).join('')}</tbody></table></div><div><button class="btn sm" data-act="add-row" data-b="${b.k}">+ Add row</button></div>`, 'one');
          break;
        }
        default: break;
      }
    });
    if (def.qr) h += '<p class="hint" style="margin:4px 2px 12px">The QR code follows ZATCA Phase 1 (seller name, VAT number, timestamp, total and VAT). For invoices that must sit in the hash chain, keep issuing them from the Aalkc Mac app.</p>';
    h += '<p class="hint" style="margin:4px 2px">Legal and HR templates are starting points. Have them reviewed before signing.</p>';
    form.innerHTML = h; form.scrollTop = scroll;
  }

  let renderTimer = 0, saveTimer = 0;
  function changed() {
    clearTimeout(renderTimer); renderTimer = setTimeout(renderPreview, 120);
    clearTimeout(saveTimer); saveTimer = setTimeout(() => {
      const first = !current.saved;
      if (persist(current)) {
        const st = $('#st'); if (st) st.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (first) { history.replaceState(null, '', '#/doc/' + current.id); renderSidebar(); }
      }
    }, 400);
  }
  function onInput(e) {
    const t = e.target, d = current.data;
    if (t.dataset.opt) { d[t.dataset.opt] = t.checked; }
    else if (t.dataset.k) { d[t.dataset.k] = t.value; }
    else if (t.dataset.t) { d[t.dataset.t][+t.dataset.r][t.dataset.c] = t.value; }
    else if (t.dataset.cl) { d[t.dataset.cl][+t.dataset.i][t.dataset.part] = t.value; }
    else return;
    changed();
  }
  function onAction(e) {
    const t = e.target.closest('[data-act]'); if (!t) return;
    e.preventDefault();
    const def = byId[current.type]; const d = current.data; const k = t.dataset.b; const i = +t.dataset.i;
    const blk = def.blocks.find((b) => b.k === k);
    const list = d[k];
    if (t.dataset.act === 'add-row') list.push(A.blankRow(blk.cols));
    if (t.dataset.act === 'del-row') list.splice(i, 1);
    if (t.dataset.act === 'add-cl') list.push({ h: '', t: '' });
    if (t.dataset.act === 'del-cl') list.splice(i, 1);
    if (t.dataset.act === 'up-cl' && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
    if (t.dataset.act === 'down-cl' && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
    buildForm(); changed();
  }

  function applyZoom() {
    const pages = $('#pages'), prev = $('#preview'); if (!pages) return;
    const first = pages.querySelector('.page'); const w = first ? first.offsetWidth : 794;
    const z = zoom === 'fit' ? Math.min(1, (prev.clientWidth - 44) / w) : parseFloat(zoom);
    pages.style.zoom = z;
  }
  function renderPreview() {
    if (!current) return;
    const def = byId[current.type]; const d = current.data;
    const pages = $('#pages'); if (!pages) return;
    pages.style.zoom = 1;
    let qr = null;
    if (A.verify.supports(def) && d._verify !== false) {
      const f = A.verify.fields(def, d, company, partyOf);
      const url = A.verify.cached(f);
      if (url) qr = A.verify.qrSvg(url);
      else {
        qr = 'pending';
        const doc = current;
        A.verify.sign(f).then(() => { if (current === doc) renderPreview(); }).catch((e) => { console.warn('Signing failed', e); });
      }
    }
    A.paginate(pages, A.renderBlocks(def, d, company), { letterhead: d._letterhead, auth: d._auth, qr, size: d._size || def.size, company, no: d.no });
    applyZoom();
  }
  async function printDoc() {
    const def = byId[current.type]; const old = document.title;
    if (A.verify.supports(def) && current.data._verify !== false) {
      try { await A.verify.sign(A.verify.fields(def, current.data, company, partyOf)); } catch (e) { alert('The verification QR could not be signed in this browser. Untick "Verification QR" to print without it.'); return; }
    }
    document.title = `${current.data.no || ''} ${def.short || def.en}`.trim();
    renderPreview(); $('#pages').style.zoom = 1;
    window.print();
    document.title = old; applyZoom();
  }

  // ---- router -------------------------------------------------------------
  function route() {
    const [, r, arg] = location.hash.split('/');
    if (r === 'new' && byId[arg]) { const doc = newDoc(arg); history.replaceState(null, '', '#/doc/' + doc.id); viewEditor(doc); }
    else if (r === 'doc') {
      const rec = docs.find((x) => x.id === arg);
      if (rec) viewEditor({ id: rec.id, type: rec.type, data: JSON.parse(JSON.stringify(rec.data)), created: rec.created, updated: rec.updated, saved: true });
      else if (current && current.id === arg) viewEditor(current);
      else { location.hash = '#/'; return; }
    } else if (r === 'saved') viewSaved();
    else if (r === 'company') viewCompany();
    else viewHome();
    renderSidebar();
  }
  $('#search').addEventListener('input', renderSidebar);
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', applyZoom);
  window.addEventListener('storage', (e) => { // another tab changed data
    if (e.key === 'aalkc.docs') docs = LS.get('aalkc.docs', []);
    if (e.key === 'aalkc.company') company = Object.assign({}, DEFAULT_CO, LS.get('aalkc.company', {}));
    if (e.key === 'aalkc.counters') counters = LS.get('aalkc.counters', {});
  });
  route();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (current) renderPreview(); });
  A.app = { get current() { return current; }, byId, renderPreview };
})();
