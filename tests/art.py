"""Exercise the illustrated UI in Chromium with an isolated match."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import ROOT, server


def catalogue(page):
    assert page.evaluate("""()=>{
      const deeds=BOARD.flatMap((c,i)=>c.price?[Landmarks.scene(i)]:[])
      const cards=[...CHANCE,...CC].map(c=>Landmarks.event({kind:'card',card:c.id}))
      const tiles=BOARD.flatMap((c,i)=>c.price?[]:[Landmarks.tile(i,c.t)])
      const notices='pass go backStart tax visit gotojail triple doubles stay fee free park noDraw rent'.split(' ')
      const seals=notices.map(kind=>Landmarks.event({kind}))
      const drawings=[...deeds,...tiles,...cards,...seals]
      const test=document.createElement('div')
      test.innerHTML=drawings.join('')
      return drawings.every(s=>s.startsWith('<svg')&&!/undefined|NaN/.test(s)) &&
        test.querySelectorAll('svg').length===drawings.length &&
        new Set([...test.children].slice(0,28).map(s=>s.innerHTML)).size===28 &&
        new Set([...test.children].slice(40,76).map(s=>s.innerHTML)).size===36 &&
        new Set(deeds).size===28 && new Set(cards).size===36 && tiles.length===12 &&
        Landmarks.event({kind:'tax',pos:4})!==Landmarks.event({kind:'tax',pos:38})
    }""")


def layout(page, theme, three):
    ev=page.evaluate
    ev("""([theme,three])=>{
      Settings.setTheme(theme)
      if(view3D!==three)toggle3D()
      onCellClick(26)
    }""",[theme,three])
    if three:
        page.wait_for_selector('#gl3d:visible')
        ev('cancelAnimationFrame(gl.frame);gl.renderer.render(gl.scene,gl.camera)')
    assert ev("""()=>{
      const d=document.querySelector((view3D?'#card3d':'#board')+' .deed')
      const r=d.querySelector('.landmark').getBoundingClientRect()
      return el('app').classList.contains('panel-hidden') && r.width>140 && r.height>40 &&
        d.innerText.includes('مشهد') && d.innerText.includes('۲۶۰') &&
        d.scrollWidth<=d.clientWidth+1 && d.querySelector('.deed-progress').children.length===3
    }""")
    ev("""()=>{
      closeCard()
      const p=G.players[0];p.pos=16;landOn(p);render();focusLanding(p)
      boardEvents.add({player:0,pos:7,kind:'card',card:'c6',amount:200})
    }""")
    page.wait_for_selector('#eventCard .event-hero')
    page.wait_for_timeout(260)
    assert ev("""()=>{
      const d=document.querySelector((view3D?'#card3d':'#focusBuy')+' .deed')
      const seal=document.querySelector('#eventCard .event-hero')
      const visible=n=>{
        const r=n.getBoundingClientRect()
        return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth &&
          n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }
      return visible(seal) && seal.dataset.seal==='c6' &&
        visible(d.querySelector('.landmark')) &&
        visible(d.querySelector('.buy')) && visible(d.querySelector('.sec'))
    }"""),(page.viewport_size,theme,three)
    ev("""()=>{
      boardEvents.reset();resetFocus();G.pending=null;G.card=null;render()
    }""")
    print('PASS',page.viewport_size['width'],theme,'3D' if three else '2D')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROMIUM,args=['--enable-unsafe-swiftshader'])
        errors=[]
        for w,h in [(360,740),(390,844),(430,932),(1280,800)]:
            page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{port}/')
            page.evaluate("usePreset('solo');Settings.setSpeed(5);startGame();togglePanel(true)")
            catalogue(page)
            for three in [False,True]:
                for theme in ['light','night']:
                    layout(page,theme,three)
            page.close()
        browser.close()
        assert not errors,errors
