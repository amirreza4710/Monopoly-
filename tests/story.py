"""Verify actual payment, persisted highlights, downloadable and shareable PNG."""
import socket
import struct
from tempfile import TemporaryDirectory
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import server, ROOT


def check(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    ev=page.evaluate
    ev("""()=>{
      usePreset('solo');startGame();togglePanel(true)
      BOARD[39].owner=1;G.players[0].pos=39;landOn(G.players[0])
      saveGame();resumeGame(G.id)
      finishMatch('پایان دورها');render()
    }""")
    assert ev('matchReport.rent.amount===50&&matchReport.rent.pos===39')
    page.wait_for_selector('#board .story-preview:enabled',timeout=12000)
    with page.expect_download() as download:
        page.click('#board [onclick="Story.download()"]')
    data=download.value.path().read_bytes()
    assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1080,1350)
    assert ev("""async()=>{
      let file
      navigator.canShare=()=>true
      navigator.share=async data=>{file=data.files[0]}
      await Story.share()
      return file?.type==='image/png'&&file.size>5000
    }""")
    page.click('#board [onclick="replayMatch()"]')
    assert ev('!G.over&&!matchReport.rent')
    assert not errors,errors
    print('PASS rent, restore, PNG, Web Share payload, replay')
    return data


if __name__=='__main__':
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    with TemporaryDirectory(dir=ROOT.parent) as db,server(db,port),sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=CHROMIUM)
        check(b.new_page(viewport=dict(width=360,height=740)),f'http://127.0.0.1:{port}')
        b.close()
