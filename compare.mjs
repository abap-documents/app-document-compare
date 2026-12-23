import {amount,date} from './numbers.mjs';
export function compare(a,b,fields,tolerance){
 const limit=amount(tolerance);
 if(!limit||limit[0]<0n)throw Error('Use a positive tolerance or zero');
 const lines=s=>s.split(/\r?\n/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
 const left=lines(a),right=lines(b),out=[];
 for(const field of lines(fields)){
  const numeric=field.startsWith('*'),calendar=field.startsWith('@'),names=field.replace(/^[*@]/,'').split('|').map(s=>s.trim());
  const read=rows=>rows.flatMap(row=>{
   const name=names.find(n=>n&&row.toLowerCase().startsWith(n.toLowerCase())&&/[:\s]/.test(row[n.length]||''));
   return name?[row.slice(name.length).replace(/^[:\s]+/,'')]:[];
  });
  const x=read(left),y=read(right),p=amount(x[0]),q=amount(y[0]);
  const invalid=numeric?(!p||!q):calendar&&(!date(x[0])||!date(y[0]));
  const match=calendar?date(x[0])===date(y[0]):numeric?p&&q&&p[1]===q[1]&&p[0]-q[0]<=limit[0]&&q[0]-p[0]<=limit[0]:x[0]===y[0];
  out.push([names[0],x.join(' / '),y.join(' / '),!x[0]||!y[0]?'Missing':x.length+y.length!==2?'Ambiguous':invalid?'Invalid':match?'Match':'Changed']);
 }
 for(let i=0;i<Math.max(left.length,right.length);i++)if(left[i]!==right[i])out.push(['Line '+(i+1),left[i]||'',right[i]||'','Changed']);
 return out;
}
