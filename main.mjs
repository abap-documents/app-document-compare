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
  $('#difference').width=0;preview.replaceChildren();area.value='';status('Reading…');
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
const profiles={
 Invoice:'Invoice number|Invoice ID\nOrder number\nVAT ID\nIBAN\n*Tax\n*Amount due|Total',
 Purchase:'Order number\n@Order date\n*Quantity\n*Total',
 Delivery:'Delivery number\nOrder number\n@Delivery date\n*Quantity',
 Finance:'IBAN\n*Tax\n*Amount due|Total',
 Branding:'Company\nAddress\nWebsite',
 Print:'Page\nReference\nDate'
};
for(const name of Object.keys(profiles))$('#profile').add(new Option(name,name));
$('#profile').onchange=()=>{$('#fields').value=profiles[$('#profile').value]};
$('#overlay').onclick=()=>{
 const images=Array.from(document.querySelectorAll('article'),a=>a.querySelectorAll('canvas'));
 const n=Number($('#page').value)-1;
 const a=images[0][n],b=images[1][n],c=$('#difference');
 if(!a||!b){status('Select a page present in both PDFs');return}
 c.width=Math.max(a.width,b.width);c.height=Math.max(a.height,b.height);
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(a,0,0);
 if($('#blend').value==='Blend'){
  ctx.globalAlpha=.5;ctx.drawImage(b,0,0);status('Pages overlaid at equal opacity');return;
 }
 const original=ctx.getImageData(0,0,c.width,c.height);
 ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(b,0,0);
 const next=ctx.getImageData(0,0,c.width,c.height);
 let changed=0;
 for(let i=0;i<original.data.length;i+=4){
  const delta=Math.max(...[0,1,2,3].map(j=>Math.abs(original.data[i+j]-next.data[i+j])));
  if(delta>32){original.data.set([192,32,55,255],i);changed++}
 }
 ctx.putImageData(original,0,0);status(changed+' changed pixels in red. Review scale and alignment manually.');
};
