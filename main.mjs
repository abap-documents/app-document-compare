import {compare} from './compare.mjs';
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import {unzipSync,strFromU8} from 'fflate';
GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
const $=s=>document.querySelector(s),status=s=>$('[role=status]').textContent=s;
for(const label of ['Original','Revision']){
 const card=document.createElement('article');
 card.innerHTML='<label>'+label+' <input type=file></label><textarea aria-label="'+label+' text"></textarea><div></div>';
 $('section').append(card);
 const [input,area,preview]=card.children;
 input.firstElementChild.onchange=async e=>{
  preview.replaceChildren();area.value='';status('Reading…');
  try{
   const f=e.target.files[0];if(!f||f.size>12000000)throw Error('Choose a file up to 12 MB');
   const data=new Uint8Array(await f.arrayBuffer());
   if(/\.pdf$/i.test(f.name)){
    const pdf=await getDocument({data,isEvalSupported:false}).promise;
    if(pdf.numPages>30)throw Error('Maximum 30 pages');
    for(let i=1;i<=pdf.numPages;i++){
     const page=await pdf.getPage(i),box=page.getViewport({scale:1}),viewport=page.getViewport({scale:850/Math.max(box.width,box.height)});
     const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;preview.append(canvas);
     await page.render({canvas,viewport}).promise;
     area.value+=(await page.getTextContent()).items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('')+'\n';
    }
    await pdf.destroy();
   }else if(/\.docx$/i.test(f.name)){
    const key='word/document.xml',xml=unzipSync(data,{filter:e=>e.name===key&&e.originalSize<4000000})[key];
    if(!xml)throw Error('Missing or oversized document');
    const doc=new DOMParser().parseFromString(strFromU8(xml),'application/xml');
    area.value=Array.from(doc.getElementsByTagNameNS('*','p'),p=>p.textContent).join('\n');
   }else if(/\.html?$/i.test(f.name)){
    const template=document.createElement('template');template.innerHTML=strFromU8(data);
    template.content.querySelectorAll('script,style').forEach(n=>n.remove());
    template.content.querySelectorAll('p,br,tr,h1,h2,div').forEach(n=>n.after('\n'));
    area.value=template.content.textContent;
   }else area.value=strFromU8(data);
   status('Review the extracted text.');
  }catch(e){status(e.message)}
 };
}
function run(action){
 try{
  const args=Array.from(document.querySelectorAll('article textarea'),t=>t.value);
  const table=$('tbody');table.replaceChildren();
  if(args.some(v=>!v.trim()||v.length>150000))throw Error('Provide both texts, up to 150,000 characters each');
  const profile=$('#fields').value,tolerance=$('#tol').value;
  if(profile.length>1000)throw Error('Profile too long');
  const rows=compare(...args,profile,tolerance);
  for(const row of rows.slice(0,2000)){
   const tr=table.insertRow();if(row[3]!=='Match')tr.dataset.changed='';
   for(const v of row)tr.insertCell().textContent=v;
  }
  status(rows.filter(r=>r[3]!=='Match').length+' items to review. Line changes include differences within tolerance.'+(rows.length>2000?' Showing first 2,000 rows. Export for full results.':''));
  if(action==='print')window.print();
  if(action==='save'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,tolerance,rows},null,2)]));a.download='comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
 }catch(e){status(e.message)}
}
for(const id of ['go','save','print'])$('#'+id).onclick=()=>run(id);
