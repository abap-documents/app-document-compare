const currency={'€':'EUR','$':'USD','£':'GBP','¥':'JPY'};
export function amount(input){
 // a typeset document may use the minus sign U+2212 in place of the hyphen
 let s=String(input??'').trim().replace(/\s+/g,' ').replaceAll('\u2212','-');
 let sign=1n;
 const negative=()=>{const first=sign>0n;sign=-1n;return first};
 if(/^\(.*\)$/.test(s)){s=s.slice(1,-1).trim();negative()}
 if(s.startsWith('-')){if(!negative())return null;s=s.slice(1).trim()}
 const token=/^([A-Z]{3}|[€$£¥])\s*|\s*([A-Za-z%]{1,8}|[€$£¥])$/;
 const match=token.exec(s);
 const code=match?.[1]||match?.[2]||'',unit=currency[code]||code;
 s=s.replace(token,'').trim();
 // around the number alone: (5.00) EUR, € -5.00 and the trailing minus of SAP output, 5.00- EUR
 for(const form of [/^\((.*)\)$/,/^-(.*)$/,/^(.*)-$/]){
  const inner=form.exec(s);
  if(inner){if(!negative())return null;s=inner[1].trim()}
 }
 if(!/^\d[\d., '’]{0,40}$/.test(s))return null;
 const n=unit==='JPY'||unit==='KRW'?0:['BHD','KWD','TND','OMR'].includes(unit)?3:unit==='%'||!unit||!/^[A-Z]{3}$/.test(unit)?6:2;
 const decimal=s.lastIndexOf('.')>s.lastIndexOf(',')?'.':',';
 const parts=s.split(decimal);
 let fraction='';
 if(parts.length===2&&!(parts[1].length===3&&n<3)){
  fraction=parts.pop();s=parts[0];
  if(!/^\d+$/.test(fraction)||fraction.length>n)return null;
 }
 if(!/^\d+$/.test(s)&&!/^\d{1,3}([., '’])\d{3}(?:\1\d{3})*$/.test(s))return null;
 return [sign*BigInt(s.replace(/\D/g,'')+fraction.padEnd(6,'0')),unit];
}
export function date(value){
 const iso=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value),eu=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value),us=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
 const s=iso?value:eu?[eu[3],eu[2],eu[1]].join('-'):us?[us[3],us[1],us[2]].join('-'):'';
 return s&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)?s:null;
}
