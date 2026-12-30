'use strict'

function rentFor(board, cell, dice, rentMult, extra=1){
  if (cell.mortgaged) return 0;
  let base = 0;
  if (cell.t === 'prop'){
    if (cell.houses > 0) base = cell.rent[cell.houses];
    else {
      const group = board.filter(c => c.t === 'prop' && c.group === cell.group);
      const owned = group.filter(c => c.owner === cell.owner).length;
      base = owned === group.length ? cell.rent[0]*2 : cell.rent[0];
    }
  } else if (cell.t === 'rr'){
    const owned = board.filter(c => c.t === 'rr' && c.owner === cell.owner).length;
    base = [0,25,50,100,200][owned];
  } else if (cell.t === 'utility'){
    const owned = board.filter(c => c.t === 'utility' && c.owner === cell.owner).length;
    const sum = dice ? dice[0]+dice[1] : 7;
    base = (owned === 2 ? 10 : 4) * sum;
  }
  return Math.round(base * rentMult * extra);
}

if (typeof module !== 'undefined') module.exports = { rentFor }
