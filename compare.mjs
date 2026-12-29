import {amount,date} from './numbers.mjs';
// The lines both texts have in the same order stand opposite each other: a line added at the top does not change all below it.
function changes(left,right){
 const out=[],n=left.length,m=right.length;
 let top=0,end=0;
 while(top<n&&top<m&&left[top]===right[top])top++;
 while(end<n-top&&end<m-top&&left[n-1-end]===right[m-1-end])end++;
 const a=left.slice(top,n-end),b=right.slice(top,m-end),w=b.length+1;
 // Very long texts that differ throughout are compared by position.
 const same=a.length*b.length<=16000000&&new Uint16Array((a.length+1)*w);
 if(same)for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)same[i*w+j]=a[i]===b[j]?same[(i+1)*w+j+1]+1:Math.max(same[(i+1)*w+j],same[i*w+j+1]);
 let i=0,j=0;
 while(i<a.length||j<b.length){
  const x=i,y=j;
  if(same){
   // up to the next pair of equal lines
   while((i<a.length||j<b.length)&&!(i<a.length&&j<b.length&&a[i]===b[j]))if(j>=b.length||i<a.length&&same[(i+1)*w+j]>=same[i*w+j+1])i++;else j++;
  }else{i=a.length;j=b.length}
  for(let k=0;k<Math.max(i-x,j-y);k++){
   const p=x+k<i,q=y+k<j;
   if(p&&q&&a[x+k]===b[y+k])continue;
   out.push(['Line '+(top+1+(p?x:y)+k),p?a[x+k]:'',q?b[y+k]:'',p&&q?'Changed':p?'Removed':'Added']);
  }
  i++;j++;
 }
 return out;
}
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
 return [...out,...changes(left,right)];
}
