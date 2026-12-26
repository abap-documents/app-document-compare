// The page in Chromium: what a chosen file leaves in the text areas and what Compare makes of it.
// Build first: bash browser.sh
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {chromium} from 'playwright';
import {zipSync,strToU8} from 'fflate';

const types={html:'text/html',js:'text/javascript',mjs:'text/javascript'};
let server,browser,page,errors;
before(async()=>{
 server=http.createServer((q,r)=>{
  const name=q.url.slice(1)||'index.html',file=new URL('web/'+name,import.meta.url);
  if(!/^[\w.-]+$/.test(name)||!fs.existsSync(file)){r.statusCode=404;r.end();return}
  r.setHeader('content-type',types[name.split('.').pop()]||'text/plain');r.end(fs.readFileSync(file));
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 browser=await chromium.launch();
});
after(async()=>{await browser?.close();server?.close()});

const open=async()=>{
 page=await browser.newPage();errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
};
const choose=(i,name,data)=>page.locator('article input').nth(i).setInputFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(data)});
const text=i=>page.locator('article textarea').nth(i).inputValue();
const ready=()=>page.getByText('Review the extracted text.',{exact:true}).waitFor({timeout:15000});
const lines=s=>s.split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
const result=async name=>{
 await page.click('#go');
 return page.locator('tbody tr').filter({has:page.locator('td:first-child',{hasText:new RegExp('^'+name+'$')})}).locator('td').allInnerTexts();
};
const word=body=>zipSync({'word/document.xml':strToU8('<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'</w:body></w:document>')});
const p=s=>'<w:p><w:r>'+s+'</w:r></w:p>',t=s=>'<w:t xml:space="preserve">'+s+'</w:t>';
const row=(...cells)=>'<w:tr>'+cells.map(c=>'<w:tc>'+c+'</w:tc>').join('')+'</w:tr>';

test('an HTML table row keeps label and value apart',async()=>{
 await open();
 await choose(0,'a.html','<style>p{}</style><p>Dear\n  customer</p><table><tr><td>Order number</td><td>4711</td></tr><tr><td>Total</td><td>16.05 EUR</td></tr></table>Thank you<div>Example AG</div>');
 await ready();
 assert.deepEqual(lines(await text(0)),['Dear customer','Order number 4711','Total 16.05 EUR','Thank you','Example AG']);
 await page.locator('article textarea').nth(1).fill('Total 16,05 EUR');
 assert.deepEqual(await result('Amount due'),['Amount due','16.05 EUR','16,05 EUR','Match']);
 assert.deepEqual(errors,[]);await page.close();
});

test('tabs, line breaks and table rows of a Word file separate its words',async()=>{
 await open();
 await choose(0,'a.docx',word(p(t('Order number')+'<w:tab/>'+t('4711'))+p(t('Example AG')+'<w:br/>'+t('Main Street 1'))
  +'<w:tbl>'+row(p(t('Total')),p(t('16.05 EUR')))+row(p(t('Seller'))+p(t('Example AG')),p(t('Buyer')))+'</w:tbl>'));
 await ready();
 assert.deepEqual(lines(await text(0)),['Order number 4711','Example AG','Main Street 1','Total 16.05 EUR','Seller','Example AG','Buyer']);
 await page.locator('article textarea').nth(1).fill('Total 16,05 EUR');
 assert.deepEqual(await result('Amount due'),['Amount due','16.05 EUR','16,05 EUR','Match']);
 assert.deepEqual(errors,[]);await page.close();
});

test('the new place of a tracked move counts, the old one does not',async()=>{
 await open();
 await choose(0,'a.docx',word('<w:p><w:moveFrom w:id="1">'+'<w:r>'+t('Total 16.05 EUR')+'</w:r></w:moveFrom></w:p>'+p(t('Example AG'))+'<w:p><w:moveTo w:id="2"><w:r>'+t('Total 16.05 EUR')+'</w:r></w:moveTo></w:p>'));
 await ready();
 assert.deepEqual(lines(await text(0)),['Example AG','Total 16.05 EUR']);
 assert.deepEqual(errors,[]);await page.close();
});

test('a Word file with broken XML is reported',async()=>{
 await open();
 await choose(0,'a.docx',zipSync({'word/document.xml':strToU8('<w:document xmlns:w="urn:x"><w:p>')}));
 await page.getByText('Unreadable Word document',{exact:true}).waitFor({timeout:15000});
 assert.equal(await text(0),'');
 assert.deepEqual(errors,[]);await page.close();
});

test('summary and legend end their line',async()=>{
 await open();
 await choose(0,'a.html','<details><summary>Order number 4711</summary>Total 5</details><fieldset><legend>Seller</legend>Example AG</fieldset>');
 await ready();
 assert.deepEqual(lines(await text(0)),['Order number 4711','Total 5','Seller','Example AG']);
 assert.deepEqual(errors,[]);await page.close();
});

test('the preselected profile is the one the page starts with',async()=>{
 await open();
 const start=await page.inputValue('#fields');
 await page.selectOption('#profile','Delivery');await page.selectOption('#profile','Invoice');
 assert.equal(await page.inputValue('#fields'),start);
 assert.deepEqual(errors,[]);await page.close();
});

const paper=n=>{
 const out=['%PDF-1.4','1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
  '2 0 obj<</Type/Pages/Count '+n+'/Kids['+Array.from({length:n},(_,i)=>(4+2*i)+' 0 R').join(' ')+']>>endobj',
  '3 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj'];
 for(let i=0;i<n;i++){
  const s='BT /F1 12 Tf 50 700 Td (First file page '+(i+1)+') Tj ET';
  out.push((4+2*i)+' 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents '+(5+2*i)+' 0 R>>endobj',
   (5+2*i)+' 0 obj<</Length '+s.length+'>>stream\n'+s+'\nendstream endobj');
 }
 out.push('trailer<</Root 1 0 R>>','%%EOF');
 return out.join('\n');
};

test('a PDF is read to its end',async()=>{
 await open();
 await choose(0,'one.pdf',paper(1));await ready();
 assert.deepEqual(lines(await text(0)),['First file page 1']);
 await choose(0,'many.pdf',paper(31));
 await page.getByText('Maximum 30 pages',{exact:true}).waitFor({timeout:15000});
 assert.deepEqual(errors,[]);await page.close();
});

test('a page missing in one PDF removes the overlay of the page before',async()=>{
 await open();
 await choose(0,'a.pdf',paper(2));await ready();
 await choose(1,'b.pdf',paper(1));await ready();
 await page.locator('summary',{hasText:'Visual PDF review'}).click();
 await page.click('#overlay');
 await page.getByText('0 changed pixels in red.').waitFor({timeout:15000});
 assert.notEqual(await page.locator('#difference').evaluate(c=>c.width),0);
 await page.fill('#page','2');await page.click('#overlay');
 await page.getByText('Select a page present in both PDFs',{exact:true}).waitFor({timeout:15000});
 assert.equal(await page.locator('#difference').evaluate(c=>c.width),0);
 assert.deepEqual(errors,[]);await page.close();
});

test('a file chosen while another one is read replaces it',async()=>{
 const n=20,pdf=paper(n);
 await open();
 await choose(0,'first.pdf',pdf);await ready();
 assert.equal(await page.locator('article canvas').count(),n);
 await choose(0,'first.pdf',pdf);
 await page.waitForFunction(()=>{const c=document.querySelectorAll('article canvas').length;return c>0&&c<15});
 await choose(0,'second.txt','Second file');
 await page.waitForTimeout(3000);
 assert.equal(await text(0),'Second file');
 assert.equal(await page.locator('article canvas').count(),0);
 assert.deepEqual(errors,[]);await page.close();
});
