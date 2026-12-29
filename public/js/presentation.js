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

// Inline vector catalogue. The existing presentation bundle is served offline and online.
const Landmarks = (() => {
  const ink='#112f49', deep='#0a2239', sea='#147d81', jade='#42c1b1', sky='#91d4cc',
        stone='#ffe8b6', sand='#dfa465', clay='#b45938', brass='#f6bb54', white='#fff7df'
  const path=(d,f)=>`<path fill="${f}" d="${d}"/>`
  const line=(d,s=stone,w=1)=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`
  const dot=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
  const at=(x,y,s,art)=>`<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const star=(x,y,s,f=brass)=>at(x,y,s,path('M0-9 3-4 7-6 5-2 10 0 5 2 7 6 3 4 0 9-3 4-7 6-5 2-10 0-5-2-7-6-3-4Z',f))
  const arch=(x,y,w,h,f=ink)=>path(`M${x} ${y+h}V${y+h*.52}Q${x} ${y+h*.22} ${x+w/2} ${y}Q${x+w} ${y+h*.22} ${x+w} ${y+h*.52}V${y+h}Z`,f)
  function arcade(x,y,n,w,h,f=sand){
    return rect(x,y,w*n,h,f)+rect(x-2,y-3,w*n+4,3,stone)+repeat(n,i=>arch(x+i*w+2,y+3,w-4,h-3,clay)+arch(x+i*w+3,y+5,w-6,h-5))
  }
  const water=rect(0,86,300,18,sea)+path('M49 86H260L201 96H84Z','#17616d')+line('M0 90h53m13 3h17m-66 5h71m17-9h35m32 5h28m12-5h77m-35 8h31',sky)
  const pool=path('M130 86h40l43 18H87Z',stone)+path('M134 86h32l33 18h-98Z',sea)+line('M129 96h40m-28-5h15m-38 10h39',sky)
  const cypress=path('M-1 0v-9Q-15-11 0-55Q15-11 1-9V0Z',deep)+path('M0-10Q13-14 0-55Z',sea)+line('M0-3v-32m0 13 4-6M0-17l-4-5',jade,.8)
  const palm=path('M-3 0 0-35 3 0M0-32Q-11-38-17-22Q-13-43 0-36Q-7-48-22-40Q-9-53 0-40Q0-50 8-54L4-39Q17-49 25-37Q10-42 3-34Q21-38 18-18Q13-32 0-32',deep)
  const trees=(xs,shape=cypress)=>xs.map((x,i)=>at(x,86,1-(i%3)*.16,shape)).join('')
  const windows=(x,y,n,dx,w=6,h=11,f=ink)=>repeat(n,i=>rect(x+i*dx,y,w,h,f,1))
  const clock=dot(0,0,8,ink)+dot(0,0,6,white)+line('M0-4V0L3 2',clay,1.6)
  const dome=(color=brass,shade=clay)=>line('M0-45v16',brass,1.6)+dot(0,-41,2,brass)+path('M-24 0C-34-20-7-28 0-36C7-28 34-20 24 0Z',color)+path('M0-36C9-26 34-19 24 0H12Q20-18 0-36',shade)+line('M-19-6Q-20-19-4-29',white,1.6)+rect(-26,-3,52,4,stone)+rect(-23,1,46,7,sea)+windows(-19,2,7,6,2,5,brass)
  const minaret=rect(-4,-55,8,55,sand)+rect(-4,-55,3,55,stone)+rect(-6,-53,12,4,sea)+rect(-6,-58,12,2,brass)+arch(-4,-67,8,9,brass)+line('M0-67v-6M-4-36h8M-4-32h8',brass,1.4)
  function portal(x,y,w,h,f=sea){
    return rect(x,y,w,h,f)+rect(x-2,y-3,w+4,3,stone)+arch(x+4,y+4,w-8,h-4,brass)+arch(x+6,y+7,w-12,h-7,ink)+arch(x+10,y+14,w-20,h-14,deep)+star(x+w/2,y+14,.4)
  }
  const pavilion=arcade(60,61,10,18,25)+arcade(106,42,4,22,20,stone)+portal(129,30,42,56,clay)
  const azadi=path('M-56 0Q-17-24-16-70L0-74 16-70Q17-24 56 0H28Q24-26 0-39Q-24-26-28 0Z',stone)+path('M0-74 16-70Q17-24 56 0H43Q13-28 10-71ZM-28 0Q-26-26 0-39Q-33-30-36 0Z',sand)+path('M-24-6Q-16-46 0-54Q16-46 24-6Q17-30 0-39Q-17-30-24-6',sea)+line('M-10-66H10M-10-62H10M-10-58H10M-13-67Q-14-25-47-2M13-67Q14-25 47-2',clay,1.2)
  const plane=path('M-30 0 -39-10 -34-11 -23-4 -4-5 -15-20 -9-21 10-6 29-6Q42-3 40 0L12 1 -6 12 -13 12 -6 1Z','var(--plane,#fff7df)')+line('M-22-2H24',clay,2)
  const tower=path('M-5 0-3-39H3L5 0Z',stone)+path('M-5-36-11-46H11L5-36Z',jade)+rect(-12,-48,24,3,ink)+line('M0-48v-12',brass,2)
  const badgir=rect(-11,-63,22,63,sand)+rect(-13,-65,26,4,stone)+windows(-8,-58,4,4.5,3,28)+rect(-12,-28,24,4,clay)+path('M11-63 18-59V0H11Z',clay)
  const facades={
    tajrish:()=>at(180,52,1,dome(jade,sea))+at(217,85,.8,minaret)+arcade(36,61,12,19,25)+portal(97,38,52,48,clay)+repeat(4,i=>rect(48+i*49,66,30,5,i%2?jade:brass))+trees([24,274]),
    vakil:()=>repeat(7,i=>dot(60+30*i,58,16,sand))+arcade(45,56,7,30,30,clay)+portal(119,25,62,61,sand)+line('M122 28h56v55M122 28v55',sea,3)+trees([29,270]),
    railway:()=>rect(32,58,236,28,sand)+windows(39,64,22,10,5,13)+rect(85,37,130,49,stone)+windows(93,42,12,10,5,30)+rect(80,34,140,4,clay)+rect(76,70,148,4,ink)+windows(89,74,7,18,13,12)+at(150,55,1.32,clock),
    fin:()=>trees([45,62,78,254,235,220])+arcade(76,62,8,19,24)+rect(111,34,78,51,clay)+arcade(115,37,5,14,20)+portal(128,49,44,37)+rect(106,29,88,5,stone)+pool+line('M150 96V77m0 11q-10-12-14 0m14 0q10-12 14 0',sky,2),
    yazd:()=>at(96,86,.92,badgir)+at(190,86,1.22,badgir)+at(228,86,.77,badgir)+path('M115 69Q143 32 171 69Z',sand)+arcade(45,68,12,18,18)+portal(122,59,42,27,clay)+trees([30,276]),
    avicenna:()=>rect(73,71,154,15,sand)+windows(80,74,14,10,6,12)+path('M115 69 138 13 162 13 185 69Z',ink)+repeat(7,i=>line(`M${138+4*i} 15L${115+11.7*i} 69`,stone,3.5))+path('M132 16 150 4 168 16Z',sand)+rect(108,67,84,5,stone)+trees([55,242]),
    persepolis:()=>repeat(5,i=>rect(48+i*5,86-i*3,204-i*10,3,i%2?stone:sand))+[88,124,176,212].map((x,i)=>at(x,73,i===1 ? .76 : 1,rect(-4,-49,8,49,stone)+rect(1,-49,3,49,sand)+rect(-8,-5,16,5,clay)+path('M-5-48-12-55-12-62-6-59-4-55H4L6-59 12-62 12-55 5-48Z',clay)+rect(-9,-51,18,3,clay))).join('')+line('M67 16h42m46 0h76',ink,4),
    power:()=>[75,150,225].map((x,i)=>at(x,86,i===1?1:.7,line('M-21 0 0-76 21 0M-15-17 10-36H-10L15-17H-15L21 0M-21 0 15-17M-27-50H27M-20-63H20',stone,2.4))).join('')+line('M0 49Q80 74 123 36Q212 72 300 45M0 38Q87 61 130 23Q208 58 300 36',ink,1.7)+path('M160 32 138 55H150L143 74 169 48H156Z',brass),
    rasht:()=>rect(51,50,198,36,white)+windows(60,55,15,12,7,25)+rect(47,65,206,3,sand)+path('M40 50 65 37H235L260 50Z',clay)+rect(132,21,36,65,stone)+arcade(129,59,3,14,27,white)+at(150,34,1.2,clock)+path('M126 21 150 5 174 21Z',clay)+trees([34,266]),
    asef:()=>arcade(56,57,10,19,29)+rect(107,33,86,52,stone)+path('M102 32Q150 2 198 32Z',sand)+repeat(5,i=>arch(113+i*15,38,13,43,ink)+windows(115+i*15,53,3,3.4,2,22,i%2?jade:clay))+line('M111 59h78m-78 9h78',brass)+pool+trees([44,257]),
    mehrabad:()=>rect(37,60,206,26,stone)+windows(43,66,20,10,7,13)+rect(26,57,221,5,clay)+at(224,86,1.07,tower)+at(113,32,1,plane),
    bridge:()=>arcade(-3,50,17,18,23,sand)+arcade(-3,72,17,18,14,clay)+repeat(3,i=>portal(35+i*100,37,30,49,clay))+water+repeat(17,i=>path(`M${i*18} 86h12l-6 9Z`,'#124659')),
    ganjali:()=>arcade(43,58,12,18,28,sand)+portal(122,26,56,60,clay)+rect(125,29,50,5,jade)+arch(134,49,32,37,sea)+arch(139,57,22,29,deep)+pool+trees([32,267]),
    qom:()=>at(149,44,.94,dome())+at(88,86,.82,minaret)+at(212,86,.82,minaret)+arcade(47,63,12,17,23)+portal(127,47,46,39)+at(119,86,.8,minaret)+at(181,86,.8,minaret)+pool,
    blue:()=>at(150,54,1.23,dome(sea,ink))+arcade(65,55,10,17,31,clay)+portal(114,26,72,60,'#25628d')+line('M118 84V27H182V84',jade,3)+repeat(7,i=>star(124+i*8.7,32,.31,sky))+trees([55,245]),
    bostan:()=>path('M13 86 46 36 92 24 119 36 172 13 228 28 287 86Z',sand)+path('M13 86 87 38 114 46 174 25 156 86Z',clay)+rect(141,27,67,59,stone)+arch(146,30,57,56,ink)+arch(84,51,45,35,ink)+line('M148 58h52M152 62h44',sand,3)+repeat(3,i=>dot(161+13*i,44,3,brass)+rect(158+13*i,47,6,10,sand))+path('M156 74l6-7 6 4h16l7-4-3 11-8-3h-14l-6 4Z',stone)+water,
    whiteBridge:()=>line('M0 69H300M20 69Q77-33 135 69M165 69Q223-33 280 69',white,4)+line('M14 69Q77-41 141 69M159 69Q223-41 286 69',stone,1.5)+repeat(2,j=>repeat(9,i=>rect(31+i*11.6+j*145,69-51*(1-((i-4)/5)**2),1,51*(1-((i-4)/5)**2),white)))+rect(136,69,28,18,sand)+water,
    ika:()=>rect(65,62,197,24,sea)+windows(72,63,19,10,2,22,sky)+path('M44 51Q114 67 178 44Q226 33 279 53L258 60H62Z',white)+at(54,86,.94,tower)+at(192,23,.86,plane),
    mashhad:()=>at(129,54,1.18,dome())+at(79,86,1,minaret)+at(222,86,.93,minaret)+arcade(39,65,13,17,21)+portal(169,39,44,47,sea)+path('M129 7V0l16 4-16 4',jade)+pool,
    bushehr:()=>rect(76,35,121,51,white)+rect(193,49,43,37,stone)+windows(84,40,8,14,9,39,sea)+windows(199,54,3,11,6,23)+repeat(2,i=>rect(68,55+i*20,136,4,clay)+windows(71,48+i*20,22,6,2,7,clay))+rect(69,30,136,6,sand)+trees([49,254],palm)+water,
    reservoir:()=>at(82,86,.8,badgir)+at(218,86,.8,badgir)+path('M90 86Q150-16 210 86Z',sand)+path('M150 35Q180 54 187 86H210Q174 34 150 35',clay)+portal(129,55,42,31)+pool+path('M150 40q-16 19 0 19q16 0 0-19',jade),
    palace:()=>rect(63,44,174,42,white)+windows(72,49,13,12,7,31,sea)+path('M52 44 78 30H222L248 44Z',clay)+rect(104,39,92,45,stone)+windows(112,43,6,14,7,36,ink)+rect(99,57,102,4,white)+path('M99 39 150 20 201 39Z',clay)+trees([25,48,254,278]),
    valiasr:()=>rect(80,46,140,40,sand)+windows(83,50,12,11.6,7,32,clay)+repeat(11,i=>line(`M${84+i*12} 80q0-28 12-33M${96+i*12} 80q0-28-12-33`,stone,2))+rect(73,41,154,6,sea)+[45,69,231,255].map(x=>rect(x-3,41,6,45,ink)+dot(x,37,21,sea)+dot(x-7,25,12,jade)).join(''),
    enghelab:()=>repeat(2,i=>at(104+i*92,86,1,path('M-39 0Q-45-54-22-62Q0-65 0-34Q1-69 25-62Q43-57 40 0H32Q27-76 4-21H-4Q-28-75-32 0Z',stone)+path('M-4-21Q-10-50-22-62Q-3-61 0-34Q1-61 25-62Q9-52 4-21Z',sand)))+path('M116 77Q136 73 150 82Q165 73 184 77V90Q164 86 150 95Q136 86 116 90Z',white)+line('M150 81v13',clay,2),
    avenue:()=>at(150,70,.59,azadi)+path('M133 70H167L268 104H32Z',ink)+line('M144 75l-32 29M161 77l32 27',stone,2)+trees([29,59,86,273,239,214])+rect(84,60,35,30,clay,5)+rect(88,64,27,12,sky,2)+dot(91,83,2,white)+dot(112,83,2,white),
    port:()=>repeat(2,i=>at(70+i*150,86,1,line('M-16 0-8-51H34M-8-51 4-70 34-51M-8-51 13 0M30-51v20',clay,3)))+path('M72 70H236L214 88H87Z',deep)+rect(100,46,28,24,white)+windows(104,50,3,7,4,5)+repeat(6,i=>rect(132+i%3*28,44+Math.floor(i/3)*13,26,12,[clay,sea,brass][i%3]))+water,
    freedom:()=>trees([36,57,266,240])+at(150,86,1.04,azadi)+pool,
    milad:()=>path('M134 86 145 42H155L166 86Z',stone)+path('M150 86V42H155L166 86Z',sand)+line('M150 33V3',stone,2)+path('M131 29 144 21H156L169 29 159 48H141Z',sand)+path('M130 30H170L166 39H134Z',sea)+windows(135,30,7,4.5,1,9,sky)+rect(129,28,42,3,stone)+rect(135,39,30,3,stone)+rect(139,46,22,3,clay)+trees([63,81,230])
  }

  // Board positions are stable across local games, saves and remote snapshots.
  const places={
    1:['tajrish','بازار تجریش و گنبد امامزاده صالح'],3:['vakil','طاق‌های بازار وکیل'],
    5:['railway','ایستگاه راه‌آهن تهران'],6:['fin','باغ فین'],8:['yazd','بادگیرهای یزد'],
    9:['avicenna','آرامگاه بوعلی سینا'],11:['persepolis','تخت جمشید'],12:['power','دکل‌های برق'],
    13:['rasht','برج ساعت شهرداری رشت'],14:['asef','ارسی عمارت آصف'],15:['mehrabad','برج مراقبت مهرآباد'],
    16:['bridge','سی‌وسه‌پل'],18:['ganjali','میدان گنجعلی‌خان'],19:['qom','حرم حضرت معصومه'],
    21:['blue','مسجد کبود'],23:['bostan','طاق‌بستان'],24:['whiteBridge','پل سفید اهواز'],
    25:['ika','فرودگاه امام خمینی'],26:['mashhad','حرم امام رضا (ع)'],27:['bushehr','شناشیرهای بوشهر'],
    28:['reservoir','آب‌انبار'],29:['palace','کاخ موزهٔ گرگان'],31:['valiasr','تئاتر شهر و چنارهای ولیعصر'],
    32:['enghelab','سردر دانشگاه تهران'],34:['avenue','خیابان آزادی'],35:['port','بندر شهید رجایی'],
    37:['freedom','برج آزادی'],39:['milad','برج میلاد']
  }
  const horizon=rect(0,0,300,104,'var(--art-sky,#173c56)')+
    dot(48,32,22,'#ffd78626')+dot(48,32,17,brass)+
    line('M6 25h24m25-5h36m125 4h63m-72 5h36m-148-14h16',stone,.8)+
    star(196,13,.46)+star(267,36,.35,white)+star(25,10,.34,white)+
    path('M0 46 24 34 57 57 106 31 165 64 229 40 246 49 283 28 300 38V86H0Z','#519599')+
    path('M0 68 41 51 84 64 160 43 221 62 284 44 300 52V86H0Z',sea)+
    path('M0 66 54 75 121 55 196 74 300 60V86H0Z',ink)+
    rect(0,86,300,18,deep)+line('M0 86H300M15 93H95M200 93H282M38 99H70M239 99H252',sand)
  const cache=new Map()
  function scene(pos){
    if(!places[pos])return ''
    // An optional third field can point at a served WebP instead of a vector.
    const [id,label,src]=places[pos]
    if(src)return `<img class="landmark" data-landmark="${id}" alt="${label}" src="${src}">`
    if(!cache.has(id)){
      const art=facades[id]()
      cache.set(id,`<svg class="landmark" data-landmark="${id}" viewBox="0 0 300 104" role="img" aria-label="${label}">${horizon}${art}</svg>`)
    }
    return cache.get(id)
  }

  // Enamel seals. All motifs use the centre of the medallion as their origin.
  const coin=dot(0,0,22,clay)+dot(0,-2,22,brass)+dot(0,-2,18,stone)+dot(0,-2,16,sand)+star(0,-2,1.5,white)+dot(0,-2,5,clay)
  const badge=art=>at(19,17,.55,art)
  const key=dot(-13,-12,14,brass)+dot(-13,-12,7,ink)+line('M-4-3 21 22m-8-8 7-7m0 14 7-7',brass,7)
  const bars=rect(-28,-27,56,54,deep,5)+windows(-24,-25,5,11,4,50,sand)+rect(-29,-24,58,5,stone)+rect(-29,19,58,5,stone)
  const lock=line('M-13 0V-10a13 13 0 0 1 26 0V0',stone,6)+rect(-21,-5,42,31,brass,5)+dot(0,7,5,deep)+rect(-2,8,4,10,deep)
  const car=path('M-27 1-18-18H18L27 1V20H-27Z',sand)+path('M-18-2-13-13H13L18-2Z',ink)+rect(-28,0,56,16,stone,4)+dot(-19,8,4,clay)+dot(19,8,4,clay)+rect(-9,6,18,5,ink)
  const wrench=path('M-24 17 6-10Q3-26 21-26L12-16 18-10 28-20Q30-3 14-3L-14 25Q-26 30-24 17Z',brass)+dot(-17,20,3,ink)
  const cross=line('M0-15V15M-15 0H15',white,12)
  const house=rect(-19,-7,38,30,stone)+rect(-6,3,12,20,sea)+path('M-29-5 0-28 29-5Z',brass)
  const bank=path('M-30-11 0-28 30-11Z',stone)+windows(-23,-8,4,13,7,26,sand)+rect(-28,18,56,6,stone)
  const flag=line('M-16 26V-29M-26 26H-6',stone,4)+path('M-14-27Q-6-32 5-26T25-26V-2Q15 4 5-2T-14-2Z',jade)+star(6,-14,.84,white)
  const bolt=path('M4-29-18 3H-4L-10 28 19-7H5L14-29Z',brass)
  const services=at(-12,0,.87,bolt)+path('M17-16Q-8 20 17 22Q41 19 17-16Z',sky)
  const times=n=>rect(-21,8,42,22,clay,7)+`<text x="0" y="25" text-anchor="middle" direction="ltr" fill="${white}" font-family="Vazirmatn" font-size="19" font-weight="900">${n}×</text>`
  const back=n=>repeat(n,i=>at((i-(n-1)/2)*19,0,1,path('M9-21-10 0 9 21V8L2 0 9-8Z',i?stone:brass)))
  const dice=rect(-19,-19,38,38,stone,6)+dot(-10,-10,4,ink)+dot(0,0,4,ink)+dot(10,10,4,ink)
  const scales=line('M0-28V24M-14 24H14M-22-16H22',brass,4)+[-18,18].map(x=>at(x,0,1,line('M-11 6 0-16 11 6')+path('M-13 5H13Q0 27-13 5',stone))).join('')
  const prize=path('M-18-24H18Q18 5 4 9V18H14V24H-14V18H-4V9Q-18 5-18-24Z',brass)+line('M-17-18H-27Q-27-2-10 0M17-18H27Q27-2 10 0',stone,4)+star(0,-11,1,clay)
  const park=at(-14,22,.84,cypress)+at(10,22,1,cypress)+line('M-27 22H27M-14 10V-3M10 14V-10',jade,3)
  const symbols={
    c1:at(-54,-24,.36,facades.valiasr())+badge(star(0,0,2)),
    c2:at(-25,15,.78,dome(jade,sea))+arcade(-27,0,3,18,20),
    c3:car+badge(dot(0,0,23,clay)+line('M0-14V3M0 12v1',white,6)),
    c4:at(0,12,.86,dome())+at(-21,19,.52,minaret)+badge(coin),
    c5:bars+at(0,4,.84,lock),c6:coin+star(-22,-22,1,jade)+star(23,13,.8,sky),
    c7:car+badge(wrench),c8:at(0,4,.8,plane),c9:services,c10:bank+badge(coin),
    c11:back(3),c12:arcade(-30,-12,5,12,22)+line('M-25 15H25M-13 21H13',jade,3),
    c13:flag+badge(coin),c14:at(0,-10,.7,coin)+line('M-6 8-21 22m0-12v12h12M6 8 21 22m0-12v12H9',sky,4),
    c15:house+badge(wrench),c16:key,c17:at(0,-5,.8,plane)+times('۲'),c18:at(0,-9,.83,services)+times('۱۰'),
    c19:at(0,20,.55,azadi),
    k1:rect(-26,-14,52,34,sand,5)+rect(-26,-4,52,5,clay)+at(0,3,.7,lock)+badge(coin),
    k2:rect(-27,-19,54,42,clay,6)+line('M-10-19V-26H10V-19',stone,4)+cross,
    k3:windows(-24,3,3,17,12,20,jade)+line('M-25-2-9-15 2-8 23-26M10-26H23V-13',brass,4),
    k4:prize,k5:car+badge(dot(0,0,24,clay)+rect(-16,-4,32,8,white)),
    k6:repeat(7,i=>line(`M0 15Q${i*7-21} 2 ${i*8-24} ${Math.abs(i-3)*4-27}`,i%2?jade:sky,5))+path('M-27 6H27Q21 25 0 24Q-21 25-27 6',brass),
    k7:rect(-18,-6,36,23,sand,6)+path('M-33-10 0-26 33-10 0 4Z',stone)+line('M27-10V17',brass,3),
    k8:lock,k9:path('M0 24C-59-14-16-37 0-15C16-37 59-14 0 24',stone)+star(0,-3,1.3,clay),
    k10:at(0,3,.8,plane),k11:services,k12:back(2),k13:flag+badge(coin),k14:prize+badge(coin),
    k15:key,k16:at(0,-5,.8,plane)+times('۲'),k17:at(0,-9,.83,services)+times('۱۰'),
    pass:flag+line('M-6 17H25L17 9M25 17L17 25',brass,4),go:flag,backStart:flag+badge(back(2)),
    tax:scales,luxury:scales+badge(star(0,0,2.5,sky)),visit:bars,gotojail:bars+badge(lock),
    triple:at(0,-13,.66,dice)+at(-15,13,.66,dice)+at(15,13,.66,dice),
    doubles:at(-12,-10,.8,dice)+at(12,10,.8,dice),stay:bars+badge(dice),
    fee:key+badge(coin),free:key+star(17,-15,1.2,jade),park,pot:park+badge(coin),
    chest:rect(-27,-17,54,37,sand,6)+rect(-27,-6,54,5,clay)+at(0,3,.65,lock),
    noDraw:rect(-17,-24,34,48,stone,5)+star(0,0,1.5,sea),rent:house+badge(coin)
  }
  const destinations={
    5:rect(-20,-26,40,44,stone,7)+rect(-15,-18,30,16,sea,3)+dot(-11,9,4,ink)+dot(11,9,4,ink)+line('M-12 18-19 27M12 18 19 27',brass,4),
    35:path('M-32 1H32L21 18H-19Z',stone)+rect(-22,-14,35,14,brass)+rect(-18,-24,9,10,sand)+line('M-23 24H22',jade,3),
    12:bolt,28:path('M0-30Q-39 26 0 26Q39 26 0-30Z',sky)+line('M-11 5Q-13 15-3 16',white,3)
  }
  function event({kind,card,pos,amount}){
    const id=kind==='card'?card:kind==='tax'&&pos===38?'luxury':kind==='park'&&amount!==undefined?'pot':kind
    if(!Object.hasOwn(symbols,id))return ''
    let motif=symbols[id]
    if(destinations[pos]){
      if(['c8','c9','k10','k11'].includes(id))motif=destinations[pos]
      if(['c17','c18','k16','k17'].includes(id)){
        motif=at(0,-8,.79,destinations[pos])+times(pos===5||pos===35?'۲':'۱۰')
      }
      if(kind==='rent')motif=destinations[pos]+badge(coin)
    }
    const rim=id.startsWith('k')?jade:brass
    return `<svg class="event-hero" data-seal="${id}" aria-hidden="true" viewBox="-50 -50 100 100">
      ${dot(0,0,49,rim)+dot(0,0,47,deep)+star(0,0,4.6,'var(--enamel)')+dot(0,0,35,'var(--enamel)')}
      ${repeat(12,i=>`<g transform="rotate(${30*i})">${star(0,-42,.39,rim)}</g>`)}
      ${motif}</svg>`
  }
  function tile(pos,type){
    const kind={go:'go',chance:'noDraw',cc:'chest',tax:'tax',jail:'visit',gotojail:'gotojail',parking:'park'}[type]
    return event({kind,card:undefined,pos,amount:undefined})
  }
  return {scene,event,tile}
})()
