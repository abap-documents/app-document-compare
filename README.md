# app-document-compare

Local document comparison with editable field profiles, visual review and printable reports.

Review local files and export differences. The ABAP helper compares two amounts with an optional absolute tolerance.

Install the tagged source with abapGit in its own package. Use the paired -702 tag on older systems. Run `npm ci` and `npm test` on Node 22. Checks use synthetic data and transpiled ABAP. Target system activation remains unverified.
Run npm ci and bash browser.sh, then serve web/ over HTTP. PDF pages appear side by side. Word, HTML and plain text use text review. The label profile needs one field per line. No OCR or legal validation.
