"""Opt-in behaviour, no extra random draws, and non-blocking feedback."""
import socket
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import server, ROOT


def check(page,url):
    page.goto(url)
    page.click('#guest')
    page.click('#soloMode')
    page.click('#personalities button:first-child')
    page.click('#addBot')
    ev=page.evaluate
    assert ev('playerConfig.slice(1).every(p=>p.style===8)')
    page.click('#personalities button:first-child')
    assert ev('playerConfig.slice(1).every(p=>p.style===1)')
    page.click('#personalities button:last-child')
    page.click('#pathNext')
    assert ev("""()=>{
      togglePanel(true)
      const p=G.players[1], before=[rngGame.state(),rngBot.state()]
      if(p.style!==10)return false
      const budgets=[8,1,9].map(style=>budget5({...p,style,money:400},BOARD[26]))
      return budgets[0]<budgets[1]&&budgets[1]<budgets[2]&&
        JSON.stringify(before)===JSON.stringify([rngGame.state(),rngBot.state()])
    }""")
    ev('G.players[1].pos=30;landOn(G.players[1])')
    page.wait_for_selector('#eventCard')
    assert not page.is_visible('#rivalLine')
    ev("el('eventCard').click()")
    page.wait_for_selector('#rivalLine')
    assert ev("""()=>{
      const line=el('rivalLine'),text=line.textContent
      reactions.say(G.players[2],'lost')
      return text.includes(G.players[1].name)&&text===line.textContent&&line.scrollWidth<=line.clientWidth
    }""")
    ev("el('reactionCheck').click();reactions.say(G.players[1],'win')")
    assert not page.is_visible('#rivalLine')
    page.reload()
    assert ev('Settings.reactions===false')
    print('PASS personalities, budget, jail, cooldown, settings')


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=CHROMIUM)
        check(b.new_page(viewport=dict(width=360,height=740)),f'http://127.0.0.1:{port}')
        b.close()
