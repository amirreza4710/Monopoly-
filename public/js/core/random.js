'use strict'

// Each generator owns its state. Saves use the signed 32-bit cursor.
function mulberry32(a){
  function next(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  next.state=()=>a|0;return next;
}

// Fisher-Yates mutates the supplied array and consumes exactly n-1 draws.
function shuffleWith(arr, rng){
  for (let i=arr.length-1;i>0;i--){
    const j = Math.floor(rng()*(i+1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

if (typeof module !== 'undefined') module.exports = { mulberry32, shuffleWith }
