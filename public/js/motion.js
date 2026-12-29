const Motion = (() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function delay(kind,speed,bot,timed,original){
    // Timed matches include animation time in the existing clock.
    if(timed)return original
    const base=kind==='roll'?(bot?300:520):(bot?80:150)
    return Math.round(base*speed/3)
  }
  function balance(element,delta){
    if(!element||!delta||reduced.matches)return
    element.animate([{transform:'translateY(4px)',opacity:.55},{transform:'translateY(0)',opacity:1}],
      {duration:250,easing:'ease-out'})
  }
  function step(tile,from,ms){
    if(reduced.matches||ms<45)return
    const piece=tile.querySelector('.active-token')
    const to=tile.getBoundingClientRect()
    piece?.animate([{transform:`translate(${from.x-to.x}px,${from.y-to.y}px)`},
      {transform:'translateY(-2px)',offset:.76},{transform:'none'}],
      {duration:Math.min(ms,135),easing:'ease-out'})
  }
  return {reduced,delay,balance,step}
})()
