import assert from 'node:assert/strict'
import { change, subtotal, money } from './catalog.js'

const bag = {}
change(bag,'serein',1)
change(bag,'serein',1)
change(bag,'orme',1)
assert.equal(bag.serein,2)
assert.equal(money(subtotal(bag)),'$11,350')
change(bag,'serein',-1)
assert.equal(subtotal(bag),650000)
change(bag,'orme',-1)
change(bag,'unknown',2)
change(bag,'serein',1.5)
assert.deepEqual(bag,{serein:1})
