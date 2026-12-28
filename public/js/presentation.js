const TableUI = (() => {
  const media=matchMedia('(prefers-color-scheme: dark)')
  const icon=id=>`<svg class="glyph" aria-hidden="true"><use href="/assets/icons.svg#${id}"/></svg>`
  function theme(choice){
    document.documentElement.dataset.theme=choice==='auto'?(media.matches?'night':'light'):choice
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',
      getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
  }
  function progress(rolls){
    const count=rolls?((rolls-1)%36)+1:0
    return 'تاس متوازن · '+count.toLocaleString('fa-IR')+' از ۳۶'
  }
  function highlights(players,format,escape){
    const rows=[['income','بیشترین درآمد از اجاره'],['purchases','بیشترین خرید'],['doubles','بیشترین جفت']]
    return rows.map(([key,title])=>{
      const best=Math.max(...players.map(p=>p.stats[key]||0))
      if(!best)return ''
      const names=players.filter(p=>p.stats[key]===best).map(p=>escape(p.name)).join(' و ')
      return `<p>${title} · ${names} · ${format(best)}${key==='income'?' هزار تومان':''}</p>`
    }).join('')
  }
  const labels={"میدان آزادی":"م. آزادی","خیابان آزادی":"آزادی","خیابان ولیعصر":"ولیعصر","میدان انقلاب":"انقلاب"}
  const shortLabel=name=>labels[name]||name.replace(/^(بازار|برج) /,"")
  return {media,icon,theme,progress,highlights,shortLabel}
})()
