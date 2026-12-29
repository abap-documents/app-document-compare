export const other='Choose a PDF, Word (DOCX), HTML or text file';
// What a file holds, by its first bytes: read as text, a spreadsheet or a picture gives characters without a meaning.
export function kind(data,name){
 const head=String.fromCharCode(...data.subarray(0,1024));
 if(head.includes('%PDF-'))return 'pdf';
 if(head.startsWith('PK\x03\x04'))return 'docx';
 if(/\.(pdf|docx)$/i.test(name)||!/^(\xff\xfe|\xfe\xff)/.test(head)&&data.includes(0))throw Error(other);
 return /\.html?$/i.test(name)?'html':'text';
}
export function decode(data){
 // UTF-8 unless the bytes say otherwise. Replacing what is not UTF-8 would make Müller and Möller the same text.
 const mark=data[0]===0xff&&data[1]===0xfe?'utf-16le':data[0]===0xfe&&data[1]===0xff?'utf-16be':'';
 if(mark)return new TextDecoder(mark).decode(data);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{return new TextDecoder('windows-1252').decode(data)}
}
// The text of a chosen file, one line per line a reader sees: a label and its value in one table row share a line.
const block=new Set(['ADDRESS','ARTICLE','ASIDE','BLOCKQUOTE','CAPTION','DD','DETAILS','DIV','DL','DT','FIELDSET','FIGCAPTION','FIGURE','FOOTER','FORM','H1','H2','H3','H4','H5','H6','HEADER','HR','LEGEND','LI','MAIN','NAV','OL','P','PRE','SECTION','SUMMARY','TABLE','TR','UL']);
export function html(source){
 // a template holds the elements without running or loading anything
 const template=document.createElement('template');template.innerHTML=source;
 const read=(node,pre)=>{
  if(node.nodeType===3)return pre?node.data:node.data.replace(/\s+/g,' ');
  if(node.nodeType!==1&&node.nodeType!==11)return '';
  const name=node.nodeName;
  if(name==='SCRIPT'||name==='STYLE'||name==='TITLE')return '';
  if(name==='BR')return '\n';
  const text=Array.from(node.childNodes,n=>read(n,pre||name==='PRE')).join('');
  return name==='TD'||name==='TH'?text+' ':block.has(name)?'\n'+text+'\n':text;
 };
 return read(template.content).split('\n').map(s=>s.trim()).filter(Boolean).join('\n');
}
export function word(xml){
 const read=node=>{
  const name=node.localName,inner=()=>Array.from(node.children,read).join('');
  switch(name){
   case 't':return node.textContent;
   case 'tab':return node.parentNode.localName==='r'?'\t':'';
   case 'br':case 'cr':return '\n';
   case 'noBreakHyphen':return '-';
   case 'p':return inner()+'\n';
   case 'tr':{
    // cells of one paragraph each make one line, as they stand in the document
    const cells=Array.from(node.children).filter(n=>n.localName!=='trPr'&&n.localName!=='tblPrEx').map(read);
    return cells.every(s=>!s.trimEnd().includes('\n'))?cells.map(s=>s.trimEnd()).join('\t')+'\n':cells.join('');
   }
   // the second copy of a drawing for older versions of Word, and the place a tracked move left
   case 'Fallback':case 'moveFrom':return '';
   default:return inner();
  }
 };
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 // the parser reports broken XML inside the document it returns
 if(doc.querySelector('parsererror'))throw Error('Unreadable Word document');
 return read(doc.documentElement);
}
