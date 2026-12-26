# Changes

## 0.2.1

- A PDF ends with "Review the extracted text." It ended with "pdf.destroy is not a function", and a PDF of more than 30 pages showed the same instead of "Maximum 30 pages": pdfjs-dist 6 closes a document through its loading task.
- Label and value of a table row stand on one line, as the field profile needs them. An HTML row gave "Total16.05 EUR" and a Word row two lines, so the field was reported as missing. Tabs and line breaks of a Word file separate words, a line break inside an HTML paragraph does not, and text before a block element ends its line.
- A file chosen while another one is still read replaces it. The text and pages of both ended up in one field.
- Amounts with a trailing minus, as SAP output writes them (1.234,56- EUR), and with the sign behind the currency (€ -5.00, (5.00) EUR) are read as negative. They were reported as invalid.
- `browser.test.mjs` checks the page in Chromium.

## 0.2.0

Normalize international amounts and dates, flag invalid values and add six review profiles with PDF overlays.

## 0.1.0

Compare amounts with tolerance. Review local files and export differences. The ABAP helper compares two amounts with an optional absolute tolerance.
