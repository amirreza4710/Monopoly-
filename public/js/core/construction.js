'use strict'

function canBuildProperty(board, groups, p, prop){
  if (prop.t !== 'prop') return false;
  if (prop.mortgaged) return false;
  if (prop.houses >= 5) return false;
  const group = board.filter(c => c.t === 'prop' && c.group === prop.group);
  if (!group.every(c => c.owner === p.id)) return false;
  const minH = Math.min(...group.map(c => c.houses));
  if (prop.houses > minH) return false;
  if (p.money < groups[prop.group].houseCost) return false;
  return true;
}

if (typeof module !== 'undefined') module.exports = { canBuildProperty }
