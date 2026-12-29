# app-document-compare

Local document comparison with editable field profiles, visual review and printable reports.

[Open Document Compare](https://abap-documents.github.io/app-document-compare/). Review local files and export differences. The ABAP helper compares two amounts with an optional absolute tolerance.

Install the tagged source with abapGit in its own package. Use the paired -702 tag on older systems. Run `npm ci` and `npm test` on Node 22. Checks use synthetic data and transpiled ABAP. Target system activation remains unverified.

Run `npm ci` and `bash browser.sh`, then serve `web/` over HTTP; `node --test browser.test.mjs` checks the built page in Chromium. A file is recognized by its content, not by its name. PDF pages appear side by side. Word, HTML and plain text (UTF-8, UTF-16 with a byte order mark or Windows-1252) use text review. Of a Word file the body is read, not headers, footers and footnotes. The label profile needs one field per line. No OCR or legal validation.

Use `*` for amounts with consistent grouping and `@` for ISO, dotted day-first or slash month-first dates. Use a currency code for grouping with a single three-digit suffix. Without a unit that suffix is interpreted as decimals. Currency symbols $ and ¥ mean USD and JPY. Review ambiguous input manually. PDF overlay compares rasterized pages at preview resolution. Profile labels must appear on the same line as the value; the cells of a table row are one line. A minus may stand in front of or behind the number. Raw line changes remain visible independently of field normalization. A line only one text has is listed as Added or Removed, with its number in that text.
