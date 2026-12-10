/* AALKC Docs — document type definitions.
 * Every document is described declaratively as a list of blocks; js/render.js
 * draws them and js/app.js builds the matching form. Formulas are plain
 * functions: row formulas get (row, data), calc rows get (sums, data). */
(function () {
  'use strict';
  const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

  // ---- field helpers ------------------------------------------------------
  const T = (k, en, ar, def, o) => Object.assign({ k, en, ar, t: 'text', def }, o);
  const W = (k, en, ar, def, o) => Object.assign({ k, en, ar, t: 'text', def, wide: true }, o);
  const D = (k, en, ar, def = 'today', o) => Object.assign({ k, en, ar, t: 'date', def }, o);
  const N = (k, en, ar, def, o) => Object.assign({ k, en, ar, t: 'number', def }, o);
  const M = (k, en, ar, def, o) => Object.assign({ k, en, ar, t: 'money', def }, o);
  const A = (k, en, ar, def, o) => Object.assign({ k, en, ar, t: 'textarea', def, wide: true }, o);
  const S = (k, en, ar, opts, def, o) => Object.assign({ k, en, ar, t: 'select', opts, def: def ?? opts[0] }, o);

  // ---- block helpers ------------------------------------------------------
  const meta = (fields) => ({ type: 'meta', fields });
  const hdr = (...extra) => meta([T('no', 'Document No.', 'رقم المستند', '{auto}'), D('date', 'Date', 'التاريخ'), ...extra]);
  const sec = (en, ar, fields, o) => Object.assign({ type: 'fields', en, ar, fields }, o);
  const text = (k, en, ar, def) => ({ type: 'text', k, en, ar, def });
  const clauses = (k, en, ar, def, o) => Object.assign({ type: 'clauses', k, en, ar, def }, o);
  const table = (k, en, ar, cols, o) => Object.assign({ type: 'table', k, en, ar, cols }, o);
  const lines = (k, en, ar, rows, o) => Object.assign({
    type: 'table', k, en, ar, lines: true, sums: ['amount'],
    cols: [{ k: 'label', en: 'Item', ar: 'البند', t: 'text' }, { k: 'amount', en: 'Amount', ar: 'المبلغ', t: 'money', w: 120 }],
    rows: rows.map(([label, amount]) => ({ label, amount: amount ?? '' })),
  }, o);
  const calc = (en, ar, rows) => ({ type: 'calc', en, ar, rows });
  const totals = (o) => Object.assign({ type: 'totals', of: 'items', col: 'amount', vat: true, discount: true, words: true }, o);
  const sigs = (parties, o) => Object.assign({ type: 'signatures', parties }, o);
  const amount = (o) => Object.assign({ type: 'amount' }, o);

  // ---- common sets --------------------------------------------------------
  const C = {
    no: { k: 'no', en: '#', ar: '#', t: 'index', w: 28 },
    desc: { k: 'desc', en: 'Description', ar: 'الوصف', t: 'text' },
    unit: { k: 'unit', en: 'Unit', ar: 'الوحدة', t: 'text', w: 58, def: 'Each' },
    qty: { k: 'qty', en: 'Qty', ar: 'الكمية', t: 'number', w: 52, def: 1 },
    price: { k: 'price', en: 'Unit Price', ar: 'سعر الوحدة', t: 'money', w: 86 },
    amount: { k: 'amount', en: 'Amount', ar: 'المبلغ', t: 'money', w: 96, f: (r) => n(r.qty) * n(r.price) },
  };
  const ITEMS = [C.no, C.desc, C.unit, C.qty, C.price, C.amount];
  const items = (o) => Object.assign({ type: 'table', k: 'items', en: 'Items', ar: 'البنود', cols: ITEMS, rows: [{ desc: '', unit: 'Each', qty: 1, price: '' }] }, o);
  const vatRate = N('vat_rate', 'VAT Rate %', 'نسبة الضريبة', 15);
  const discount = M('discount', 'Discount', 'الخصم', 0);
  const customer = (en = 'Bill To', ar = 'فاتورة إلى') => sec(en, ar, [
    T('cust_name', 'Customer', 'العميل'), T('cust_vat', 'Customer VAT No.', 'الرقم الضريبي للعميل'),
    T('cust_cr', 'Customer C.R.', 'السجل التجاري'), T('cust_contact', 'Attention', 'عناية'),
    W('cust_address', 'Address', 'العنوان'),
  ]);
  const terms = (def) => clauses('terms', 'Terms & Conditions', 'الشروط والأحكام', def, { compact: true });
  const parties2 = (aEn = 'First Party', aAr = 'الطرف الأول', bEn = 'Second Party', bAr = 'الطرف الثاني') => [
    sec(aEn + ' (Company)', aAr, [
      T('a_name', 'Name', 'الاسم', '{company.nameEn}'), T('a_cr', 'C.R. No.', 'السجل التجاري', '{company.cr}'),
      T('a_rep', 'Represented by', 'يمثلها', '{company.signatory}'), T('a_title', 'Title', 'الصفة', '{company.signatoryTitle}'),
      W('a_address', 'Address', 'العنوان', '{company.addressEn}'),
    ]),
    sec(bEn, bAr, [
      T('b_name', 'Name', 'الاسم'), T('b_cr', 'C.R. / ID No.', 'السجل التجاري / الهوية'),
      T('b_rep', 'Represented by', 'يمثلها'), T('b_title', 'Title', 'الصفة'),
      W('b_address', 'Address', 'العنوان'),
    ]),
  ];
  const sig2 = sigs([{ en: 'First Party', ar: 'الطرف الأول', name: '{a_name}', by: '{a_rep}' }, { en: 'Second Party', ar: 'الطرف الثاني', name: '{b_name}', by: '{b_rep}' }]);
  const employee = (extra = []) => sec('Employee', 'الموظف', [
    T('emp_name', 'Employee Name', 'اسم الموظف'), T('emp_id', 'Employee No.', 'الرقم الوظيفي'),
    T('emp_iqama', 'ID / Iqama No.', 'رقم الهوية / الإقامة'), T('emp_nat', 'Nationality', 'الجنسية'),
    T('emp_title', 'Job Title', 'المسمى الوظيفي'), T('emp_dept', 'Department', 'القسم'), ...extra,
  ]);
  const govLaw = ['Governing Law', 'This Agreement is governed by the laws of the Kingdom of Saudi Arabia. Any dispute that cannot be settled amicably within thirty (30) days shall be referred to the competent courts of the Kingdom of Saudi Arabia.'];
  const entire = ['Entire Agreement', 'This Agreement constitutes the entire agreement between the Parties on its subject and supersedes all prior understandings. Any amendment must be in writing and signed by both Parties.'];
  const notices = ['Notices', 'Notices shall be in writing and delivered by hand, registered mail or e-mail to the addresses stated above.'];
  const confidential = ['Confidentiality', 'Each Party shall keep confidential all information received from the other Party under this Agreement and use it only for the purposes of this Agreement.'];
  const termination = ['Termination', 'Either Party may terminate this Agreement by thirty (30) days\' written notice, or immediately if the other Party commits a material breach that is not remedied within fifteen (15) days of written notice.'];
  const fs = (k, en, ar, rows) => lines(k, en, ar, rows);

  // ---- definitions --------------------------------------------------------
  const G = {
    corp: 'Corporate & Legal', sales: 'Sales & Invoicing', ops: 'Delivery & Logistics',
    ctr: 'Contracts & Agreements', fin: 'Financial Statements & Accounting', hr: 'Human Resources',
  };
  const D48 = [
    { id: 'business-plan', n: 1, g: G.corp, en: 'Business Plan', ar: 'خطة العمل', p: 'BP', blocks: [
      meta([T('no', 'Reference', 'المرجع', '{auto}'), D('date', 'Date', 'التاريخ'), T('period', 'Plan Period', 'فترة الخطة', '2027 – 2029'), T('prepared_by', 'Prepared by', 'إعداد', '{company.signatory}')]),
      clauses('sections', 'Plan', 'الخطة', [
        ['Executive Summary', 'A one-page overview of the company, the opportunity, the plan and the funding or decisions required.'],
        ['Company Overview', '{company.nameEn} is a Saudi company registered under C.R. {company.cr}, based in {company.addressEn}.'],
        ['Market Analysis', 'Target market, size, growth, customer segments and the main competitors.'],
        ['Products & Services', 'What the company offers, pricing approach and differentiation.'],
        ['Marketing & Sales Strategy', 'Channels, key accounts, sales process and targets.'],
        ['Operations Plan', 'Facilities, equipment, suppliers, processes and quality controls.'],
        ['Management & Organization', 'Ownership, management team, organization chart and hiring plan (including Saudization targets).'],
        ['Risk Analysis', 'Main risks and how each will be mitigated.'],
      ], { numbered: true }),
      table('projection', 'Financial Projections (SAR)', 'التوقعات المالية', [
        { k: 'year', en: 'Year', ar: 'السنة', t: 'text', w: 70 }, { k: 'revenue', en: 'Revenue', ar: 'الإيرادات', t: 'money' },
        { k: 'costs', en: 'Costs', ar: 'التكاليف', t: 'money' }, { k: 'profit', en: 'Net Profit', ar: 'صافي الربح', t: 'money', f: (r) => n(r.revenue) - n(r.costs) },
      ], { rows: [{ year: '2027' }, { year: '2028' }, { year: '2029' }], sums: ['revenue', 'costs', 'profit'] }),
    ] },
    { id: 'company-profile', n: 2, g: G.corp, en: 'Company Profile', ar: 'الملف التعريفي للشركة', p: 'CP', blocks: [
      meta([D('date', 'Edition', 'الإصدار'), T('cr', 'C.R. No.', 'السجل التجاري', '{company.cr}'), T('vat', 'VAT No.', 'الرقم الضريبي', '{company.vat}'), T('founded', 'Established', 'تأسست', '')]),
      clauses('sections', 'About Us', 'من نحن', [
        ['Who We Are', '{company.nameEn} ({company.nameAr}) is a Saudi company delivering engineering, contracting and supply services across the Kingdom.'],
        ['Vision', 'To be the most trusted partner for engineering and supply in the region.'],
        ['Mission', 'Engineering a stronger tomorrow through quality work, safety and integrity.'],
        ['Core Values', 'Integrity · Quality · Safety · Commitment · Teamwork'],
      ]),
      table('services', 'Our Services', 'خدماتنا', [C.no, { k: 'service', en: 'Service', ar: 'الخدمة', t: 'text', w: 170 }, { k: 'detail', en: 'Details', ar: 'التفاصيل', t: 'text' }], { rows: [{ service: '' }] }),
      table('projects', 'Key Projects & Clients', 'المشاريع والعملاء', [C.no, { k: 'project', en: 'Project', ar: 'المشروع', t: 'text' }, { k: 'client', en: 'Client', ar: 'العميل', t: 'text', w: 140 }, { k: 'year', en: 'Year', ar: 'السنة', t: 'text', w: 60 }], { rows: [{ project: '' }] }),
      sec('Contact', 'التواصل', [T('c_phone', 'Phone', 'الهاتف', '{company.phone}'), T('c_email', 'Email', 'البريد', '{company.email}'), T('c_web', 'Website', 'الموقع', '{company.web}'), W('c_addr', 'Address', 'العنوان', '{company.addressEn}')]),
    ] },
    { id: 'letter', n: 3, g: G.corp, en: 'Letterhead', ar: 'خطاب رسمي', title: '', p: 'LTR', auth: true, blocks: [
      meta([T('no', 'Ref.', 'المرجع', '{auto}'), D('date', 'Date', 'التاريخ')]),
      sec('To', 'إلى', [T('to_name', 'Name', 'الاسم'), T('to_title', 'Title / Company', 'الصفة / الشركة'), W('to_address', 'Address', 'العنوان')], { plain: true }),
      sec('', '', [W('subject', 'Subject', 'الموضوع')], { plain: true, subject: true }),
      text('body', 'Letter', 'نص الخطاب', 'Dear Sir / Madam,\n\nWrite the body of the letter here.\n\nYours faithfully,'),
    ] },
    { id: 'moa', n: 4, g: G.corp, en: 'Memorandum of Association', ar: 'عقد التأسيس', p: 'MOA', blocks: [
      meta([T('no', 'Reference', 'المرجع', '{auto}'), D('date', 'Date', 'التاريخ'), T('city', 'City', 'المدينة', 'Al Qatif')]),
      sec('Company', 'الشركة', [T('co_name', 'Company Name', 'اسم الشركة', '{company.nameEn}'), T('co_name_ar', 'Arabic Name', 'الاسم بالعربية', '{company.nameAr}'), S('co_type', 'Legal Form', 'الشكل القانوني', ['Limited Liability Company', 'Simplified Joint Stock Company', 'Joint Stock Company', 'General Partnership', 'Limited Partnership']), M('capital', 'Capital (SAR)', 'رأس المال', 100000), W('co_hq', 'Head Office', 'المركز الرئيسي', '{company.addressEn}')]),
      table('partners', 'Shareholders', 'الشركاء', [C.no, { k: 'name', en: 'Name', ar: 'الاسم', t: 'text' }, { k: 'nat', en: 'Nationality', ar: 'الجنسية', t: 'text', w: 80 }, { k: 'id', en: 'ID / C.R.', ar: 'الهوية', t: 'text', w: 90 }, { k: 'shares', en: 'Shares', ar: 'الحصص', t: 'number', w: 60 }, { k: 'value', en: 'Value (SAR)', ar: 'القيمة', t: 'money', w: 90 }], { rows: [{ name: '' }, { name: '' }], sums: ['shares', 'value'] }),
      clauses('articles', 'Articles', 'المواد', [
        ['Name', 'The name of the company is "{co_name}" ({co_name_ar}), a {co_type} incorporated under the Saudi Companies Law.'],
        ['Objects', 'The objects of the company are: [list activities as per the Ministry of Commerce activity codes].'],
        ['Head Office', 'The head office of the company is located at {co_hq}. Branches may be established inside or outside the Kingdom by decision of the partners.'],
        ['Duration', 'The duration of the company is ninety-nine (99) Gregorian years starting from the date of its registration in the Commercial Register.'],
        ['Capital', 'The capital of the company is SAR {capital}, divided among the shareholders as set out in the table above, fully paid.'],
        ['Management', 'The company shall be managed by one or more managers appointed by the shareholders, who shall have the powers set out in the Articles of Association.'],
        ['Profits and Losses', 'Net profits and losses shall be distributed among the shareholders in proportion to their shares after setting aside any statutory reserve.'],
        ['Dissolution', 'The company shall be dissolved in the cases provided for in the Companies Law and liquidated in accordance with its provisions.'],
      ], { numbered: true, article: true }),
      sigs([{ en: 'Shareholder', ar: 'شريك' }, { en: 'Shareholder', ar: 'شريك' }]),
    ] },
    { id: 'aoa', n: 5, g: G.corp, en: 'Articles of Association', ar: 'النظام الأساسي', p: 'AOA', blocks: [
      meta([T('no', 'Reference', 'المرجع', '{auto}'), D('date', 'Date', 'التاريخ'), T('co_name', 'Company', 'الشركة', '{company.nameEn}'), T('cr', 'C.R. No.', 'السجل التجاري', '{company.cr}')]),
      clauses('articles', 'Articles', 'المواد', [
        ['Definitions', 'In these Articles, "Company" means {co_name}; "Law" means the Saudi Companies Law and its implementing regulations.'],
        ['Shares and Transfer', 'Shares may be transferred to third parties only after offering them to the existing shareholders, who have a pre-emption right exercisable within thirty (30) days.'],
        ['General Assembly', 'The General Assembly consists of all shareholders and meets at least once a year within six months after the end of the financial year.'],
        ['Board / Managers', 'The Company is managed by a board of [number] managers / directors appointed by the General Assembly for a term of [number] years, renewable.'],
        ['Powers of the Managers', 'The managers have the widest powers to manage the Company, including signing contracts, opening bank accounts and representing the Company before government bodies and courts.'],
        ['Financial Year', 'The financial year starts on 1 January and ends on 31 December of each year.'],
        ['Accounts and Auditor', 'The Company shall keep proper books of account and appoint a licensed external auditor.'],
        ['Reserves', 'The Company shall set aside a percentage of net profits as a reserve as required by the Law.'],
        ['Amendment', 'These Articles may be amended by resolution of shareholders representing the majority required by the Law.'],
      ], { numbered: true, article: true }),
      sigs([{ en: 'Chairman / Manager', ar: 'الرئيس / المدير' }, { en: 'Secretary', ar: 'أمين السر' }]),
    ] },
    { id: 'operating-agreement', n: 6, g: G.corp, en: 'Operating Agreement', ar: 'اتفاقية التشغيل', p: 'OA', blocks: [
      hdr(T('co_name', 'Company', 'الشركة', '{company.nameEn}')),
      table('members', 'Members', 'الأعضاء', [C.no, { k: 'name', en: 'Member', ar: 'العضو', t: 'text' }, { k: 'contribution', en: 'Contribution (SAR)', ar: 'المساهمة', t: 'money', w: 110 }, { k: 'pct', en: 'Interest %', ar: 'النسبة', t: 'number', w: 70 }], { rows: [{ name: '' }, { name: '' }], sums: ['contribution', 'pct'] }),
      clauses('articles', 'Agreement', 'الاتفاقية', [
        ['Formation', 'The Members agree to operate {co_name} in accordance with this Agreement and the Saudi Companies Law.'],
        ['Capital Contributions', 'Each Member has contributed the amount set out above. No Member is required to make additional contributions without unanimous consent.'],
        ['Allocation of Profits and Losses', 'Profits and losses are allocated to the Members in proportion to their interests.'],
        ['Management and Voting', 'The Company is managed by its Members / appointed Manager. Decisions require a majority of interests unless this Agreement requires unanimity.'],
        ['Distributions', 'Distributions are made at the times and in the amounts decided by the Members, subject to applicable reserves.'],
        ['Transfer of Interests', 'No Member may transfer an interest without first offering it to the other Members on the same terms.'],
        ['Withdrawal and Dissolution', 'The Company is dissolved upon unanimous decision of the Members or as required by law.'],
        govLaw,
      ], { numbered: true }),
      sigs([{ en: 'Member', ar: 'عضو' }, { en: 'Member', ar: 'عضو' }]),
    ] },
    { id: 'bylaws', n: 7, g: G.corp, en: 'Company Bylaws', ar: 'اللائحة الداخلية للشركة', p: 'BYL', blocks: [
      meta([T('no', 'Version', 'الإصدار', '1.0'), D('date', 'Effective Date', 'تاريخ السريان'), T('approved_by', 'Approved by', 'اعتماد', 'Board of Directors')]),
      clauses('articles', 'Bylaws', 'اللائحة', [
        ['Purpose and Scope', 'These Bylaws govern the internal organization and procedures of {company.nameEn}.'],
        ['Board of Directors', 'Composition, term of office, appointment and removal of directors.'],
        ['Board Meetings', 'Meetings are held at least [four] times a year. A quorum is a majority of directors. Resolutions pass by majority; the chairman has a casting vote.'],
        ['Officers', 'The Board appoints a General Manager, Finance Manager and Secretary and defines their authorities.'],
        ['Delegation of Authority', 'Financial and signing limits are set out in the Delegation of Authority Matrix approved by the Board.'],
        ['Conflicts of Interest', 'Directors and officers must disclose any personal interest in a transaction and abstain from voting on it.'],
        ['Records', 'Minutes of all meetings and resolutions are kept by the Secretary.'],
        ['Amendment', 'These Bylaws may be amended by resolution of the Board.'],
      ], { numbered: true, article: true }),
    ] },
    { id: 'board-resolution', n: 8, g: G.corp, en: 'Board Resolution', ar: 'قرار مجلس الإدارة', p: 'BR', blocks: [
      meta([T('no', 'Resolution No.', 'رقم القرار', '{auto}'), D('date', 'Date', 'التاريخ'), T('place', 'Place', 'المكان', 'Head Office'), S('kind', 'Type', 'النوع', ['Meeting', 'Written (by circulation)'])]),
      text('preamble', 'Preamble', 'الديباجة', 'The Board of Directors of {company.nameEn} (C.R. {company.cr}) met on the date above, with a valid quorum present, and RESOLVED as follows:'),
      clauses('resolutions', 'Resolutions', 'القرارات', [['', 'To authorize [name], [title], to open and operate bank accounts in the name of the Company with [bank].'], ['', 'To authorize the General Manager to sign all documents necessary to implement this resolution.']], { numbered: true }),
      table('directors', 'Directors', 'أعضاء المجلس', [C.no, { k: 'name', en: 'Name', ar: 'الاسم', t: 'text' }, { k: 'pos', en: 'Position', ar: 'المنصب', t: 'text', w: 120 }, { k: 'vote', en: 'Vote', ar: 'التصويت', t: 'text', w: 70, def: 'For' }, { k: 'sig', en: 'Signature', ar: 'التوقيع', t: 'blank', w: 110 }], { rows: [{ name: '', pos: 'Chairman', vote: 'For' }, { name: '', pos: 'Director', vote: 'For' }] }),
    ] },
    { id: 'meeting-minutes', n: 9, g: G.corp, en: 'Meeting Minutes', ar: 'محضر اجتماع', p: 'MOM', blocks: [
      meta([T('no', 'Minutes No.', 'رقم المحضر', '{auto}'), D('date', 'Date', 'التاريخ'), T('time', 'Time', 'الوقت', '10:00'), T('location', 'Location', 'المكان', 'Head Office')]),
      sec('Meeting', 'الاجتماع', [W('title', 'Meeting Title', 'عنوان الاجتماع'), T('chair', 'Chaired by', 'رئيس الاجتماع'), T('secretary', 'Minutes by', 'المقرر')]),
      table('attendees', 'Attendees', 'الحضور', [C.no, { k: 'name', en: 'Name', ar: 'الاسم', t: 'text' }, { k: 'role', en: 'Role / Company', ar: 'الصفة', t: 'text', w: 150 }, { k: 'status', en: 'Status', ar: 'الحالة', t: 'text', w: 80, def: 'Present' }], { rows: [{ name: '', status: 'Present' }] }),
      clauses('agenda', 'Agenda & Discussion', 'جدول الأعمال والنقاش', [['Opening', 'The chair opened the meeting and confirmed the agenda.'], ['', '']], { numbered: true }),
      table('actions', 'Action Items', 'المهام', [C.no, { k: 'action', en: 'Action', ar: 'الإجراء', t: 'text' }, { k: 'owner', en: 'Owner', ar: 'المسؤول', t: 'text', w: 110 }, { k: 'due', en: 'Due', ar: 'الموعد', t: 'date', w: 80 }], { rows: [{ action: '' }] }),
      sec('', '', [T('next', 'Next Meeting', 'الاجتماع القادم')], { plain: true }),
      sigs([{ en: 'Chairperson', ar: 'رئيس الاجتماع', name: '{chair}' }, { en: 'Secretary', ar: 'المقرر', name: '{secretary}' }]),
    ] },
    { id: 'poa', n: 10, g: G.corp, en: 'Power of Attorney', ar: 'وكالة رسمية', p: 'POA', blocks: [
      hdr(D('valid_until', 'Valid Until', 'صالحة حتى', '')),
      sec('Principal', 'الموكل', [T('pr_name', 'Name', 'الاسم', '{company.nameEn}'), T('pr_id', 'C.R. / ID No.', 'السجل / الهوية', '{company.cr}'), T('pr_rep', 'Represented by', 'يمثله', '{company.signatory}'), T('pr_title', 'Title', 'الصفة', '{company.signatoryTitle}')]),
      sec('Attorney', 'الوكيل', [T('at_name', 'Name', 'الاسم'), T('at_id', 'ID / Iqama No.', 'رقم الهوية / الإقامة'), T('at_nat', 'Nationality', 'الجنسية'), T('at_title', 'Position', 'الوظيفة')]),
      text('grant', 'Grant', 'نص الوكالة', '{pr_name}, represented by {pr_rep}, hereby appoints {at_name} (ID {at_id}) as its attorney, to act in its name and on its behalf in the following matters:'),
      clauses('powers', 'Powers', 'الصلاحيات', [['', 'Represent the Principal before all government bodies, ministries and municipalities.'], ['', 'Submit, receive and follow up applications, licences and documents.'], ['', 'Sign contracts, quotations and correspondence up to SAR [limit].']], { numbered: true }),
      text('limits', 'Limitations', 'القيود', 'This Power of Attorney may not be delegated to others and may be revoked by the Principal at any time by written notice. It expires on the date stated above.'),
      sigs([{ en: 'Principal', ar: 'الموكل', name: '{pr_name}', by: '{pr_rep}', stamp: true }, { en: 'Attorney (acceptance)', ar: 'الوكيل', name: '{at_name}' }]),
    ] },

    // ---- Sales & invoicing ----------------------------------------------
    { id: 'quotation', n: 11, g: G.sales, en: 'Commercial Quotation', short: 'Quotation', ar: 'عرض سعر تجاري', p: 'QT', auth: true, blocks: [
      hdr(D('valid_until', 'Valid Until', 'صالح حتى', '+30'), T('our_vat', 'Our VAT No.', 'رقمنا الضريبي', '{company.vat}')),
      sec('Prepared For', 'مقدم إلى', [T('cust_name', 'Company', 'الشركة'), T('cust_contact', 'Attention', 'عناية'), T('cust_vat', 'Customer VAT', 'الرقم الضريبي'), W('cust_address', 'Address', 'العنوان'), W('subject', 'Subject', 'الموضوع')]),
      items(), totals({ fields: [discount, vatRate] }),
      terms([['Validity', 'Valid for 30 days from the date above. Prices are in Saudi riyals, exclusive of VAT unless stated.'], ['Payment', '50% advance, balance on delivery.'], ['Delivery', 'Within [x] days from PO.']]),
    ] },
    { id: 'proforma', n: 12, g: G.sales, en: 'Proforma Invoice', ar: 'فاتورة مبدئية', p: 'PI', auth: true, blocks: [
      hdr(D('valid_until', 'Valid Until', 'صالحة حتى', '+15'), T('ref', 'Quotation / PO Ref.', 'المرجع')),
      customer(), items(), totals({ fields: [discount, vatRate] }),
      sec('Bank Details', 'البيانات البنكية', [T('bank', 'Bank', 'البنك', '{company.bank}'), T('iban', 'IBAN', 'الآيبان', '{company.iban}'), W('acct_name', 'Account Name', 'اسم الحساب', '{company.nameEn}')]),
      terms([['Note', 'This is a proforma invoice and not a tax invoice. A tax invoice will be issued upon supply.']]),
    ] },
    { id: 'purchase-order', n: 13, g: G.sales, en: 'Purchase Order', ar: 'أمر شراء', p: 'PO', auth: true, blocks: [
      hdr(D('delivery_date', 'Required By', 'مطلوب بتاريخ', '+14'), T('quote_ref', 'Supplier Quote Ref.', 'مرجع عرض المورد')),
      sec('Supplier', 'المورد', [T('sup_name', 'Supplier', 'المورد'), T('sup_vat', 'VAT No.', 'الرقم الضريبي'), T('sup_contact', 'Contact', 'جهة الاتصال'), T('sup_phone', 'Phone', 'الهاتف'), W('sup_address', 'Address', 'العنوان')]),
      sec('Deliver To', 'التسليم إلى', [W('ship_to', 'Delivery Address', 'عنوان التسليم', '{company.addressEn}'), T('ship_contact', 'Receiver', 'المستلم')]),
      items(), totals({ fields: [discount, vatRate] }),
      terms([['Payment', '30 days from receipt of a valid tax invoice.'], ['Delivery', 'Goods must match the specifications above; non-conforming goods will be returned at the supplier\'s cost.'], ['Invoicing', 'Quote this PO number on all delivery notes and invoices.']]),
    ] },
    { id: 'sales-invoice', n: 14, g: G.sales, en: 'Sales Invoice', ar: 'فاتورة مبيعات', p: 'SI', auth: true, blocks: [
      hdr(D('due', 'Due Date', 'تاريخ الاستحقاق', '+30'), T('po', 'Customer PO', 'أمر الشراء')),
      customer(), items(), totals({ fields: [discount, vatRate] }),
      sec('Bank Details', 'البيانات البنكية', [T('bank', 'Bank', 'البنك', '{company.bank}'), T('iban', 'IBAN', 'الآيبان', '{company.iban}')]),
    ] },
    { id: 'tax-invoice', n: 15, g: G.sales, en: 'Tax Invoice', ar: 'فاتورة ضريبية', p: 'INV', qr: true, blocks: [
      meta([T('no', 'Invoice No.', 'رقم الفاتورة', '{auto}'), { k: 'issued', en: 'Issue Date & Time', ar: 'تاريخ ووقت الإصدار', t: 'datetime', def: 'now' }, D('supply_date', 'Date of Supply', 'تاريخ التوريد'), S('inv_type', 'Invoice Type', 'نوع الفاتورة', ['Standard (B2B)', 'Simplified (B2C)'])]),
      sec('Seller', 'البائع', [T('s_name', 'Seller', 'اسم البائع', '{company.nameEn}'), T('s_vat', 'VAT No.', 'الرقم الضريبي', '{company.vat}'), T('s_cr', 'C.R. No.', 'السجل التجاري', '{company.cr}'), W('s_address', 'Address', 'العنوان', '{company.addressEn}')]),
      sec('Buyer', 'المشتري', [T('cust_name', 'Buyer', 'اسم المشتري'), T('cust_vat', 'VAT No.', 'الرقم الضريبي'), T('cust_cr', 'C.R. No.', 'السجل التجاري'), W('cust_address', 'Address', 'العنوان')]),
      items({ cols: [C.no, C.desc, C.qty, C.price,
        { k: 'amount', en: 'Taxable Amount', ar: 'المبلغ الخاضع', t: 'money', w: 84, f: (r) => n(r.qty) * n(r.price) },
        { k: 'vat', en: 'VAT', ar: 'الضريبة', t: 'money', w: 70, f: (r, d) => n(r.qty) * n(r.price) * n(d.vat_rate) / 100 },
        { k: 'gross', en: 'Total incl. VAT', ar: 'الإجمالي شامل الضريبة', t: 'money', w: 88, f: (r, d) => n(r.qty) * n(r.price) * (1 + n(d.vat_rate) / 100) }] }),
      totals({ fields: [discount, vatRate], qr: true }),
      terms([], { optional: true }),
    ] },
    { id: 'commercial-invoice', n: 16, g: G.sales, en: 'Commercial Invoice', ar: 'فاتورة تجارية', p: 'CI', auth: true, blocks: [
      hdr(S('currency', 'Currency', 'العملة', ['SAR', 'USD', 'EUR', 'AED', 'GBP', 'CNY']), S('incoterms', 'Incoterms', 'شروط التسليم', ['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'], 'CIF')),
      sec('Exporter / Consignee', 'المصدر / المرسل إليه', [T('exporter', 'Exporter', 'المصدر', '{company.nameEn}'), T('consignee', 'Consignee', 'المرسل إليه'), W('consignee_addr', 'Consignee Address', 'عنوان المرسل إليه'), T('origin', 'Country of Origin', 'بلد المنشأ', 'Saudi Arabia'), T('destination', 'Country of Destination', 'بلد الوجهة'), T('port_load', 'Port of Loading', 'ميناء الشحن', 'Dammam'), T('port_disch', 'Port of Discharge', 'ميناء التفريغ'), T('vessel', 'Vessel / Flight / AWB', 'وسيلة الشحن'), T('weights', 'Net / Gross Weight', 'الوزن الصافي / القائم')]),
      items({ cols: [C.no, C.desc, { k: 'hs', en: 'HS Code', ar: 'رمز النظام المنسق', t: 'text', w: 74 }, C.unit, C.qty, C.price, C.amount] }),
      totals({ vat: false, fields: [discount, M('freight', 'Freight', 'الشحن', 0), M('insurance', 'Insurance', 'التأمين', 0)], extras: ['freight', 'insurance'] }),
      text('declaration', 'Declaration', 'إقرار', 'We hereby certify that the information on this invoice is true and correct and that the contents of this shipment are as stated above.'),
    ] },
    { id: 'receipt', n: 17, g: G.sales, en: 'Receipt Voucher', short: 'Receipt', ar: 'سند قبض', p: 'RV', auth: true, blocks: [
      hdr(S('method', 'Payment Method', 'طريقة الدفع', ['Cash', 'Bank Transfer', 'Cheque', 'Card', 'POS'])),
      amount({ k: 'amount', fromEn: 'Received from', fromAr: 'استلمنا من', fromKey: 'payer', forEn: 'Being', forAr: 'وذلك عن', forKey: 'purpose' }),
      sec('Payment Details', 'تفاصيل الدفع', [T('payer', 'Received From', 'استلمنا من السيد / السادة'), M('amount', 'Amount (SAR)', 'المبلغ'), W('purpose', 'Being (purpose)', 'وذلك عن'), T('cheque_no', 'Cheque / Transfer Ref.', 'رقم الشيك / الحوالة'), T('bank', 'Bank', 'البنك'), T('invoice_ref', 'Against Invoice', 'مقابل فاتورة')], { formOnly: true }),
      sigs([{ en: 'Received by', ar: 'المستلم', name: '' }, { en: 'Paid by', ar: 'الدافع', name: '{payer}' }]),
    ] },
    { id: 'payment-voucher', n: 18, g: G.sales, en: 'Payment Voucher', ar: 'سند صرف', p: 'PV', auth: true, blocks: [
      hdr(S('method', 'Payment Method', 'طريقة الدفع', ['Cash', 'Bank Transfer', 'Cheque', 'Card'])),
      amount({ k: 'amount', fromEn: 'Paid to', fromAr: 'اصرفوا للسيد / السادة', fromKey: 'payee', forEn: 'Being', forAr: 'وذلك عن', forKey: 'purpose' }),
      sec('Payment Details', 'تفاصيل الدفع', [T('payee', 'Paid To', 'المستفيد'), M('amount', 'Amount (SAR)', 'المبلغ'), W('purpose', 'Being (purpose)', 'وذلك عن'), T('cheque_no', 'Cheque / Transfer Ref.', 'رقم الشيك / الحوالة'), T('bank', 'Bank', 'البنك'), T('account', 'Expense Account', 'حساب المصروف')], { formOnly: true }),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Approved by', ar: 'اعتماد' }, { en: 'Received by', ar: 'المستلم', name: '{payee}' }]),
    ] },
    { id: 'credit-note', n: 19, g: G.sales, en: 'Tax Credit Note', short: 'Credit Note', ar: 'إشعار دائن', p: 'CN', qr: true, blocks: [
      meta([T('no', 'Credit Note No.', 'رقم الإشعار', '{auto}'), { k: 'issued', en: 'Issue Date & Time', ar: 'تاريخ ووقت الإصدار', t: 'datetime', def: 'now' }, T('inv_ref', 'Original Invoice No.', 'رقم الفاتورة الأصلية'), D('inv_date', 'Original Invoice Date', 'تاريخ الفاتورة الأصلية', '')]),
      sec('Seller', 'البائع', [T('s_name', 'Seller', 'اسم البائع', '{company.nameEn}'), T('s_vat', 'VAT No.', 'الرقم الضريبي', '{company.vat}')]),
      customer('Buyer', 'المشتري'),
      sec('', '', [W('reason', 'Reason for Credit', 'سبب الإشعار', 'Return of goods / price adjustment')], { plain: true }),
      items(), totals({ fields: [vatRate], discount: false, qr: true, labelTotal: ['Total Credit', 'إجمالي الإشعار'] }),
    ] },
    { id: 'debit-note', n: 20, g: G.sales, en: 'Tax Debit Note', short: 'Debit Note', ar: 'إشعار مدين', p: 'DN', qr: true, blocks: [
      meta([T('no', 'Debit Note No.', 'رقم الإشعار', '{auto}'), { k: 'issued', en: 'Issue Date & Time', ar: 'تاريخ ووقت الإصدار', t: 'datetime', def: 'now' }, T('inv_ref', 'Original Invoice No.', 'رقم الفاتورة الأصلية'), D('inv_date', 'Original Invoice Date', 'تاريخ الفاتورة الأصلية', '')]),
      sec('Seller', 'البائع', [T('s_name', 'Seller', 'اسم البائع', '{company.nameEn}'), T('s_vat', 'VAT No.', 'الرقم الضريبي', '{company.vat}')]),
      customer('Buyer', 'المشتري'),
      sec('', '', [W('reason', 'Reason for Debit', 'سبب الإشعار', 'Additional charges / price adjustment')], { plain: true }),
      items(), totals({ fields: [vatRate], discount: false, qr: true, labelTotal: ['Total Debit', 'إجمالي الإشعار'] }),
    ] },

    // ---- Delivery & logistics -------------------------------------------
    { id: 'delivery-note', n: 21, g: G.ops, en: 'Delivery Note', ar: 'مذكرة تسليم', p: 'DLN', blocks: [
      hdr(T('po', 'Customer PO', 'أمر الشراء'), T('vehicle', 'Vehicle / Driver', 'المركبة / السائق')),
      sec('Deliver To', 'التسليم إلى', [T('cust_name', 'Customer', 'العميل'), T('cust_contact', 'Contact', 'جهة الاتصال'), W('cust_address', 'Delivery Address / Site', 'عنوان / موقع التسليم')]),
      table('items', 'Items Delivered', 'المواد المسلمة', [C.no, C.desc, C.unit, { k: 'ordered', en: 'Ordered', ar: 'المطلوب', t: 'number', w: 60 }, { k: 'qty', en: 'Delivered', ar: 'المسلم', t: 'number', w: 64 }, { k: 'remarks', en: 'Remarks', ar: 'ملاحظات', t: 'text', w: 110 }], { rows: [{ desc: '', unit: 'Each' }], sums: ['qty'] }),
      text('ack', 'Acknowledgement', 'إقرار الاستلام', 'Received the above goods in good order and condition.'),
      sigs([{ en: 'Delivered by', ar: 'سلمها' }, { en: 'Received by (name, signature & stamp)', ar: 'استلمها' }]),
    ] },
    { id: 'packing-list', n: 22, g: G.ops, en: 'Packing List', ar: 'قائمة التعبئة', p: 'PL', blocks: [
      hdr(T('inv_ref', 'Invoice Ref.', 'مرجع الفاتورة'), T('shipment', 'Shipment / B/L / AWB', 'الشحنة / بوليصة الشحن')),
      sec('Shipper / Consignee', 'الشاحن / المرسل إليه', [T('shipper', 'Shipper', 'الشاحن', '{company.nameEn}'), T('consignee', 'Consignee', 'المرسل إليه'), W('consignee_addr', 'Consignee Address', 'العنوان'), T('marks', 'Marks & Numbers', 'العلامات والأرقام')]),
      table('packages', 'Packages', 'الطرود', [{ k: 'pkg', en: 'Pkg No.', ar: 'رقم الطرد', t: 'text', w: 52 }, C.desc, C.qty, { k: 'net', en: 'Net Wt (kg)', ar: 'الوزن الصافي', t: 'number', w: 66 }, { k: 'gross', en: 'Gross Wt (kg)', ar: 'الوزن القائم', t: 'number', w: 70 }, { k: 'dims', en: 'Dimensions (cm)', ar: 'الأبعاد', t: 'text', w: 90 }], { rows: [{ pkg: '1', qty: 1 }], sums: ['qty', 'net', 'gross'] }),
      sigs([{ en: 'Packed by', ar: 'التعبئة' }, { en: 'Checked by', ar: 'التدقيق' }]),
    ] },

    // ---- Contracts & agreements -----------------------------------------
    { id: 'spa', n: 23, g: G.ctr, en: 'Sales and Purchase Agreement', ar: 'اتفاقية بيع وشراء', p: 'SPA', blocks: [
      hdr(T('city', 'Place', 'المكان', 'Al Qatif')), ...parties2('Seller', 'البائع', 'Buyer', 'المشتري'),
      items({ en: 'Goods', ar: 'البضائع' }), totals({ fields: [vatRate], discount: false }),
      clauses('clauses', 'Terms', 'البنود', [
        ['Sale and Purchase', 'The Seller agrees to sell and the Buyer agrees to buy the goods described above, in the quantities and at the prices stated.'],
        ['Delivery', 'Delivery shall be made to [place] on or before [date]. Risk passes to the Buyer on delivery; title passes on full payment.'],
        ['Payment', 'The Buyer shall pay [x]% in advance and the balance within [x] days of delivery against the Seller\'s tax invoice.'],
        ['Inspection and Acceptance', 'The Buyer shall inspect the goods within seven (7) days of delivery and notify any defects in writing; otherwise the goods are deemed accepted.'],
        ['Warranty', 'The Seller warrants that the goods conform to the agreed specifications and are free from defects for [12] months from delivery.'],
        ['Force Majeure', 'Neither Party is liable for delay caused by events beyond its reasonable control, provided it notifies the other Party promptly.'],
        govLaw, entire,
      ], { numbered: true }), sig2,
    ] },
    { id: 'msa', n: 24, g: G.ctr, en: 'Master Service Agreement', ar: 'اتفاقية خدمات رئيسية', p: 'MSA', blocks: [
      hdr(D('start', 'Effective Date', 'تاريخ السريان'), T('term', 'Term', 'المدة', '2 years')), ...parties2('Service Provider', 'مقدم الخدمة', 'Client', 'العميل'),
      clauses('clauses', 'Terms', 'البنود', [
        ['Scope', 'This Agreement sets the general terms under which the Service Provider will perform services for the Client. Each engagement shall be described in a Statement of Work (SoW) that references this Agreement.'],
        ['Order of Precedence', 'In case of conflict, this Agreement prevails over any SoW unless the SoW expressly states otherwise.'],
        ['Fees and Payment', 'Fees are set out in each SoW. Invoices are payable within thirty (30) days. All fees are exclusive of VAT, which will be added at the applicable rate.'],
        ['Service Standards', 'Services shall be performed with reasonable skill and care, by qualified personnel, and in compliance with applicable laws and site safety rules.'],
        ['Change Requests', 'Changes to the scope, schedule or fees must be agreed in a written change order signed by both Parties.'],
        ['Intellectual Property', 'Deliverables become the property of the Client on full payment. Each Party retains its pre-existing intellectual property.'],
        ['Liability', 'Each Party\'s total liability under this Agreement is limited to the fees paid in the twelve (12) months before the claim, except for gross negligence, wilful misconduct or breach of confidentiality.'],
        confidential, termination, govLaw, notices, entire,
      ], { numbered: true }), sig2,
    ] },
    { id: 'sow', n: 25, g: G.ctr, en: 'Statement of Work', ar: 'بيان نطاق العمل', p: 'SOW', blocks: [
      hdr(T('msa_ref', 'Under MSA No.', 'بموجب الاتفاقية رقم'), D('start', 'Start Date', 'تاريخ البدء'), D('end', 'End Date', 'تاريخ الانتهاء', '+90')),
      sec('Project', 'المشروع', [T('client', 'Client', 'العميل'), T('project', 'Project Name', 'اسم المشروع'), T('pm', 'Project Manager', 'مدير المشروع'), T('location', 'Location / Site', 'الموقع')]),
      clauses('scope', 'Scope of Work', 'نطاق العمل', [['Objectives', 'Describe the purpose and expected outcome of the work.'], ['In Scope', 'List the work included.'], ['Out of Scope', 'List what is excluded.'], ['Assumptions & Client Responsibilities', 'Access, permits, information and approvals to be provided by the Client.']], { numbered: true }),
      table('deliverables', 'Deliverables & Milestones', 'المخرجات والمراحل', [C.no, { k: 'item', en: 'Deliverable / Milestone', ar: 'المخرج', t: 'text' }, { k: 'due', en: 'Due Date', ar: 'التاريخ', t: 'date', w: 80 }, { k: 'amount', en: 'Payment (SAR)', ar: 'الدفعة', t: 'money', w: 96 }], { rows: [{ item: 'Mobilization' }, { item: 'Completion & handover' }], sums: ['amount'] }),
      text('acceptance', 'Acceptance', 'القبول', 'Each deliverable is accepted when the Client signs the completion certificate, or ten (10) working days after delivery if no written rejection with reasons is received.'),
      sigs([{ en: 'Service Provider', ar: 'مقدم الخدمة', name: '{company.nameEn}', stamp: true }, { en: 'Client', ar: 'العميل', name: '{client}' }]),
    ] },
    { id: 'nda', n: 26, g: G.ctr, en: 'Non-Disclosure Agreement', ar: 'اتفاقية عدم إفصاح', p: 'NDA', blocks: [
      hdr(S('nda_type', 'Type', 'النوع', ['Mutual', 'One-way (Company discloses)', 'One-way (Company receives)']), T('nda_term', 'Duration', 'المدة', '3 years')), ...parties2(),
      clauses('clauses', 'Terms', 'البنود', [
        ['Purpose', 'The Parties wish to exchange information to evaluate [purpose] (the "Purpose").'],
        ['Confidential Information', 'Means all technical, commercial, financial and other information disclosed by one Party to the other, in any form, that is marked confidential or would reasonably be understood to be confidential.'],
        ['Obligations', 'The receiving Party shall use Confidential Information only for the Purpose, protect it with at least reasonable care, and disclose it only to employees and advisers who need to know it and are bound by similar obligations.'],
        ['Exclusions', 'Obligations do not apply to information that is public through no fault of the receiving Party, was already known to it, is independently developed, or must be disclosed by law (after prompt notice where permitted).'],
        ['Return of Information', 'On request, the receiving Party shall return or destroy all Confidential Information and confirm this in writing.'],
        ['Term', 'This Agreement remains in force for {nda_term} from the date above; obligations survive for the same period after termination.'],
        ['No License', 'No right or licence is granted except as expressly stated. All information is provided "as is".'],
        ['Remedies', 'Unauthorised disclosure may cause irreparable harm; the disclosing Party may seek injunctive relief in addition to other remedies.'],
        govLaw,
      ], { numbered: true }), sig2,
    ] },
    { id: 'mou', n: 27, g: G.ctr, en: 'Memorandum of Understanding', ar: 'مذكرة تفاهم', p: 'MOU', blocks: [
      hdr(T('mou_term', 'Duration', 'المدة', '1 year')), ...parties2(),
      clauses('clauses', 'Understanding', 'التفاهم', [
        ['Background', 'The Parties wish to cooperate in [field] and record their mutual understanding.'],
        ['Objectives', 'List the objectives of the cooperation.'],
        ['Responsibilities of the First Party', 'List the responsibilities.'],
        ['Responsibilities of the Second Party', 'List the responsibilities.'],
        ['Costs', 'Each Party bears its own costs unless otherwise agreed in writing.'],
        ['Non-binding Nature', 'This MoU expresses the Parties\' intentions and is not legally binding, except the clauses on confidentiality and governing law. Binding obligations will be set out in definitive agreements.'],
        ['Duration', 'This MoU is valid for {mou_term} from the date of signature and may be extended by written agreement.'],
        confidential, govLaw,
      ], { numbered: true }), sig2,
    ] },
    { id: 'vendor-agreement', n: 28, g: G.ctr, en: 'Vendor Agreement', ar: 'اتفاقية مورد', p: 'VA', blocks: [
      hdr(D('start', 'Effective Date', 'تاريخ السريان'), T('term', 'Term', 'المدة', '1 year')), ...parties2('Company', 'الشركة', 'Vendor', 'المورد'),
      clauses('clauses', 'Terms', 'البنود', [
        ['Supply', 'The Vendor shall supply the goods / services listed in Annex A, as ordered by the Company through purchase orders.'],
        ['Pricing', 'Prices are fixed for the term as per Annex A, exclusive of VAT. Price changes require written approval from the Company.'],
        ['Orders and Delivery', 'Each purchase order states quantities, delivery date and location. Late delivery entitles the Company to a penalty of [0.5]% per day, up to [10]% of the order value.'],
        ['Quality', 'Goods must meet the agreed specifications and Saudi standards (SASO). Non-conforming goods will be rejected at the Vendor\'s cost.'],
        ['Invoicing and Payment', 'The Vendor shall issue a ZATCA-compliant tax invoice per delivery. Payment within [30] days of a valid invoice.'],
        ['Compliance', 'The Vendor shall comply with all applicable laws, including labour, safety and anti-bribery laws.'],
        confidential, termination, govLaw, entire,
      ], { numbered: true }),
      items({ en: 'Annex A — Price Schedule', ar: 'الملحق أ — جدول الأسعار' }), sig2,
    ] },
    { id: 'lease', n: 29, g: G.ctr, en: 'Lease Agreement', ar: 'عقد إيجار', p: 'LSE', blocks: [
      hdr(D('start', 'Lease Start', 'بداية الإيجار'), D('end', 'Lease End', 'نهاية الإيجار', '+365')), ...parties2('Lessor', 'المؤجر', 'Lessee', 'المستأجر'),
      sec('Premises & Rent', 'العين المؤجرة والإيجار', [W('premises', 'Premises', 'العين المؤجرة', '[Type, area m², address, deed no.]'), T('use', 'Permitted Use', 'الاستخدام المسموح', 'Office / Warehouse'), M('rent', 'Annual Rent (SAR)', 'الإيجار السنوي'), S('pay_freq', 'Payment', 'الدفع', ['Annually in advance', 'Semi-annually in advance', 'Quarterly in advance', 'Monthly in advance']), M('deposit', 'Security Deposit (SAR)', 'التأمين')]),
      clauses('clauses', 'Terms', 'البنود', [
        ['Lease', 'The Lessor leases to the Lessee the premises described above for the period from {start} to {end}.'],
        ['Rent', 'The annual rent is SAR {rent}, payable {pay_freq}, exclusive of VAT where applicable. The lease shall be registered on the Ejar platform.'],
        ['Deposit', 'The Lessee pays a refundable security deposit of SAR {deposit}, returned at the end of the lease less any amounts due.'],
        ['Use and Maintenance', 'The premises shall be used only for {use}. The Lessee is responsible for routine maintenance; the Lessor for structural repairs.'],
        ['Utilities', 'Electricity, water and other utility charges are borne by the Lessee.'],
        ['Alterations', 'No alterations without the Lessor\'s prior written consent.'],
        ['Renewal and Termination', 'The lease may be renewed by written agreement. Either Party must give [60] days\' notice of non-renewal.'],
        govLaw,
      ], { numbered: true }), sig2,
    ] },
    { id: 'liability-release', n: 30, g: G.ctr, en: 'Liability Release Form', ar: 'نموذج إخلاء المسؤولية', p: 'LRF', blocks: [
      hdr(T('activity', 'Activity / Site Visit', 'النشاط / زيارة الموقع')),
      sec('Participant', 'المشارك', [T('p_name', 'Full Name', 'الاسم الكامل'), T('p_id', 'ID / Iqama No.', 'رقم الهوية / الإقامة'), T('p_company', 'Company', 'الشركة'), T('p_phone', 'Phone', 'الهاتف'), T('p_emergency', 'Emergency Contact', 'جهة الاتصال للطوارئ')]),
      clauses('clauses', 'Release', 'الإخلاء', [
        ['Acknowledgement of Risk', 'I understand that {activity} involves risks, including injury and damage to property, and I participate voluntarily.'],
        ['Safety Rules', 'I agree to follow all safety instructions, wear the required PPE and obey the instructions of {company.nameEn} staff at all times.'],
        ['Release', 'To the extent permitted by law, I release {company.nameEn}, its employees and agents from liability for any injury, loss or damage arising from my participation, except where caused by their gross negligence or wilful misconduct.'],
        ['Medical', 'I confirm I am fit to participate and authorise emergency medical treatment if needed.'],
      ], { numbered: true }),
      sigs([{ en: 'Participant', ar: 'المشارك', name: '{p_name}' }, { en: 'Witness / Company Representative', ar: 'الشاهد / ممثل الشركة' }]),
    ] },

    // ---- Financial statements & accounting -----------------------------
    { id: 'income-statement', n: 31, g: G.fin, en: 'Income Statement', ar: 'قائمة الدخل', sub: 'Profit & Loss', p: 'IS', fin: true, blocks: [
      meta([T('period', 'For the Period', 'عن الفترة', 'Year ended 31 December 2026'), S('basis', 'Basis', 'الأساس', ['Unaudited', 'Audited', 'Management Accounts']), T('currency', 'Currency', 'العملة', 'SAR')]),
      fs('revenue', 'Revenue', 'الإيرادات', [['Sales revenue'], ['Service revenue'], ['Other income']]),
      fs('cogs', 'Cost of Revenue', 'تكلفة الإيرادات', [['Materials'], ['Direct labour'], ['Subcontractors']]),
      fs('opex', 'Operating Expenses', 'المصروفات التشغيلية', [['Salaries & benefits'], ['Rent'], ['Utilities'], ['Depreciation'], ['General & administrative']]),
      fs('other', 'Finance Costs, Zakat & Tax', 'التكاليف التمويلية والزكاة', [['Finance costs'], ['Zakat'], ['Income tax']]),
      calc('Summary', 'الملخص', [
        { en: 'Gross Profit', ar: 'إجمالي الربح', v: (s) => s.revenue - s.cogs },
        { en: 'Operating Profit', ar: 'الربح التشغيلي', v: (s) => s.revenue - s.cogs - s.opex },
        { en: 'Net Profit / (Loss)', ar: 'صافي الربح / (الخسارة)', v: (s) => s.revenue - s.cogs - s.opex - s.other, strong: true },
      ]),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Approved by', ar: 'اعتماد', name: '{company.signatory}' }]),
    ] },
    { id: 'balance-sheet', n: 32, g: G.fin, en: 'Balance Sheet', ar: 'قائمة المركز المالي', p: 'BS', fin: true, blocks: [
      meta([T('period', 'As at', 'كما في', '31 December 2026'), S('basis', 'Basis', 'الأساس', ['Unaudited', 'Audited', 'Management Accounts']), T('currency', 'Currency', 'العملة', 'SAR')]),
      fs('ca', 'Current Assets', 'الأصول المتداولة', [['Cash and bank'], ['Accounts receivable'], ['Inventory'], ['Prepayments']]),
      fs('nca', 'Non-current Assets', 'الأصول غير المتداولة', [['Property, plant & equipment (net)'], ['Intangible assets']]),
      fs('cl', 'Current Liabilities', 'الالتزامات المتداولة', [['Accounts payable'], ['Accrued expenses'], ['VAT payable'], ['Zakat payable']]),
      fs('ncl', 'Non-current Liabilities', 'الالتزامات غير المتداولة', [['End-of-service benefits'], ['Long-term loans']]),
      fs('eq', 'Equity', 'حقوق الملكية', [['Share capital'], ['Statutory reserve'], ['Retained earnings']]),
      calc('Summary', 'الملخص', [
        { en: 'Total Assets', ar: 'إجمالي الأصول', v: (s) => s.ca + s.nca, strong: true },
        { en: 'Total Liabilities', ar: 'إجمالي الالتزامات', v: (s) => s.cl + s.ncl },
        { en: 'Total Liabilities & Equity', ar: 'إجمالي الالتزامات وحقوق الملكية', v: (s) => s.cl + s.ncl + s.eq, strong: true },
        { en: 'Difference (should be zero)', ar: 'الفرق', v: (s) => s.ca + s.nca - s.cl - s.ncl - s.eq, check: true },
      ]),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Approved by', ar: 'اعتماد', name: '{company.signatory}' }]),
    ] },
    { id: 'cash-flow', n: 33, g: G.fin, en: 'Cash Flow Statement', ar: 'قائمة التدفقات النقدية', p: 'CF', fin: true, blocks: [
      meta([T('period', 'For the Period', 'عن الفترة', 'Year ended 31 December 2026'), M('opening', 'Opening Cash', 'النقد أول الفترة', 0), T('currency', 'Currency', 'العملة', 'SAR')]),
      fs('op', 'Operating Activities', 'الأنشطة التشغيلية', [['Net profit'], ['Depreciation'], ['Change in receivables'], ['Change in payables'], ['Zakat paid']]),
      fs('inv', 'Investing Activities', 'الأنشطة الاستثمارية', [['Purchase of equipment'], ['Proceeds from sale of assets']]),
      fs('fin', 'Financing Activities', 'الأنشطة التمويلية', [['Loans received / (repaid)'], ['Dividends paid'], ['Capital contributed']]),
      calc('Summary', 'الملخص', [
        { en: 'Net Cash from Operating Activities', ar: 'صافي النقد من الأنشطة التشغيلية', v: (s) => s.op },
        { en: 'Net Cash from Investing Activities', ar: 'صافي النقد من الأنشطة الاستثمارية', v: (s) => s.inv },
        { en: 'Net Cash from Financing Activities', ar: 'صافي النقد من الأنشطة التمويلية', v: (s) => s.fin },
        { en: 'Net Change in Cash', ar: 'صافي التغير في النقد', v: (s) => s.op + s.inv + s.fin },
        { en: 'Opening Cash', ar: 'النقد أول الفترة', v: (s, d) => n(d.opening) },
        { en: 'Closing Cash', ar: 'النقد آخر الفترة', v: (s, d) => n(d.opening) + s.op + s.inv + s.fin, strong: true },
      ]),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Approved by', ar: 'اعتماد', name: '{company.signatory}' }]),
    ] },
    { id: 'trial-balance', n: 34, g: G.fin, en: 'Trial Balance', ar: 'ميزان المراجعة', p: 'TB', fin: true, blocks: [
      meta([T('period', 'As at', 'كما في', '31 December 2026'), T('currency', 'Currency', 'العملة', 'SAR')]),
      table('accounts', 'Accounts', 'الحسابات', [{ k: 'code', en: 'Code', ar: 'الرمز', t: 'text', w: 60 }, { k: 'account', en: 'Account', ar: 'الحساب', t: 'text' }, { k: 'debit', en: 'Debit', ar: 'مدين', t: 'money', w: 100 }, { k: 'credit', en: 'Credit', ar: 'دائن', t: 'money', w: 100 }],
        { rows: [{ code: '1010', account: 'Cash' }, { code: '1100', account: 'Accounts Receivable' }, { code: '2010', account: 'Accounts Payable' }, { code: '3010', account: 'Share Capital' }, { code: '4010', account: 'Revenue' }, { code: '5010', account: 'Cost of Revenue' }], sums: ['debit', 'credit'] }),
      calc('Check', 'التحقق', [{ en: 'Difference (Debit − Credit)', ar: 'الفرق', v: (s) => s['accounts.debit'] - s['accounts.credit'], check: true }]),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Reviewed by', ar: 'مراجعة' }]),
    ] },
    { id: 'general-ledger', n: 35, g: G.fin, en: 'General Ledger', ar: 'دفتر الأستاذ العام', p: 'GL', fin: true, blocks: [
      meta([T('account', 'Account', 'الحساب', '1010 — Cash'), T('period', 'Period', 'الفترة', 'January 2026'), M('opening', 'Opening Balance', 'الرصيد الافتتاحي', 0), T('currency', 'Currency', 'العملة', 'SAR')]),
      table('entries', 'Entries', 'القيود', [{ k: 'date', en: 'Date', ar: 'التاريخ', t: 'date', w: 72 }, { k: 'ref', en: 'Ref.', ar: 'المرجع', t: 'text', w: 62 }, { k: 'desc', en: 'Description', ar: 'البيان', t: 'text' }, { k: 'debit', en: 'Debit', ar: 'مدين', t: 'money', w: 84 }, { k: 'credit', en: 'Credit', ar: 'دائن', t: 'money', w: 84 }, { k: 'balance', en: 'Balance', ar: 'الرصيد', t: 'money', w: 92, run: (r) => n(r.debit) - n(r.credit), start: (d) => n(d.opening) }],
        { rows: [{ desc: '' }], sums: ['debit', 'credit'] }),
      calc('Summary', 'الملخص', [{ en: 'Closing Balance', ar: 'الرصيد الختامي', v: (s, d) => n(d.opening) + s['entries.debit'] - s['entries.credit'], strong: true }]),
    ] },
    { id: 'bank-reconciliation', n: 36, g: G.fin, en: 'Bank Reconciliation Statement', ar: 'مذكرة تسوية البنك', p: 'BRS', fin: true, blocks: [
      meta([T('bank', 'Bank / Account', 'البنك / الحساب', '{company.bank}'), D('as_at', 'As at', 'كما في'), M('bank_bal', 'Balance per Bank Statement', 'الرصيد حسب كشف البنك', 0), M('book_bal', 'Balance per Books', 'الرصيد حسب الدفاتر', 0)]),
      fs('dit', 'Add: Deposits in Transit', 'يضاف: إيداعات في الطريق', [['']]),
      fs('oc', 'Less: Outstanding Cheques', 'يطرح: شيكات معلقة', [['']]),
      fs('bcharges', 'Less: Bank Charges not in Books', 'يطرح: رسوم بنكية غير مسجلة', [['']]),
      fs('badd', 'Add: Bank Credits not in Books', 'يضاف: إيداعات بنكية غير مسجلة', [['']]),
      calc('Reconciliation', 'التسوية', [
        { en: 'Adjusted Bank Balance', ar: 'الرصيد المعدل حسب البنك', v: (s, d) => n(d.bank_bal) + s.dit - s.oc, strong: true },
        { en: 'Adjusted Book Balance', ar: 'الرصيد المعدل حسب الدفاتر', v: (s, d) => n(d.book_bal) - s.bcharges + s.badd, strong: true },
        { en: 'Difference (should be zero)', ar: 'الفرق', v: (s, d) => (n(d.bank_bal) + s.dit - s.oc) - (n(d.book_bal) - s.bcharges + s.badd), check: true },
      ]),
      sigs([{ en: 'Prepared by', ar: 'إعداد' }, { en: 'Reviewed by', ar: 'مراجعة' }]),
    ] },
    { id: 'expense-report', n: 37, g: G.fin, en: 'Expense Report', ar: 'تقرير المصروفات', p: 'EXP', blocks: [
      hdr(T('period', 'Period', 'الفترة'), T('project', 'Project / Cost Centre', 'المشروع / مركز التكلفة')),
      employee(),
      table('expenses', 'Expenses', 'المصروفات', [{ k: 'date', en: 'Date', ar: 'التاريخ', t: 'date', w: 72 }, { k: 'cat', en: 'Category', ar: 'الفئة', t: 'text', w: 90 }, C.desc, { k: 'receipt', en: 'Receipt No.', ar: 'رقم الإيصال', t: 'text', w: 70 }, { k: 'vat', en: 'VAT', ar: 'الضريبة', t: 'money', w: 70 }, { k: 'amount', en: 'Total', ar: 'الإجمالي', t: 'money', w: 86 }], { rows: [{ cat: 'Transport' }], sums: ['vat', 'amount'] }),
      sec('', '', [M('advance', 'Less: Advance Received', 'يطرح: السلفة المستلمة', 0)], { formOnly: true }),
      calc('Settlement', 'التسوية', [{ en: 'Total Expenses', ar: 'إجمالي المصروفات', v: (s) => s['expenses.amount'] }, { en: 'Less: Advance Received', ar: 'يطرح: السلفة', v: (s, d) => n(d.advance) }, { en: 'Amount Due to / (from) Employee', ar: 'المستحق للموظف / (عليه)', v: (s, d) => s['expenses.amount'] - n(d.advance), strong: true }]),
      sigs([{ en: 'Employee', ar: 'الموظف', name: '{emp_name}' }, { en: 'Approved by', ar: 'اعتماد' }, { en: 'Finance', ar: 'المالية' }]),
    ] },
    { id: 'budget-plan', n: 38, g: G.fin, en: 'Budget Plan', ar: 'خطة الميزانية', p: 'BUD', fin: true, blocks: [
      meta([T('period', 'Budget Period', 'فترة الميزانية', 'FY 2027'), T('dept', 'Department / Project', 'القسم / المشروع', 'Company-wide'), T('currency', 'Currency', 'العملة', 'SAR'), T('prepared_by', 'Prepared by', 'إعداد')]),
      table('lines', 'Budget', 'الميزانية', [{ k: 'cat', en: 'Category', ar: 'البند', t: 'text' }, { k: 'q1', en: 'Q1', ar: 'ر1', t: 'money', w: 70 }, { k: 'q2', en: 'Q2', ar: 'ر2', t: 'money', w: 70 }, { k: 'q3', en: 'Q3', ar: 'ر3', t: 'money', w: 70 }, { k: 'q4', en: 'Q4', ar: 'ر4', t: 'money', w: 70 }, { k: 'total', en: 'Annual', ar: 'السنوي', t: 'money', w: 84, f: (r) => n(r.q1) + n(r.q2) + n(r.q3) + n(r.q4) }],
        { rows: [{ cat: 'Revenue' }, { cat: 'Salaries' }, { cat: 'Materials' }, { cat: 'Rent & utilities' }, { cat: 'Marketing' }, { cat: 'Capital expenditure' }], sums: ['q1', 'q2', 'q3', 'q4', 'total'] }),
      text('notes', 'Assumptions', 'الافتراضات', 'List the key assumptions behind this budget.'),
      sigs([{ en: 'Prepared by', ar: 'إعداد', name: '{prepared_by}' }, { en: 'Approved by', ar: 'اعتماد', name: '{company.signatory}' }]),
    ] },
    { id: 'annual-report', n: 39, g: G.fin, en: 'Annual Report', ar: 'التقرير السنوي', p: 'AR', blocks: [
      meta([T('year', 'Financial Year', 'السنة المالية', '2026'), D('date', 'Date', 'التاريخ'), T('cr', 'C.R. No.', 'السجل التجاري', '{company.cr}')]),
      clauses('sections', 'Report', 'التقرير', [
        ['Message from the General Manager', 'Summary of the year, key achievements and outlook.'],
        ['Company Overview', '{company.nameEn} — activities, locations and people.'],
        ['Operational Highlights', 'Key projects completed, clients served and operational milestones.'],
        ['Financial Performance', 'Commentary on revenue, profitability and cash position.'],
        ['Health, Safety & Environment', 'Safety statistics, initiatives and environmental performance.'],
        ['People & Saudization', 'Headcount, training and Nitaqat status.'],
        ['Outlook', 'Priorities and targets for the coming year.'],
      ], { numbered: true }),
      table('kpis', 'Key Figures (SAR)', 'أهم الأرقام', [{ k: 'metric', en: 'Metric', ar: 'المؤشر', t: 'text' }, { k: 'prev', en: 'Previous Year', ar: 'السنة السابقة', t: 'money', w: 100 }, { k: 'curr', en: 'Current Year', ar: 'السنة الحالية', t: 'money', w: 100 }, { k: 'chg', en: 'Change %', ar: 'التغير', t: 'pct', w: 70, f: (r) => (n(r.prev) ? (n(r.curr) - n(r.prev)) / n(r.prev) * 100 : 0) }],
        { rows: [{ metric: 'Revenue' }, { metric: 'Net profit' }, { metric: 'Total assets' }, { metric: 'Employees' }] }),
    ] },

    // ---- HR -------------------------------------------------------------
    { id: 'offer-letter', n: 40, g: G.hr, en: 'Offer Letter', ar: 'خطاب عرض وظيفي', p: 'OL', auth: true, blocks: [
      hdr(D('accept_by', 'Accept By', 'القبول قبل', '+7')),
      sec('Candidate', 'المرشح', [T('c_name', 'Candidate', 'اسم المرشح'), T('c_nat', 'Nationality', 'الجنسية'), T('position', 'Position', 'الوظيفة'), T('dept', 'Department', 'القسم'), T('location', 'Work Location', 'مقر العمل', 'Al Qatif'), D('start', 'Start Date', 'تاريخ المباشرة', '+30')]),
      table('package', 'Monthly Package', 'الراتب الشهري', [{ k: 'label', en: 'Component', ar: 'البند', t: 'text' }, { k: 'amount', en: 'SAR / month', ar: 'ريال / شهر', t: 'money', w: 120 }], { lines: true, rows: [{ label: 'Basic salary' }, { label: 'Housing allowance (25%)' }, { label: 'Transport allowance (10%)' }], sums: ['amount'] }),
      text('body', 'Offer', 'العرض', 'Dear {c_name},\n\nWe are pleased to offer you the position of {position} at {company.nameEn}, starting on {start}. Other terms: probation period of 90 days; annual leave of 21 days (30 days after five years of service); medical insurance as per CCHI; GOSI registration; end-of-service award as per the Saudi Labor Law.\n\nThis offer is subject to satisfactory documents, medical fitness and, where applicable, issuance of the work visa and Iqama. Please sign below to accept before {accept_by}.'),
      sigs([{ en: 'Accepted by Candidate', ar: 'قبول المرشح', name: '{c_name}' }]),
    ] },
    { id: 'employment-contract', n: 41, g: G.hr, en: 'Employment Contract', ar: 'عقد عمل', p: 'EC', blocks: [
      hdr(S('ctype', 'Contract Type', 'نوع العقد', ['Fixed term', 'Indefinite']), T('duration', 'Duration', 'المدة', '2 years')),
      sec('Employer', 'صاحب العمل', [T('a_name', 'Employer', 'صاحب العمل', '{company.nameEn}'), T('a_cr', 'C.R. No.', 'السجل التجاري', '{company.cr}'), T('a_rep', 'Represented by', 'يمثلها', '{company.signatory}'), T('a_title', 'Title', 'الصفة', '{company.signatoryTitle}')]),
      employee([D('start', 'Start Date', 'تاريخ المباشرة'), T('location', 'Work Location', 'مقر العمل', 'Al Qatif')]),
      table('salary', 'Monthly Salary', 'الأجر الشهري', [{ k: 'label', en: 'Component', ar: 'البند', t: 'text' }, { k: 'amount', en: 'SAR / month', ar: 'ريال / شهر', t: 'money', w: 120 }], { lines: true, rows: [{ label: 'Basic salary' }, { label: 'Housing allowance' }, { label: 'Transport allowance' }], sums: ['amount'] }),
      clauses('clauses', 'Terms', 'البنود', [
        ['Appointment', 'The Employer employs the Employee as {emp_title}, and the Employee agrees to perform the duties of the position and any related duties assigned.'],
        ['Duration', 'This is a {ctype} contract of {duration} starting on {start}, renewable by agreement.'],
        ['Probation', 'The Employee is on probation for ninety (90) days, which may be extended by written agreement to a maximum of 180 days. Either party may terminate during probation without compensation.'],
        ['Working Hours', 'Eight (8) hours a day, forty-eight (48) hours a week; six (6) hours a day during Ramadan for Muslim employees. Overtime is paid as per Article 107 of the Labor Law.'],
        ['Leave', 'Annual leave of twenty-one (21) days, increasing to thirty (30) days after five years of continuous service, plus official public holidays and other statutory leave.'],
        ['Benefits', 'Medical insurance as per the Cooperative Health Insurance Law, GOSI registration, and [annual air ticket / other benefits].'],
        ['End of Service', 'The Employee is entitled to an end-of-service award as per Articles 84–85 of the Labor Law.'],
        ['Confidentiality', 'The Employee shall not disclose the Employer\'s confidential information during or after employment.'],
        ['Termination', 'Either party may terminate in accordance with the Saudi Labor Law, including the notice periods required by Article 75.'],
        ['Governing Law', 'This contract is governed by the Saudi Labor Law and its regulations, and shall be documented on the Qiwa platform.'],
      ], { numbered: true }),
      sigs([{ en: 'Employer', ar: 'صاحب العمل', name: '{a_name}', by: '{a_rep}', stamp: true }, { en: 'Employee', ar: 'الموظف', name: '{emp_name}' }]),
    ] },
    { id: 'employee-handbook', n: 42, g: G.hr, en: 'Employee Handbook', ar: 'دليل الموظف', p: 'EH', blocks: [
      meta([T('no', 'Version', 'الإصدار', '1.0'), D('date', 'Effective Date', 'تاريخ السريان'), T('owner', 'Owner', 'المسؤول', 'HR Department')]),
      clauses('sections', 'Handbook', 'الدليل', [
        ['Welcome', 'Welcome to {company.nameEn}. This handbook explains our policies and what we expect from each other.'],
        ['Code of Conduct', 'Integrity, respect, compliance with laws, and zero tolerance for harassment, bribery and discrimination.'],
        ['Working Hours & Attendance', 'Working days, hours, breaks, attendance recording and lateness.'],
        ['Leave', 'Annual, sick, maternity, paternity, marriage, bereavement, Hajj and exam leave as per the Labor Law.'],
        ['Compensation & Benefits', 'Payroll date, allowances, medical insurance, GOSI and end-of-service award.'],
        ['Health & Safety', 'PPE, incident reporting, site rules and emergency procedures.'],
        ['IT & Confidentiality', 'Use of company devices, e-mail and data protection (PDPL).'],
        ['Disciplinary Procedure', 'As per the company\'s approved Work Regulations and the Labor Law.'],
        ['Grievances', 'How to raise a concern and how it will be handled.'],
      ], { numbered: true }),
      sigs([{ en: 'Employee acknowledgement (name & signature)', ar: 'إقرار الموظف' }]),
    ] },
    { id: 'sop', n: 43, g: G.hr, en: 'Standard Operating Procedure', ar: 'إجراءات التشغيل القياسية', p: 'SOP', blocks: [
      meta([T('no', 'SOP No.', 'رقم الإجراء', '{auto}'), T('rev', 'Revision', 'المراجعة', '00'), D('date', 'Effective Date', 'تاريخ السريان'), T('owner', 'Process Owner', 'مالك الإجراء')]),
      sec('Procedure', 'الإجراء', [W('title', 'Title', 'العنوان'), W('purpose', 'Purpose', 'الغرض'), W('scope', 'Scope', 'النطاق')]),
      table('roles', 'Responsibilities', 'المسؤوليات', [{ k: 'role', en: 'Role', ar: 'الدور', t: 'text', w: 140 }, { k: 'resp', en: 'Responsibility', ar: 'المسؤولية', t: 'text' }], { rows: [{ role: '' }] }),
      clauses('steps', 'Procedure Steps', 'خطوات الإجراء', [['', 'Step one.'], ['', 'Step two.']], { numbered: true }),
      text('records', 'Records & References', 'السجلات والمراجع', 'Forms, records and related documents.'),
      table('approval', 'Approval', 'الاعتماد', [{ k: 'step', en: '', ar: '', t: 'text', w: 90 }, { k: 'name', en: 'Name', ar: 'الاسم', t: 'text' }, { k: 'sig', en: 'Signature', ar: 'التوقيع', t: 'blank', w: 120 }, { k: 'date', en: 'Date', ar: 'التاريخ', t: 'date', w: 80 }], { rows: [{ step: 'Prepared by' }, { step: 'Reviewed by' }, { step: 'Approved by' }] }),
    ] },
    { id: 'payroll-register', n: 44, g: G.hr, en: 'Payroll Register', ar: 'سجل الرواتب', p: 'PR', fin: true, landscape: false, blocks: [
      meta([T('period', 'Pay Period', 'فترة الرواتب', 'December 2026'), D('pay_date', 'Pay Date', 'تاريخ الصرف'), T('currency', 'Currency', 'العملة', 'SAR')]),
      table('employees', 'Employees', 'الموظفون', [C.no, { k: 'name', en: 'Employee', ar: 'الموظف', t: 'text' }, { k: 'id', en: 'Emp. No.', ar: 'الرقم', t: 'text', w: 46 }, { k: 'basic', en: 'Basic', ar: 'الأساسي', t: 'money', w: 66 }, { k: 'housing', en: 'Housing', ar: 'السكن', t: 'money', w: 62 }, { k: 'transport', en: 'Transport', ar: 'النقل', t: 'money', w: 62 }, { k: 'other', en: 'Other', ar: 'أخرى', t: 'money', w: 56 }, { k: 'gross', en: 'Gross', ar: 'الإجمالي', t: 'money', w: 70, f: (r) => n(r.basic) + n(r.housing) + n(r.transport) + n(r.other) }, { k: 'ded', en: 'Deductions', ar: 'الاستقطاعات', t: 'money', w: 68 }, { k: 'net', en: 'Net Pay', ar: 'الصافي', t: 'money', w: 72, f: (r) => n(r.basic) + n(r.housing) + n(r.transport) + n(r.other) - n(r.ded) }],
        { rows: [{ name: '' }, { name: '' }], sums: ['basic', 'housing', 'transport', 'other', 'gross', 'ded', 'net'], small: true }),
      sigs([{ en: 'Prepared by (HR)', ar: 'إعداد' }, { en: 'Checked by (Finance)', ar: 'تدقيق' }, { en: 'Approved by', ar: 'اعتماد', name: '{company.signatory}' }]),
    ] },
    { id: 'payslip', n: 45, g: G.hr, en: 'Payslip', ar: 'قسيمة الراتب', p: 'PS', blocks: [
      meta([T('no', 'Payslip No.', 'رقم القسيمة', '{auto}'), T('period', 'Pay Period', 'فترة الراتب', 'December 2026'), D('pay_date', 'Pay Date', 'تاريخ الصرف'), T('days', 'Days Worked', 'أيام العمل', '30')]),
      sec('Employee', 'الموظف', [T('emp_name', 'Employee Name', 'اسم الموظف'), T('emp_id', 'Employee No.', 'الرقم الوظيفي'), T('emp_iqama', 'ID / Iqama No.', 'رقم الهوية / الإقامة'), T('emp_title', 'Job Title', 'المسمى الوظيفي'), T('emp_dept', 'Department', 'القسم'), T('iban', 'IBAN', 'الآيبان')]),
      fs('earn', 'Earnings', 'المستحقات', [['Basic salary'], ['Housing allowance'], ['Transport allowance']]),
      fs('ded', 'Deductions', 'الاستقطاعات', [['GOSI (employee share)'], ['Absence'], ['Loan / advance']]),
      calc('', '', [{ en: 'Net Pay', ar: 'صافي الراتب', v: (s) => s.earn - s.ded, strong: true, words: true }]),
      sigs([{ en: 'HR / Payroll', ar: 'الموارد البشرية' }, { en: 'Employee', ar: 'الموظف', name: '{emp_name}' }]),
    ] },
    { id: 'experience-certificate', n: 46, g: G.hr, en: 'Experience Certificate', ar: 'شهادة خبرة', p: 'XC', auth: true, blocks: [
      hdr(),
      sec('Employee', 'الموظف', [T('emp_name', 'Employee Name', 'اسم الموظف'), T('emp_nat', 'Nationality', 'الجنسية'), T('emp_iqama', 'ID / Iqama No.', 'رقم الهوية / الإقامة'), T('emp_title', 'Job Title', 'المسمى الوظيفي'), D('from', 'From', 'من', ''), D('to', 'To', 'إلى', '')], { formOnly: true }),
      text('body', 'To Whom It May Concern', 'إلى من يهمه الأمر', 'This is to certify that {emp_name}, {emp_nat} national, holder of ID / Iqama No. {emp_iqama}, was employed by {company.nameEn} as {emp_title} from {from} to {to}.\n\nDuring this period, he / she performed his / her duties with diligence and professionalism, and showed good conduct.\n\nThis certificate is issued at the employee\'s request without any liability on the company.'),
    ] },
    { id: 'clearance-letter', n: 47, g: G.hr, en: 'Clearance Letter', ar: 'خطاب إخلاء طرف', p: 'CL', auth: true, blocks: [
      hdr(D('last_day', 'Last Working Day', 'آخر يوم عمل', '')),
      employee(),
      table('checklist', 'Departmental Clearance', 'إخلاء الأقسام', [{ k: 'dept', en: 'Department', ar: 'القسم', t: 'text', w: 120 }, { k: 'item', en: 'Items / Dues', ar: 'العهد / المستحقات', t: 'text' }, { k: 'status', en: 'Status', ar: 'الحالة', t: 'text', w: 70, def: 'Cleared' }, { k: 'sig', en: 'Signature', ar: 'التوقيع', t: 'blank', w: 100 }],
        { rows: [{ dept: 'Direct Manager', item: 'Handover of work', status: 'Cleared' }, { dept: 'IT', item: 'Laptop, accounts, access cards', status: 'Cleared' }, { dept: 'Finance', item: 'Advances, loans, petty cash', status: 'Cleared' }, { dept: 'Admin / HR', item: 'Iqama, ID card, keys, housing', status: 'Cleared' }] }),
      text('body', 'Confirmation', 'التأكيد', 'This is to confirm that {emp_name} has completed all clearance formalities and has no outstanding obligations towards {company.nameEn}, except the final settlement of end-of-service dues to be paid as per the Labor Law.'),
    ] },
    { id: 'termination-letter', n: 48, g: G.hr, en: 'Termination Letter', ar: 'خطاب إنهاء خدمة', p: 'TL', auth: true, blocks: [
      hdr(D('effective', 'Effective Date', 'تاريخ السريان', '+30'), S('basis', 'Basis', 'السند', ['Article 75 (notice)', 'Article 80 (without notice or award)', 'End of fixed-term contract', 'Probation period', 'Mutual agreement'])),
      employee(),
      text('body', 'Notice of Termination', 'إشعار إنهاء الخدمة', 'Dear {emp_name},\n\nThis letter is to notify you that your employment with {company.nameEn} as {emp_title} will end on {effective} ({basis}).\n\nReason: [state the reason].\n\nYou are requested to hand over all company property and complete the clearance procedure before your last working day. Your final settlement, including any end-of-service award and accrued leave, will be paid in accordance with the Saudi Labor Law.\n\nWe thank you for your service and wish you success in the future.'),
      sigs([{ en: 'Received by Employee (name, signature, date)', ar: 'استلام الموظف', name: '{emp_name}' }]),
    ] },
  ];

  // Default page size per document (A4 portrait unless listed). Each document
  // can still be switched to another size from its form.
  const SIZE = {
    receipt: 'A5', 'payment-voucher': 'A5', payslip: 'A5', 'delivery-note': 'A5',
    'company-profile': 'A4L', 'payroll-register': 'A4L', 'general-ledger': 'A4L', 'budget-plan': 'A4L', 'packing-list': 'A4L',
  };
  D48.forEach((d) => { d.size = SIZE[d.id] || 'A4'; });

  window.AALKC = window.AALKC || {};
  window.AALKC.DOCS = D48;
  window.AALKC.GROUPS = Object.values(G);
  window.AALKC.num = n;
})();
