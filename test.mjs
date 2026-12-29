import assert from 'node:assert/strict';
import {compare} from './compare.mjs';
const check=(s,t='0')=>compare('Total 16.05 EUR',s,'*Total',t)[0][3];
assert.equal(check('Total 116.05 EUR'),'Changed');
assert.equal(check('Total 16.06 EUR','0.01'),'Match');
assert.equal(check('Total 16.05 USD'),'Changed');
assert.equal(check('Total 16.05 EUR\nTotal 16.05 EUR'),'Ambiguous');
assert.equal(check(''),'Missing');
const field=(a,b,k='*Total')=>compare('Total '+a,'Total '+b,k,'0')[0][3];
assert.equal(field('€ 1,234.56','1.234,56 EUR'),'Match');
assert.equal(field('(1 234,56 EUR)','-1234.56 EUR'),'Match');
assert.equal(field('1,2.3 EUR','1.23 EUR'),'Invalid');
assert.equal(field('1.234 KWD','1.235 KWD'),'Changed');
assert.equal(field('1,234 JPY','1234 JPY'),'Match');
assert.equal(field('19,5%','19.50 %'),'Match');
assert.equal(field('12.01.2027','2027-01-12','@Total'),'Match');
assert.equal(field('31.02.2027','2027-03-03','@Total'),'Invalid');
// SAP output puts the minus behind the number; the sign may also stand behind the currency.
assert.equal(field('1.234,56- EUR','-1,234.56 EUR'),'Match');
assert.equal(field('EUR 1.234,56-','-1,234.56 EUR'),'Match');
assert.equal(field('€ -5.00','-5,00 EUR'),'Match');
assert.equal(field('(5.00) EUR','-5,00 EUR'),'Match');
assert.equal(field('1.234,56-','1.234,56'),'Changed');
// A typeset document writes the minus sign U+2212.
assert.equal(field('\u22121.234,56 EUR','-1,234.56 EUR'),'Match');
assert.equal(field('1.234,56\u2212 EUR','1.234,56 EUR'),'Changed');
assert.equal(field('\u22125,00-','5,00'),'Invalid');
for(const bad of ['','-0.01','abc'])assert.throws(()=>check('Total 16.05 EUR',bad),{message:'Use a positive tolerance or zero'});
assert.equal(field('-5,00-','5,00'),'Invalid');
assert.equal(field('(5,00-)','5,00'),'Invalid');
// Dinars with three decimals: 1.234 is not one thousand two hundred and thirty-four.
for(const unit of ['BHD','IQD','JOD','KWD','LYD','OMR','TND']){
 assert.equal(field('1.234 '+unit,'1234 '+unit),'Changed',unit);
 assert.equal(field('1.234 '+unit,'1,234 '+unit),'Match',unit);
}
// Currencies without decimals: what stands behind the separator is a group, or zeros.
assert.equal(field('1.234 CLP','1234 CLP'),'Match');
assert.equal(field('1.234,00 JPY','1234 JPY'),'Match');
assert.equal(field('12.50 ISK','12.50 ISK'),'Invalid');
// A unit of three capitals is no currency: its number keeps up to six decimals.
assert.equal(field('1.234 KGM','1234 KGM'),'Changed');
assert.equal(field('1.234 KGM','1,234 KGM'),'Match');
assert.equal(field('0.12345 PCE','0.12345 PCE'),'Match');
assert.equal(field('1.234 EUR','1234 EUR'),'Match');
assert.equal(field('5 KGM','5 PCE'),'Changed');
// One line added or removed leaves the lines around it alone.
const text=(...rows)=>rows.join('\n'),moved=(a,b)=>compare(a,b,'','0');
assert.deepEqual(moved(text('Dear customer','Total 5'),text('Example AG','Dear customer','Total 5')),[['Line 1','','Example AG','Added']]);
assert.deepEqual(moved(text('Pump','Seal','Total 5','Regards'),text('Pump','Total 6','Regards')),[['Line 2','Seal','Total 6','Changed'],['Line 3','Total 5','','Removed']]);
assert.deepEqual(moved(text('Pump','Seal','Total 5'),text('Pump','Seal','Total 5')),[]);
// Long texts keep the page usable; beyond the limit they are compared by position.
for(const n of [3000,9000]){
 const a=Array.from({length:n},(_,i)=>'Row '+i),b=a.map((v,i)=>i%9?v:v+' new');
 assert.equal(moved(text(...a),text(...b)).length,Math.ceil(n/9));
}
