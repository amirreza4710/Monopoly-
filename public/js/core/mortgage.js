'use strict'

function redeemCost(cell) {
  return Math.ceil(cell.price * 55 / 100)
}

if (typeof module !== 'undefined') module.exports = { redeemCost }
