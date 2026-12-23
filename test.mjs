import assert from 'node:assert/strict';
import {compare} from './compare.mjs';
const check=(s,t='0')=>compare('Total 16.05 EUR',s,'*Total',t)[0][3];
assert.equal(check('Total 116.05 EUR'),'Changed');
assert.equal(check('Total 16.06 EUR','0.01'),'Match');
assert.equal(check('Total 16.05 USD'),'Changed');
assert.equal(check('Total 16.05 EUR\nTotal 16.05 EUR'),'Ambiguous');
assert.equal(check(''),'Missing');
