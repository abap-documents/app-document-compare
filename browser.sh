set -e
node test.mjs
node_modules/.bin/esbuild main.mjs --bundle --format=esm --outfile=web/app.js
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs web/
cp node_modules/pdfjs-dist/LICENSE web/pdfjs-license.txt
cp node_modules/fflate/LICENSE web/fflate-license.txt
