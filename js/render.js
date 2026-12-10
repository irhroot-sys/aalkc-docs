/* AALKC Docs — calculations, document rendering and A4 pagination. */
(function () {
  'use strict';
  const A = window.AALKC;
  const n = A.num;
  // Page sizes in CSS px at 96 dpi. The letterhead is drawn from three pieces
  // (header, watermark, footer) so it fits any size: header and watermark scale
  // with the short side, the footer band spans the full page width.
  const SIZES = {
    A4: { label: 'A4 portrait', w: 794, h: 1123, mm: [210, 297] },
    A4L: { label: 'A4 landscape', w: 1123, h: 794, mm: [297, 210] },
    A5: { label: 'A5 portrait', w: 559, h: 794, mm: [148, 210] },
    A5L: { label: 'A5 landscape', w: 794, h: 559, mm: [210, 148] },
    Letter: { label: 'US Letter portrait', w: 816, h: 1056, mm: [215.9, 279.4] },
    LetterL: { label: 'US Letter landscape', w: 1056, h: 816, mm: [279.4, 215.9] },
  };

  // ---- formatting ---------------------------------------------------------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (v) => n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pad = (x) => String(x).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function fmtDate(v) {
    if (!v) return '';
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v);
    if (!m) return v;
    return `${m[3]}/${m[2]}/${m[1]}` + (m[4] ? ` ${m[4]}:${m[5]}` : '');
  }
  const RIYAL_PATHS = '<path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/><path d="M1085.73,895.8c20.06-44.47,33.32-92.750,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.250,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.350,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.140-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/>';
  const riyal = '<svg class="sar" viewBox="0 0 1124.14 1256.39" aria-label="SAR" role="img" fill="currentColor">' + RIYAL_PATHS + '</svg>';
  const cur = (d) => (d.currency && d.currency !== 'SAR' ? `<span class="cur">${esc(d.currency)}</span>` : riyal);
  const amt = (v, d) => `<span class="amt">${cur(d)}${money(v)}</span>`;

  // ---- amount in words (English) ------------------------------------------
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function under1000(x) {
    const h = Math.floor(x / 100), r = x % 100;
    const t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : '');
    return [h ? ONES[h] + ' hundred' : '', t].filter(Boolean).join(' and ');
  }
  function intWords(x) {
    if (x === 0) return 'zero';
    const scales = ['', ' thousand', ' million', ' billion', ' trillion'];
    const parts = [];
    for (let i = 0; x > 0 && i < scales.length; i++, x = Math.floor(x / 1000)) {
      const c = x % 1000;
      if (c) parts.unshift(under1000(c) + scales[i]);
    }
    return parts.join(' ');
  }
  function words(v, currency) {
    const neg = n(v) < 0; let x = Math.abs(n(v));
    let whole = Math.floor(x + 1e-9), frac = Math.round((x - whole) * 100);
    if (frac === 100) { whole += 1; frac = 0; }
    const sar = !currency || currency === 'SAR';
    const unit = sar ? 'Saudi Riyals' : currency;
    const sub = sar ? 'Halalas' : 'cents';
    let s = intWords(whole) + ' ' + unit + (frac ? ' and ' + intWords(frac) + ' ' + sub : '') + ' only';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return neg ? 'Minus ' + s.charAt(0).toLowerCase() + s.slice(1) : s;
  }

  // ---- placeholders & defaults --------------------------------------------
  function fill(str, d, company) {
    return String(str ?? '').replace(/\{(company\.)?([a-zA-Z_][\w]*)\}/g, (m, isCo, k) => {
      if (isCo) return company[k] ?? '';
      const v = d[k];
      if (v === undefined || v === null || v === '') return '[' + k.replace(/_/g, ' ') + ']';
      if (/^\d{4}-\d{2}-\d{2}/.test(v)) return fmtDate(v);
      return v;
    });
  }
  function resolveDefault(def, company, autoNo) {
    if (def === undefined || def === null) return '';
    if (def === 'today') return isoDate(new Date());
    if (def === 'now') { const d = new Date(); return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
    if (typeof def === 'string' && /^\+\d+$/.test(def)) { const d = new Date(); d.setDate(d.getDate() + parseInt(def, 10)); return isoDate(d); }
    if (def === '{auto}') return autoNo || '';
    if (typeof def === 'string' && def.includes('{company.')) return fill(def, {}, company);
    return def;
  }
  function blankRow(cols) { const r = {}; cols.forEach((c) => { if (c.def !== undefined) r[c.k] = c.def; }); return r; }
  function newData(def, company, autoNo) {
    const d = { _letterhead: true, _auth: !!def.auth, _verify: true, _size: def.size || 'A4' };
    const fields = (fs) => fs.forEach((f) => { d[f.k] = resolveDefault(f.def, company, autoNo); });
    def.blocks.forEach((b) => {
      if (b.fields) fields(b.fields);
      if (b.type === 'table') d[b.k] = JSON.parse(JSON.stringify(b.rows || [blankRow(b.cols)]));
      if (b.type === 'text') d[b.k] = b.def || '';
      if (b.type === 'clauses') d[b.k] = (b.def || []).map(([h, t]) => ({ h, t }));
    });
    if (!('no' in d)) d.no = autoNo || '';
    return d;
  }

  // ---- calculations -------------------------------------------------------
  function compute(def, d) {
    const s = {}; const rows = {};
    def.blocks.forEach((b) => {
      if (b.type !== 'table') return;
      const list = (d[b.k] || []).map((r) => Object.assign({}, r));
      b.cols.forEach((c) => {
        if (c.f) list.forEach((r) => { r[c.k] = c.f(r, d); });
        if (c.run) { let acc = c.start ? c.start(d) : 0; list.forEach((r) => { acc += c.run(r, d); r[c.k] = acc; }); }
      });
      rows[b.k] = list;
      b.cols.forEach((c) => { if (['money', 'number'].includes(c.t)) s[b.k + '.' + c.k] = list.reduce((a, r) => a + n(r[c.k]), 0); });
      if (b.lines) s[b.k] = s[b.k + '.amount'];
    });
    const tot = def.blocks.find((b) => b.type === 'totals');
    let t = null;
    if (tot) {
      const sub = s[tot.of + '.' + tot.col] || 0;
      const disc = tot.discount ? n(d.discount) : 0;
      const taxable = sub - disc;
      const rate = tot.vat ? n(d.vat_rate) : 0;
      const vat = Math.round(taxable * rate) / 100;
      const extras = (tot.extras || []).reduce((a, k) => a + n(d[k]), 0);
      t = { sub, disc, taxable, rate, vat, extras, total: taxable + vat + extras };
    }
    return { s, rows, t };
  }

  // ---- ZATCA Phase 1 QR (TLV, base64) -------------------------------------
  function tlv(fields) {
    const enc = new TextEncoder(); const bytes = [];
    fields.forEach((v, i) => { const b = enc.encode(String(v)); bytes.push(i + 1, b.length, ...b); });
    let bin = ''; bytes.forEach((x) => { bin += String.fromCharCode(x); });
    return btoa(bin);
  }
  function zatcaTimestamp(local) {
    if (!local) return '';
    const d = new Date(local.length === 16 ? local + ':00+03:00' : local); // Saudi time
    return isNaN(d) ? '' : d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  function qrSvg(text) {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
  }

  // ---- block renderers ----------------------------------------------------
  const bi = (en, ar) => `<span class="en">${esc(en)}</span>${ar && ar !== en ? `<span class="ar" lang="ar" dir="rtl">${esc(ar)}</span>` : ''}`;
  const sh = (en, ar, cls = '') => (en || ar ? `<div class="sh ${cls}"><span class="en">${esc(en)}</span><span class="ar" lang="ar" dir="rtl">${esc(ar || '')}</span></div>` : '');
  const para = (txt) => esc(txt).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  const val = (f, v, d) => {
    if (f.t === 'date' || f.t === 'datetime') return esc(fmtDate(v));
    if (f.t === 'money') return v === '' || v === undefined ? '' : amt(v, d);
    return esc(v).replace(/\n/g, '<br>');
  };

  function renderTitle(def, d) {
    if (def.title === '') return '';
    const en = def.en + (def.sub ? ` (${def.sub})` : '');
    const isTax = def.qr && d.inv_type === 'Simplified (B2C)';
    const title = isTax ? 'Simplified Tax Invoice' : en;
    const ar = isTax ? 'فاتورة ضريبية مبسطة' : def.ar;
    return `<div class="blk title"><div><div class="t-en">${esc(title)}</div><div class="t-ar" lang="ar" dir="rtl">${esc(ar)}</div></div><div class="t-no">${esc(d.no || '')}</div></div>`;
  }

  function renderBlock(b, def, d, calc, co) {
    switch (b.type) {
      case 'meta': {
        const fs = b.fields.filter((f) => !(def.title !== '' && f.k === 'no'));
        if (!fs.length) return '';
        return `<div class="blk meta" style="--cols:${Math.min(fs.length, 4)}">${fs.map((f) => `<div class="m"><div class="lbl">${bi(f.en, f.ar)}</div><div class="v">${val(f, d[f.k], d) || '&nbsp;'}</div></div>`).join('')}</div>`;
      }
      case 'fields': {
        if (b.formOnly) return '';
        if (b.subject) return d.subject ? `<div class="blk subject"><b>Subject:</b> ${esc(d.subject)}</div>` : '';
        if (b.plain) {
          const fs = b.fields.filter((f) => d[f.k]);
          if (!fs.length) return '';
          return `<div class="blk plain">${b.en ? `<div class="plain-h">${esc(b.en)}:</div>` : ''}${fs.map((f) => (b.en ? `<div>${val(f, d[f.k], d)}</div>` : `<div><b>${esc(f.en)}:</b> ${val(f, d[f.k], d)}</div>`)).join('')}</div>`;
        }
        return `<div class="blk fields">${sh(b.en, b.ar)}<div class="grid">${b.fields.map((f) => `<div class="f${f.wide ? ' wide' : ''}"><div class="lbl">${bi(f.en, f.ar)}</div><div class="v">${val(f, d[f.k], d) || '&nbsp;'}</div></div>`).join('')}</div></div>`;
      }
      case 'text': {
        const body = fill(d[b.k], d, co).trim();
        if (!body) return '';
        return `<div class="blk text">${b.en && def.title !== '' ? sh(b.en, b.ar) : ''}${para(body)}</div>`;
      }
      case 'clauses': {
        const list = (d[b.k] || []).filter((c) => (c.h || '').trim() || (c.t || '').trim());
        if (!list.length) return '';
        const head = `<div class="blk kwn">${sh(b.en, b.ar)}</div>`;
        return head + list.map((c, i) => {
          const num = b.numbered ? (b.article ? `Article ${i + 1}${c.h ? ' — ' : ''}` : `${i + 1}. `) : '';
          const h = esc(fill(c.h, d, co)); const t = esc(fill(c.t, d, co)).replace(/\n/g, '<br>');
          if (b.compact) return `<div class="blk clause compact"><b>${num}${h}${h ? ':' : ''}</b> ${t}</div>`;
          return `<div class="blk clause">${num || h ? `<div class="ch">${num}${h}</div>` : ''}<div class="ct">${t}</div></div>`;
        }).join('');
      }
      case 'table': {
        const rows = calc.rows[b.k] || [];
        if (b.lines) {
          const body = rows.filter((r) => r.label || r.amount).map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${r.amount === '' || r.amount === undefined ? '' : money(r.amount)}</td></tr>`).join('');
          return `<div class="blk tbl lines">${sh(b.en, b.ar)}<table><tbody>${body || '<tr><td colspan="2">&nbsp;</td></tr>'}</tbody><tfoot><tr><td>Total ${esc(b.en.replace(/^(Add|Less): /, ''))}</td><td class="num">${amt(calc.s[b.k] || 0, d)}</td></tr></tfoot></table></div>`;
        }
        const cols = b.cols;
        const th = cols.map((c) => `<th class="${['money', 'number', 'pct'].includes(c.t) ? 'num' : ''}"${c.w ? ` style="width:${c.w}px"` : ''}>${bi(c.en, c.ar)}</th>`).join('');
        const cell = (c, r, i) => {
          if (c.t === 'index') return `<td class="idx">${i + 1}</td>`;
          if (c.t === 'blank') return '<td></td>';
          if (c.t === 'money') return `<td class="num">${r[c.k] === '' || r[c.k] === undefined ? '' : money(r[c.k])}</td>`;
          if (c.t === 'pct') return `<td class="num">${n(r[c.k]).toFixed(1)}%</td>`;
          if (c.t === 'number') return `<td class="num">${esc(r[c.k])}</td>`;
          if (c.t === 'date') return `<td>${esc(fmtDate(r[c.k]))}</td>`;
          return `<td>${esc(r[c.k]).replace(/\n/g, '<br>')}</td>`;
        };
        const body = rows.map((r, i) => `<tr>${cols.map((c) => cell(c, r, i)).join('')}</tr>`).join('');
        let foot = '';
        if (b.sums) {
          const first = cols.findIndex((c) => b.sums.includes(c.k));
          foot = `<tfoot><tr>${first > 0 ? `<td colspan="${first}">Total</td>` : ''}${cols.slice(Math.max(first, 0)).map((c) => (b.sums.includes(c.k) ? `<td class="num">${c.t === 'money' ? money(calc.s[b.k + '.' + c.k]) : calc.s[b.k + '.' + c.k]}</td>` : '<td></td>')).join('')}</tr></tfoot>`;
        }
        return `<div class="blk tbl${b.small ? ' small' : ''}">${b.k === 'items' ? '' : sh(b.en, b.ar)}<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
      }
      case 'totals': {
        const t = calc.t; const r = [];
        r.push([b.vat ? 'Total excl. VAT' : 'Subtotal', b.vat ? 'الإجمالي غير شامل الضريبة' : 'المجموع', t.sub]);
        if (t.disc) { r.push(['Discount', 'الخصم', -t.disc]); if (b.vat) r.push(['Taxable Amount', 'المبلغ الخاضع للضريبة', t.taxable]); }
        if (b.vat) r.push([`VAT ${t.rate}%`, `ضريبة القيمة المضافة ${t.rate}٪`, t.vat]);
        (b.extras || []).forEach((k) => { if (n(d[k])) { const f = b.fields.find((x) => x.k === k); r.push([f.en, f.ar, n(d[k])]); } });
        const [ten, tar] = b.labelTotal || (b.vat ? ['Total incl. VAT', 'الإجمالي شامل الضريبة'] : ['Grand Total', 'الإجمالي']);
        let left = '';
        if (b.qr) {
          const payload = tlv([d.s_name || co.nameEn, d.s_vat || co.vat || '', zatcaTimestamp(d.issued), t.total.toFixed(2), t.vat.toFixed(2)]);
          left += `<div class="qr">${qrSvg(payload)}</div>`;
        }
        if (b.words) left += `<div class="words"><div class="lbl">${bi('Amount in words', 'المبلغ كتابة')}</div><div>${esc(words(t.total, d.currency))}</div></div>`;
        return `<div class="blk totals"><div class="tl">${left}</div><table class="tt">${r.map(([en, ar, v]) => `<tr><td>${bi(en, ar)}</td><td class="num">${amt(v, d)}</td></tr>`).join('')}<tr class="grand"><td>${bi(ten, tar)}</td><td class="num">${amt(t.total, d)}</td></tr></table></div>`;
      }
      case 'calc': {
        return `<div class="blk calc">${sh(b.en, b.ar)}<table>${b.rows.map((row) => {
          const v = row.v(calc.s, d) || 0;
          const cls = [row.strong ? 'strong' : '', row.check ? (Math.abs(v) < 0.005 ? 'ok' : 'bad') : ''].join(' ');
          return `<tr class="${cls}"><td>${bi(row.en, row.ar)}</td><td class="num">${amt(v, d)}</td></tr>${row.words ? `<tr class="w"><td colspan="2">${esc(words(v))}</td></tr>` : ''}`;
        }).join('')}</table></div>`;
      }
      case 'amount': {
        const v = n(d[b.k]);
        const row = (en, ar, x) => `<div class="ar-row"><div class="lbl">${bi(en, ar)}</div><div class="v">${x || '&nbsp;'}</div></div>`;
        return `<div class="blk amount"><div class="big">${amt(v, d)}</div>
          ${row(b.fromEn, b.fromAr, esc(d[b.fromKey]))}
          ${row('The sum of', 'مبلغ وقدره', esc(words(v)))}
          ${row(b.forEn, b.forAr, esc(d[b.forKey]).replace(/\n/g, '<br>'))}
          <div class="ar-split">${row('Method', 'طريقة الدفع', esc(d.method))}${row('Cheque / Ref. No.', 'رقم الشيك / المرجع', esc(d.cheque_no))}${row('Bank', 'البنك', esc(d.bank))}</div>
          ${d.invoice_ref ? row('Against Invoice', 'مقابل فاتورة', esc(d.invoice_ref)) : ''}${d.account ? row('Expense Account', 'حساب المصروف', esc(d.account)) : ''}</div>`;
      }
      case 'signatures': {
        return `<div class="blk sigs" style="--cols:${Math.min(b.parties.length, 3)}">${b.parties.map((p) => {
          const showArt = p.stamp && d._auth;
          const name = p.name ? fill(p.name, d, co) : '';
          const by = p.by ? fill(p.by, d, co) : '';
          return `<div class="sig"><div class="sig-h">${bi(p.en, p.ar)}</div><div class="sig-space">${showArt && co.signatureImg ? `<img class="s-img" src="${esc(co.signatureImg)}" alt="">` : ''}${showArt && co.stampImg ? `<img class="st-img" src="${esc(co.stampImg)}" alt="">` : ''}</div><div class="sig-line">Signature</div>${name && !/^\[/.test(name) ? `<div class="sig-name">${esc(name)}</div>` : '<div class="sig-name">Name: </div>'}${by && !/^\[/.test(by) ? `<div class="sig-by">By: ${esc(by)}</div>` : ''}<div class="sig-date">Date:</div></div>`;
        }).join('')}</div>`;
      }
      default: return '';
    }
  }

  function renderBlocks(def, d, co) {
    const calc = compute(def, d);
    return renderTitle(def, d) + def.blocks.map((b) => renderBlock(b, def, d, calc, co)).join('');
  }

  function authBand(co, auth, qr) {
    const q = qr ? `<div class="auth-qr">${qr === 'pending' ? '<div class="qr-wait">Signing…</div>' : qr}<div class="qr-cap"><span class="en">Scan to verify</span><span class="ar" lang="ar" dir="rtl">امسح للتحقق</span><span>verify.aalkc.com</span></div></div>` : '';
    if (!auth) return `<div class="auth only-qr"><div></div>${q}</div>`;
    return `<div class="auth"><div class="auth-l"><div class="auth-for">${bi('For ' + (co.nameEn || ''), co.nameAr ? 'عن ' + co.nameAr : '')}</div><div class="auth-sig">${co.signatureImg ? `<img src="${esc(co.signatureImg)}" alt="">` : ''}</div><div class="auth-name">${esc(co.signatory || '')}</div><div class="auth-title">${esc(co.signatoryTitle || '')}</div></div>${q}<div class="auth-r">${co.stampImg ? `<img src="${esc(co.stampImg)}" alt="">` : ''}</div></div>`;
  }

  // ---- pagination ---------------------------------------------------------
  function paginate(container, html, opts) {
    container.innerHTML = '';
    const sz = SIZES[opts.size] || SIZES.A4;
    const sc = Math.min(sz.w, sz.h) / 794;          // letterhead scale
    const cz = sc < 0.9 ? 0.8 : 1;                  // content zoom on small pages
    const hh = 166.67 * sc, fh = 105 * sz.w / 794;  // header / footer heights
    let ps = document.getElementById('aalkc-page-size');
    if (!ps) { ps = document.createElement('style'); ps.id = 'aalkc-page-size'; document.head.appendChild(ps); }
    ps.textContent = `@page { size: ${sz.mm[0]}mm ${sz.mm[1]}mm; margin: 0; }`;
    const src = document.createElement('div'); src.innerHTML = html;
    const pages = [];
    const newPage = () => {
      const pg = document.createElement('div');
      pg.className = 'page';
      pg.style.cssText = `width:${sz.w}px;height:${sz.h}px;--pw:${sz.mm[0]}mm;--ph:${sz.mm[1] - 0.5}mm;--s:${sc};--cz:${cz};--hh:${hh}px;--fh:${fh}px`;
      pg.innerHTML = `${opts.letterhead ? '<img class="lh-h" src="assets/lh-header.svg" alt=""><img class="lh-w" src="assets/lh-watermark.svg" alt=""><img class="lh-f" src="assets/lh-footer.svg" alt="">' : ''}<div class="pg-body"><div class="pg-in"></div></div><div class="pg-num"></div>`;
      container.appendChild(pg);
      const p = { el: pg, box: pg.querySelector('.pg-body'), body: pg.querySelector('.pg-in') };
      pages.push(p); return p;
    };
    const over = (p) => p.box.scrollHeight > p.box.clientHeight + 1;
    let page = newPage();
    const shell = (blk, first) => {
      const c = blk.cloneNode(true);
      c.querySelector('tbody').innerHTML = '';
      const tf = c.querySelector('tfoot'); if (tf) tf.remove();
      const h = c.querySelector('.sh');
      if (h && !first) h.querySelector('.en').textContent += ' (continued)';
      return c;
    };
    for (const blk of [...src.children]) {
      page.body.appendChild(blk);
      if (!over(page)) continue;
      const rows = blk.classList.contains('tbl') ? [...blk.querySelectorAll('tbody > tr')] : [];
      if (rows.length > 1) {
        const foot = blk.querySelector('tfoot');
        blk.remove();
        let piece = shell(blk, true);
        page.body.appendChild(piece);
        if (over(page) && page.body.children.length > 1) { piece.remove(); page = newPage(); page.body.appendChild(piece); }
        for (const r of rows) {
          piece.querySelector('tbody').appendChild(r);
          if (over(page) && piece.querySelector('tbody').rows.length > 1) {
            r.remove(); page = newPage(); piece = shell(blk, false); page.body.appendChild(piece); piece.querySelector('tbody').appendChild(r);
          }
        }
        if (foot) {
          piece.querySelector('table').appendChild(foot);
          const tb = piece.querySelector('tbody');
          if (over(page) && tb.rows.length > 1) {
            const last = tb.rows[tb.rows.length - 1]; last.remove(); foot.remove();
            page = newPage(); piece = shell(blk, false); page.body.appendChild(piece);
            piece.querySelector('tbody').appendChild(last); piece.querySelector('table').appendChild(foot);
          }
        }
      } else if (page.body.children.length > 1) {
        blk.remove();
        const prev = page.body.lastElementChild;
        page = newPage();
        if (prev && prev.classList.contains('kwn')) page.body.appendChild(prev); // keep heading with its first clause
        page.body.appendChild(blk);
      }
    }
    const addAuth = (p) => {
      p.el.insertAdjacentHTML('beforeend', `<div class="auth-wrap">${authBand(opts.company, opts.auth, opts.qr)}</div>`);
      const h = p.el.querySelector('.auth-wrap').getBoundingClientRect().height / (parseFloat(getComputedStyle(container).zoom) || 1);
      p.box.style.bottom = `calc(var(--fh) + 40px * var(--s) + ${Math.ceil(h) + 8}px)`;
    };
    const dropAuth = (p) => { p.el.querySelector('.auth-wrap').remove(); p.box.style.bottom = ''; };
    if (opts.auth || opts.qr) {
      const last = pages[pages.length - 1];
      addAuth(last);
      if (over(last)) {
        dropAuth(last);
        const p = newPage(); addAuth(p);
        const moved = [];
        // carry at least the last block over, so the band never sits on a page of its own
        do {
          const c = last.body.lastElementChild; if (!c || last.body.children.length === 1) break; moved.unshift(c); c.remove();
        } while (last.body.lastElementChild && last.body.lastElementChild.classList.contains('kwn'));
        moved.forEach((c) => p.body.appendChild(c));
      }
    }
    pages.forEach((p, i) => { p.el.querySelector('.pg-num').textContent = `${opts.no ? opts.no + '  ·  ' : ''}Page ${i + 1} of ${pages.length}`; });
    return pages.length;
  }

  Object.assign(A, { SIZES, esc, money, fmtDate, words, fill, newData, compute, renderBlocks, paginate, tlv, zatcaTimestamp, blankRow, isoDate });
})();
