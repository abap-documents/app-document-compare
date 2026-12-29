# Changes

## 0.2.2

- The visual review compares the images of a scan. JPEG 2000 and JBIG2 images, common in scanned PDFs, were not decoded: the pages stayed empty, and two different scans gave "0 changed pixels". The decoders, character maps and standard fonts of PDF.js are part of the page now.
- A text or HTML file in the Windows code page or in UTF-16 is read with its letters. Every letter outside UTF-8 became the same replacement character, so a line with "Müller" and one with "Möller" counted as equal.
- A line added or removed in one text is listed as that. The lines were compared by their number, so one line more at the top of a document reported every line below it as changed.
- A spreadsheet, a presentation, a picture or an old Word file (.doc) is refused with the kinds of files the page reads. Its bytes were shown as text under "Review the extracted text." A PDF or Word file without its extension is read.
- A PDF chosen without a connection says that the PDF reader could not be loaded, and works once it is back. It showed "Setting up fake worker failed", and every further PDF failed until the page was opened again.
- The page fits the width of a phone, and its content lies in a main area for screen readers.

## 0.2.1

- Amounts with the minus sign U+2212, as typeset documents and some spreadsheets write it, are read as negative. They were reported as invalid.
- Text moved with tracked changes in a Word file is read once, at its new place. It appeared at both places, so a field in it was ambiguous.
- A Word file with broken XML is reported as "Unreadable Word document". Its field was left empty or incomplete under "Review the extracted text."
- `summary` and `legend` of an HTML file stand on their own line.
- Choosing the Invoice profile again restores the fields the page starts with; Address was missing.
- Only an ISO 4217 code counts as a currency, with the decimals it has. 1.234 JOD, IQD or LYD is a little over one dinar; it was read as 1234. 1.234 of a unit such as KGM keeps its decimals; it was read as 1234 as well. 1,234.00 JPY is 1234 yen; it was invalid. An amount with cents in a currency without decimals, such as 12.50 ISK, is invalid now.
- Overlay of a page only one PDF has removes the overlay of the page before.

- A PDF ends with "Review the extracted text." It ended with "pdf.destroy is not a function", and a PDF of more than 30 pages showed the same instead of "Maximum 30 pages": pdfjs-dist 6 closes a document through its loading task.
- Label and value of a table row stand on one line, as the field profile needs them. An HTML row gave "Total16.05 EUR" and a Word row two lines, so the field was reported as missing. Tabs and line breaks of a Word file separate words, a line break inside an HTML paragraph does not, and text before a block element ends its line.
- A file chosen while another one is still read replaces it. The text and pages of both ended up in one field.
- Amounts with a trailing minus, as SAP output writes them (1.234,56- EUR), and with the sign behind the currency (€ -5.00, (5.00) EUR) are read as negative. They were reported as invalid.
- `browser.test.mjs` checks the page in Chromium.

## 0.2.0

Normalize international amounts and dates, flag invalid values and add six review profiles with PDF overlays.

## 0.1.0

Compare amounts with tolerance. Review local files and export differences. The ABAP helper compares two amounts with an optional absolute tolerance.
