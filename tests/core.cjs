'use strict'
const assert = require('node:assert/strict')
const { mulberry32, shuffleWith } = require('../public/js/core/random.js')
const { cellRC } = require('../public/js/core/geometry.js')
const { rentFor } = require('../public/js/core/rent.js')
const { redeemCost } = require('../public/js/core/mortgage.js')

// Reference draws captured from main at 682eb9a, before extraction.
for (const [seed, draws, end] of [
  [0, [1144304738, 1416247, 958946056, 627933444], -1263671340],
  [742, [3394941684, 2411211503, 1177753690, 1277110549], -1263670598],
  [0xffffffff, [3850105811, 813802916, 3073704848, 4054706436], -1263671341]
]) {
  const rng = mulberry32(seed)
  const other = mulberry32(seed)
  assert.deepEqual(draws.map(() => rng() * 2**32), draws)
  assert.equal(rng.state(), end)
  assert.equal(other.state(), seed | 0)
  const resumed = mulberry32(JSON.parse(JSON.stringify(rng.state())))
  for (let i = 0; i < 100; i++) assert.equal(resumed(), rng())
}
const rng = mulberry32(742)
const items = [0, 1, 2, 3, 4, 5]
assert.strictEqual(shuffleWith(items, rng), items)
assert.deepEqual(items, [5, 3, 0, 1, 2, 4])
assert.equal(rng.state(), 567895215)
for (const short of [[], [1]]) {
  assert.strictEqual(shuffleWith(short, () => assert.fail('unexpected draw')), short)
}
console.log('PASS independent RNG streams, signed resume and exact shuffle order')

const ring = Array.from({length: 40}, (_, i) => cellRC(i))
assert.deepEqual([ring[0], ring[10], ring[20], ring[30]], [
  {r:10,c:10}, {r:10,c:0}, {r:0,c:0}, {r:0,c:10}
])
assert.equal(new Set(ring.map(({r,c}) => r+','+c)).size, 40)
ring.forEach(({r,c}, i) => {
  assert.ok(r>=0 && r<=10 && c>=0 && c<=10)
  assert.ok([0,10].includes(r) || [0,10].includes(c))
  const next = ring[(i+1)%40]
  assert.equal(Math.abs(r-next.r)+Math.abs(c-next.c), 1)
})
console.log('PASS perimeter, corners and wraparound')

const rates = Object.freeze([4,20,60,180,320,450])
const lot = Object.freeze({t:'prop', group:'brown', owner:0, houses:0, rent:rates})
const partial = Object.freeze([lot, {...lot,owner:1}])
const complete = Object.freeze([lot, {...lot}, {...lot,group:'blue',owner:1}])
assert.equal(rentFor(partial,lot,null,1), 4)
assert.equal(rentFor(complete,lot,null,1), 8)
assert.equal(rentFor(partial,lot,null,1), 4)
assert.equal(rentFor(complete,{...lot,mortgaged:true},null,1), 0)
for (let houses=1; houses<=5; houses++) {
  const built = {...lot,houses}
  assert.equal(rentFor([built,lot],built,null,1), rates[houses])
}
const rail = {t:'rr', owner:0}
for (const [i, rent] of [25,50,100,200].entries()) {
  const board = [...Array(i+1).fill(rail), {...rail,owner:1}]
  assert.equal(rentFor(board,rail,null,1), rent)
}
assert.equal(rentFor([rail],rail,null,1.5), 38)
assert.equal(rentFor([rail],rail,null,1.5,2), 75)
const utility = {t:'utility', owner:1}
assert.equal(rentFor([utility],utility,null,1), 28)
assert.equal(rentFor([utility],utility,[1,2],1), 12)
assert.equal(rentFor([utility,{...utility}],utility,[1,2],1), 30)
assert.equal(rentFor([],{t:'go'},null,1), 0)
for (const [price,cost] of [[60,33],[150,83],[350,193],[400,220]]) {
  assert.equal(redeemCost(Object.freeze({price})), cost)
}
console.log('PASS rent isolation, ownership, mortgages, buildings, dice and rounding')
