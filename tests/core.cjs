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

const { createBoardData } = require('../public/js/core/board.js')
const { canBuildProperty } = require('../public/js/core/construction.js')
const { createHash } = require('node:crypto')
const first = createBoardData()
const second = createBoardData()
// Fingerprint of JSON.stringify({BOARD,GROUPS}) in both engines at 2e01561.
const fingerprint = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const original = '711e4d1cd170e1c114d525525e1a5dcd9fef2dadb6ee66bb6e2eca6bfb3503be'
assert.equal(fingerprint(first), original)
first.BOARD[1].owner = 0
first.BOARD[1].rent[0] = 999
first.BOARD[4].amount = 99
first.GROUPS.brown.houseCost = 250
assert.equal(fingerprint(second), original)
assert.equal(fingerprint(createBoardData()), original)
console.log('PASS board snapshot and independent room data')

const { BOARD, GROUPS } = second
const player = {id: 0, money: 50}
const canBuild = pos => canBuildProperty(BOARD, GROUPS, player, BOARD[pos])
for (const cell of BOARD) Object.assign(cell, {houses:0, mortgaged:false})
BOARD[1].owner = player.id
assert.equal(canBuild(1), false) // partial ownership
BOARD[3].owner = player.id
assert.equal(canBuild(5), false) // station
assert.equal(canBuild(1), true) // exact price
GROUPS.brown.houseCost = 51
assert.equal(canBuild(1), false)
GROUPS.brown.houseCost = 50
BOARD[1].mortgaged = true
assert.equal(canBuild(1), false)
assert.equal(canBuild(3), true) // existing rule checks only the target mortgage
BOARD[1].mortgaged = false
BOARD[1].houses = 1
assert.equal(canBuild(1), false)
assert.equal(canBuild(3), true)
BOARD[1].houses = BOARD[3].houses = 4
assert.equal(canBuild(1), true)
BOARD[1].houses = BOARD[3].houses = 5
assert.equal(canBuild(1), false)
console.log('PASS building eligibility, affordability, mortgages and hotel cap')
