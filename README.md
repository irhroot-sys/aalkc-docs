# AALKC Docs

A small offline web app for creating Amanat Al-Kalima Company's business documents on the AALKC letterhead: fill a form, watch the A4 preview update, then print or save as PDF.

There is nothing to install and no server. Open `index.html` in Safari or Chrome (double-click it). Everything you type stays in that browser on that Mac.

## Document types (48)

| Group | Documents |
|---|---|
| Corporate & Legal | Business Plan, Company Profile, Letterhead (letter), Memorandum of Association, Articles of Association, Operating Agreement, Company Bylaws, Board Resolution, Meeting Minutes, Power of Attorney |
| Sales & Invoicing | Quotation, Proforma Invoice, Purchase Order, Sales Invoice, Tax Invoice, Commercial Invoice, Receipt Voucher, Payment Voucher, Tax Credit Note, Tax Debit Note |
| Delivery & Logistics | Delivery Note, Packing List |
| Contracts & Agreements | Sales and Purchase Agreement, Master Service Agreement, Statement of Work, Non-Disclosure Agreement, Memorandum of Understanding, Vendor Agreement, Lease Agreement, Liability Release Form |
| Financial Statements & Accounting | Income Statement (P&L), Balance Sheet, Cash Flow Statement, Trial Balance, General Ledger, Bank Reconciliation Statement, Expense Report, Budget Plan, Annual Report |
| Human Resources | Offer Letter, Employment Contract, Employee Handbook, Standard Operating Procedure, Payroll Register, Payslip, Experience Certificate, Clearance Letter, Termination Letter |

## How it works

- **Company profile** holds the details every new document starts from: names (English/Arabic), C.R., VAT number, address, bank, IBAN, signatory, and the signature and stamp images. Fill in the VAT number first; it is empty by default.
- **Each document** gets a running number per type and year (`QT-2026-0001`, `INV-2026-0001`, …). It saves automatically as soon as you edit it. Find it again under **Saved documents**, where you can also duplicate or delete it.
- **Calculations**: line amounts, subtotals, discount, VAT (15% by default, editable), totals, amount in words, financial statement totals and balance checks, running ledger balance, payroll totals.
- **Contracts and letters**: clauses are editable, can be added, removed and reordered. Text in `{braces}` such as `{b_name}` is replaced with the matching form field.
- **Tax invoices, credit and debit notes** carry a ZATCA Phase 1 QR code (seller name, VAT number, timestamp, total incl. VAT, VAT). Invoices that must sit in the hash chain should still be issued from the Aalkc Mac app.
- **Letterhead and signature**: each document can be printed on the AALKC letterhead artwork or without it (for pre-printed paper), with or without the company signature and stamp band.
- **Bilingual**: document titles, section headings, field labels and table headers are English and Arabic. Clause text is English.

## Page sizes

Each document type has its own default size: A5 portrait for receipt and payment vouchers, payslips and delivery notes; A4 landscape for the company profile, payroll register, general ledger, budget plan and packing list; A4 portrait for everything else. Any document can be switched to A4, A5 or US Letter, portrait or landscape, under **Document › Page size**.

The letterhead is drawn from three pieces cut from the original artwork (`assets/lh-header.svg`, `lh-watermark.svg`, `lh-footer.svg`), so every size keeps the same header, centre watermark and contact footer: header and watermark scale with the page's short side, the footer band spans the full width. On A5 pages the content is set slightly smaller to fit.

## Printing and PDF

Click **Print / Save PDF**. The page size is sent to the print dialog automatically; keep margins **None** and scale **100%**. In Safari choose **PDF › Save as PDF**; in Chrome choose **Save as PDF** as the destination. The file name defaults to the document number and type.

## Verification QR (verify.aalkc.com)

Every document except the tax invoice and credit/debit notes (those carry the ZATCA QR instead) gets a signed QR in the authorization band. Scanning it opens `https://verify.aalkc.com/#r=...`, the existing verification site (protocol v3: ECDSA P-256 over SHA-256 of the document's key fields).

- The signing key is created once in this browser and stored non-exportable in IndexedDB. Changing a signed field after printing makes the old QR fail.
- Receipts, quotations and payment vouchers use the verifier's existing `receipt`, `quotation` and `voucher` kinds. Other types use the `document` kind, which the verifier must support (see `ReceiptVerificationWebsite`).
- To make the site trust this browser's key: **Company profile › Export verification key**, merge the entry into the verifier's `trusted-keys.json` (keep the existing keys), then republish the site. The entry is tied to the company name, VAT and CR, so export it again after changing any of them.
- Turn the QR off per document with **Verification QR** in the Document section.

## Backup

Data lives in the browser's local storage, so clearing website data deletes it. Use **Company profile › Export backup** regularly. **Import backup** restores it or moves it to another browser or Mac.

## Files

```
index.html          app shell
css/app.css         app UI
css/doc.css         A4 document and print styles
js/schema.js        the 48 document definitions (fields, tables, clauses, formulas)
js/render.js        calculations, rendering, A4 pagination, ZATCA QR
js/sign.js          signing key and verify.aalkc.com QR tokens
js/app.js           routing, storage, forms, preview, backup
assets/             letterhead pieces, fonts (Barlow, Noto Kufi Arabic), riyal symbol, QR library (MIT)
tests/smoke.js      opens every document type and checks for errors and page overflow
```

To add or change a document, edit its entry in `js/schema.js`; the form and the printed layout follow from it.

Legal and HR templates are starting points, not legal advice. Have them reviewed before signing.
