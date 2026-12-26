const currency={'€':'EUR','$':'USD','£':'GBP','¥':'JPY'};
// ISO 4217: the currencies in use, those withdrawn since 2021 and the decimals each has. Any other three capitals are a unit.
const decimals=Object.fromEntries([
 [2,'AED AFN ALL AMD AOA ANG ARS AUD AWG AZN BAM BBD BDT BGN BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CNY COP CRC CUC CUP CVE CZK DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IRR JMD KES KGS KHR KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN PGK PHP PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TOP TRY TTD TWD TZS UAH USD UYU UZS VED VES WST XCD XCG YER ZAR ZMW ZWG ZWL'],
 [0,'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF'],
 [3,'BHD IQD JOD KWD LYD OMR TND']
].flatMap(([n,codes])=>codes.split(' ').map(code=>[code,n])));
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
 const n=Object.hasOwn(decimals,unit)?decimals[unit]:6;
 const decimal=s.lastIndexOf('.')>s.lastIndexOf(',')?'.':',';
 const parts=s.split(decimal);
 let fraction='';
 if(parts.length===2&&!(parts[1].length===3&&n<3)){
  fraction=parts.pop();s=parts[0];
  // 1,234.00 JPY: zeros say the same as no decimals
  if(n===0&&/^0{1,2}$/.test(fraction))fraction='';
  else if(!/^\d+$/.test(fraction)||fraction.length>n)return null;
 }
 if(!/^\d+$/.test(s)&&!/^\d{1,3}([., '’])\d{3}(?:\1\d{3})*$/.test(s))return null;
 return [sign*BigInt(s.replace(/\D/g,'')+fraction.padEnd(6,'0')),unit];
}
export function date(value){
 const iso=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value),eu=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value),us=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
 const s=iso?value:eu?[eu[3],eu[2],eu[1]].join('-'):us?[us[3],us[1],us[2]].join('-'):'';
 return s&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)?s:null;
}
