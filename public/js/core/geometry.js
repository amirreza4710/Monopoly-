'use strict'

function cellRC(pos){
  if (pos <= 10) return { r:10, c:10-pos };
  if (pos <= 20) return { r:20-pos, c:0 };
  if (pos <= 30) return { r:0, c:pos-20 };
  return { r:pos-30, c:10 };
}

if (typeof module !== 'undefined') module.exports = { cellRC }
