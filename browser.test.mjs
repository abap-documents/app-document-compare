// The page in Chromium: what a chosen file leaves in the text areas and what Compare makes of it.
// Build first: bash browser.sh
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {chromium} from 'playwright';
import {zipSync,strToU8} from 'fflate';

const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm'};
let server,browser,page,errors;
before(async()=>{
 server=http.createServer((q,r)=>{
  const name=q.url.slice(1)||'index.html',file=new URL('web/'+name,import.meta.url);
  if(!/^(?!.*\.\.)[\w./-]+$/.test(name)||!fs.existsSync(file)){r.statusCode=404;r.end();return}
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

test('a text file in the code page of Windows or in UTF-16 keeps its letters',async()=>{
 await open();
 await choose(0,'a.txt',Buffer.from('M\u00fcller GmbH','latin1'));await ready();
 await choose(1,'b.txt',Buffer.from('M\u00f6ller GmbH','latin1'));await ready();
 assert.equal(await text(0),'M\u00fcller GmbH');
 assert.deepEqual(await result('Line 1'),['Line 1','M\u00fcller GmbH','M\u00f6ller GmbH','Changed']);
 await choose(0,'c.txt',Buffer.from('\ufeffM\u00fcller GmbH','utf16le'));await ready();
 assert.equal(await text(0),'M\u00fcller GmbH');
 await choose(0,'d.html',Buffer.from('<p>M\u00fcller GmbH</p>','latin1'));await ready();
 assert.equal(await text(0),'M\u00fcller GmbH');
 assert.deepEqual(errors,[]);await page.close();
});

// Two scans: a page that is one JPEG 2000 image, red in the first and blue in the second.
const scan=image=>{
 const draw='q 160 0 0 160 0 0 cm /I Do Q',data=Buffer.from(image,'base64');
 return Buffer.concat([Buffer.from(['%PDF-1.5','1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj','2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj',
  '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 160 160]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>endobj',
  '4 0 obj<</Length '+draw.length+'>>stream',draw,'endstream endobj',
  '5 0 obj<</Type/XObject/Subtype/Image/Width 16/Height 16/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/JPXDecode/Length '+data.length+'>>stream\n'].join('\n')),
  data,Buffer.from('\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF')]);
};
test('the images of a scan take part in the overlay',async()=>{
 await open();
 await choose(0,'a.pdf',scan('/0//UQAvAAAAAAAQAAAAEAAAAAAAAAAAAAAAEAAAABAAAAAAAAAAAAADBwEBBwEBBwEB/1IADAAAAAEABAQEAAH/XAAQQEBISFBISFBISFBISFD/ZAAlAAFDcmVhdGVkIGJ5IE9wZW5KUEVHIHZlcnNpb24gMi41LjT/kAAKAAAAAAAmAAH/k8+0BADfgAgH34AIB4CAgICAgICAgICAgP/Z'));await ready();
 await choose(1,'b.pdf',scan('/0//UQAvAAAAAAAQAAAAEAAAAAAAAAAAAAAAEAAAABAAAAAAAAAAAAADBwEBBwEBBwEB/1IADAAAAAEABAQEAAH/XAAQQEBISFBISFBISFBISFD/ZAAlAAFDcmVhdGVkIGJ5IE9wZW5KUEVHIHZlcnNpb24gMi41LjT/kAAKAAAAAAAmAAH/k9+ACAffgAgHz7QEAICAgICAgICAgICAgP/Z'));await ready();
 await page.locator('summary',{hasText:'Visual PDF review'}).click();
 await page.click('#overlay');
 await page.getByText('changed pixels in red.').waitFor({timeout:15000});
 assert.equal(await page.locator('p[role=status]').innerText(),850*850+' changed pixels in red. Review scale and alignment manually.');
 assert.deepEqual(errors,[]);await page.close();
});

// A fax page: one JBIG2 image in MMR coding, black in the first PDF and half black in the second.
const fax=bits=>{
 const n=v=>[v>>>24,v>>>16&255,v>>>8&255,v&255],segment=(id,type,data)=>[...n(id),type,0,1,...n(data.length),...data];
 const mmr=(bits+'000000000001'.repeat(2)).match(/.{1,8}/g).map(b=>parseInt(b.padEnd(8,'0'),2));
 const data=Buffer.from([...segment(0,48,[...n(16),...n(16),...n(0),...n(0),0,0,0]),...segment(1,38,[...n(16),...n(16),...n(0),...n(0),0,1,...mmr])]);
 return Buffer.concat([scan('').subarray(0,scan('').indexOf('5 0 obj')),Buffer.from('5 0 obj<</Type/XObject/Subtype/Image/Width 16/Height 16/ColorSpace/DeviceGray/BitsPerComponent 1/Filter/JBIG2Decode/Length '+data.length+'>>stream\n'),data,Buffer.from('\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF')]);
};
test('a JBIG2 scan takes part in the overlay',async()=>{
 await open();
 await choose(0,'a.pdf',fax('001'+'00110101'+'0000010111'+'11'.repeat(15)));await ready();
 await choose(1,'b.pdf',fax('001'+'00110101'+'000101'+'1'+'111'.repeat(15)));await ready();
 await page.locator('summary',{hasText:'Visual PDF review'}).click();
 await page.click('#overlay');
 await page.getByText('changed pixels in red.').waitFor({timeout:15000});
 assert.equal(await page.locator('p[role=status]').innerText(),850*425+' changed pixels in red. Review scale and alignment manually.');
 assert.deepEqual(errors,[]);await page.close();
});

test('a file is read as what it holds',async()=>{
 await open();
 await choose(0,'invoice',paper(1));await ready();
 assert.deepEqual(lines(await text(0)),['First file page 1']);
 await choose(0,'letter.zip',word(p(t('Example AG'))));await ready();
 assert.deepEqual(lines(await text(0)),['Example AG']);
 for(const [name,data] of [['a.xlsx',zipSync({'xl/workbook.xml':strToU8('<workbook/>')})],['a.pptx',zipSync({'ppt/presentation.xml':strToU8('<p/>')})],
  ['a.png',Buffer.from('89504e470d0a1a0a0000000d49484452','hex')],['a.doc',Buffer.from('d0cf11e0a1b11ae100000000','hex')],['a.pdf','no PDF'],['a.docx','no Word file']]){
  await choose(1,'b.txt','Text');await ready();
  await choose(1,name,data);
  await page.getByText('Choose a PDF, Word (DOCX), HTML or text file',{exact:true}).waitFor({timeout:5000});
  assert.equal(await text(1),'',name);
 }
 assert.deepEqual(errors,[]);await page.close();
});

test('a PDF reader that could not be loaded is named and loaded on the next try',async()=>{
 await open();
 await page.context().setOffline(true);
 await choose(0,'a.pdf',paper(1));
 await page.getByText('The PDF reader could not be loaded. Check the connection and choose the file again.',{exact:true}).waitFor({timeout:5000});
 await page.context().setOffline(false);
 await choose(0,'a.pdf',paper(1));await ready();
 assert.deepEqual(lines(await text(0)),['First file page 1']);
 assert.deepEqual(errors,[]);await page.close();
});

test('the page fits a phone',async()=>{
 await open();
 await page.setViewportSize({width:360,height:740});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
 await page.close();
});
