import {compare} from './compare.mjs';
import {html,word,decode,kind,other} from './extract.mjs';
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import {unzipSync,strFromU8} from 'fflate';
GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
// Without the decoders an image of a scan stays empty, and two different scans look the same.
const local=path=>new URL(path,document.baseURI).href;
const resources={wasmUrl:local('pdf/wasm/'),iccUrl:local('pdf/iccs/'),cMapUrl:local('pdf/cmaps/'),cMapPacked:true,standardFontDataUrl:local('pdf/standard_fonts/')};
// PDF.js keeps a failed load of its worker for good: it starts only when the file is there.
let loaded;
const reader=async()=>{
 loaded||=await fetch(GlobalWorkerOptions.workerSrc).then(r=>r.ok,()=>false);
 if(!loaded)throw Error('The PDF reader could not be loaded. Check the connection and choose the file again.');
};
const $=s=>document.querySelector(s),status=s=>$('[role=status]').textContent=s;
for(const label of ['Original','Revision']){
 const card=document.createElement('article');
 card.innerHTML='<label>'+label+' <input type=file></label><textarea aria-label="'+label+' text"></textarea><div></div>';
 $('section').append(card);
 const [input,area,preview]=card.children;
 let latest=0;
 input.firstElementChild.onchange=async e=>{
  // a file chosen while another one is read replaces it: only the latest writes to the page
  const turn=++latest,current=()=>turn===latest;
  $('#difference').width=0;preview.replaceChildren();area.value='';status('Reading…');
  try{
   const f=e.target.files[0];if(!f||f.size>12000000)throw Error('Choose a file up to 12 MB');
   const data=new Uint8Array(await f.arrayBuffer());
   if(!current())return;
   const type=kind(data,f.name);
   if(type==='pdf'){
    await reader();
    const task=getDocument({data,isEvalSupported:false,...resources});
    try{
     const pdf=await task.promise;
     if(pdf.numPages>30)throw Error('Maximum 30 pages');
     for(let i=1;i<=pdf.numPages&&current();i++){
      const page=await pdf.getPage(i),box=page.getViewport({scale:1}),viewport=page.getViewport({scale:850/Math.max(box.width,box.height)});
      const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
      if(current())preview.append(canvas);
      await page.render({canvas,viewport}).promise;
      const text=(await page.getTextContent()).items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('')+'\n';
      if(current())area.value+=text;
     }
    }finally{await task.destroy()}
   }else if(type==='docx'){
    const key='word/document.xml',xml=unzipSync(data,{filter:e=>{
     if(/^(xl|ppt)\/|^mimetype$/.test(e.name))throw Error(other);
     return e.name===key&&e.originalSize<4000000;
    }})[key];
    if(!xml)throw Error('Missing or oversized document');
    area.value=word(strFromU8(xml));
   }else if(type==='html')area.value=html(decode(data));
   else area.value=decode(data);
   if(current())status('Review the extracted text.');
  }catch(e){if(current())status(e.message)}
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
  const review=rows.filter(r=>r[3]!=='Match').length;
  status(review+(review===1?' item':' items')+' to review. Line changes include differences within tolerance.'+(rows.length>2000?' Showing first 2,000 rows. Export for full results.':''));
  if(action==='print')window.print();
  if(action==='save'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,tolerance,rows},null,2)]));a.download='comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
 }catch(e){status(e.message)}
}
for(const id of ['go','save','print'])$('#'+id).onclick=()=>run(id);
const profiles={
 Invoice:'Invoice number|Invoice ID\nOrder number\nAddress\nVAT ID\nIBAN\n*Tax\n*Amount due|Total',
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
 if(!a||!b){c.width=0;status('Select a page present in both PDFs');return}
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
 ctx.putImageData(original,0,0);status(changed+(changed===1?' changed pixel':' changed pixels')+' in red. Review scale and alignment manually.');
};
