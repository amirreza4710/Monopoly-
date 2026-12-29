import subprocess
"""Pilot form, opt-in aggregation and expiry, using a temporary database."""
import os, sqlite3, socket
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from support import CHROMIUM
from playwright.sync_api import sync_playwright
from rooms import ROOT, server

with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0))
    port=sock.getsockname()[1]
url=f'http://127.0.0.1:{port}'
with TemporaryDirectory(dir=ROOT.parent) as db, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROMIUM)
    p=browser.new_page(viewport={'width':360,'height':740})
    p.set_default_timeout(8000)
    with patch.dict(os.environ,PILOT_UNTIL='2099-01-01T00:00:00Z'),server(db,port):
        p.goto(url)
        assert not p.locator('.pilot-feedback').count()
        p.goto(url+'/?pilot=1')
        p.click('#guest')
        p.evaluate("usePreset('solo');startGame();togglePanel(true);finishMatch('پایان دورها');render()")
        p.click('#board [onclick="Pilot.open()"]')
        for key,value in dict(mode='solo',stage='finished',issue='none',again='yes').items():
            p.select_option(f'#pilotForm [name={key}]',value)
        assert p.evaluate("el('sheet5').scrollWidth<=el('sheet5').clientWidth")
        p.click('#pilotForm button')
        p.get_by_text('پاسخت ثبت شد.').wait_for()
        p.reload()
        assert p.evaluate("""async()=> (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({op:'pilot',mode:'solo',stage:'finished',again:'yes',issue:'none',name:'extra'})})).status""")==400
        with sqlite3.connect(next(Path(db).glob('pilot-*.sqlite'))) as conn:
            assert sorted(conn.execute('select * from pilot_counts'))==[('again','yes',1),('issue','none',1),('mode','solo',1),('stage','finished',1)]
        report=subprocess.check_output(["node",str(ROOT/"tools/pilot-report.cjs"),str(next(Path(db).glob("pilot-*.sqlite")))],text=True)
        assert "100.0" in report and "finished" in report
    with patch.dict(os.environ,PILOT_UNTIL='2020-01-01T00:00:00Z'),server(db,port):
        p.goto(url+'/?pilot=1')
        assert not p.locator('.pilot-feedback').count()
        assert p.evaluate("""async()=> (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"pilot"}'})).status""")==404
    browser.close()
print('PASS pilot choices, storage, expiry and default UI')
