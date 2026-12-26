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
