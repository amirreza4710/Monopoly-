from support import CHROMIUM
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=CHROMIUM,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':360,'height':740})
 page.on('pageerror',lambda e:print('JS error',e))
 page.set_default_timeout(12000)
 calls=[]
 def handle(route):
  path=route.request.url.split('/',3)[-1].split('#')[0]
  if path=='api':
   d=route.request.post_data_json
   calls.append(d)
   route.fulfill(json={'me':{'name':'آزمایش'},'list':{'rooms':[]},'join':{'code':d.get('code'),'names':['آزمایش'],'seat':0,'host':True,'cap':4,'version':1},'poll':{'same':True}}[d['op']])
  elif path in ('','online.js','launch.js','online.css') or path.startswith(('js/','styles/','assets/')):
   route.fulfill(path='public/' + (path or 'index.html'))
  else:route.abort()
 page.route('**/*',handle)
 page.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}});Object.defineProperty(navigator,'share',{value:undefined,configurable:true,writable:true})""")
 page.goto('https://monopoly.gerdoo.app/#invite=abc1234567')
 page.click('#onlineBtn')
 field=page.locator('input[name=code]')
 assert field.input_value()=='ABC1234567' and len(calls)==3
 join=page.locator('.net form button')
 field.fill('XYZ1234567')
 join.click()
 assert len(calls)==3 and page.inner_text('#netError')
 page.evaluate("location.hash='invite=def1234567'")
 page.wait_for_function("document.querySelector('input[name=code]').value==='DEF1234567'")
 assert not page.inner_text('#netError') and len(calls)==3
 field.fill('https://example.org/#invite=ABC1234567')
 join.click()
 assert len(calls)==3 and page.inner_text('#netError')
 assert page.evaluate("parseInvite(' abc ۱۲۳۴۵۶۷ ')")=='ABC1234567'
 field.fill('https://monopoly.gerdoo.app/#invite=abc۱۲۳۴۵۶۷')
 join.click()
 page.wait_for_selector('#inviteCode')
 assert calls[3]['code']=='ABC1234567' and '#' not in page.url
 page.get_by_text('کپی لینک',exact=True).click()
 assert page.evaluate('window.copied')=='https://monopoly.gerdoo.app/#invite=ABC1234567'
 link=page.evaluate('window.copied')
 share=page.locator('#shareRoom')
 share.click()
 message=page.evaluate('window.copied')
 assert message.endswith(link) and 'کد دعوت اتاق: ABC1234567' in message
 page.evaluate('() => {navigator.clipboard.writeText=async()=>{throw Error()}}')
 share.click()
 assert page.input_value('#inviteManual')==message
 page.get_by_text('کپی کد دعوت',exact=True).click()
 assert page.input_value('#inviteManual')=='ABC1234567'
 assert page.evaluate('el("sheet5").scrollWidth<=el("sheet5").clientWidth')
 page.evaluate('() => {navigator.share=async data=>{window.shared=data}}')
 share.click()
 data=page.evaluate('window.shared')
 assert data['url']==link and 'ABC1234567' in data['text']
 page.evaluate('() => {navigator.share=async()=>{throw new DOMException("cancel","AbortError")}}')
 share.click()
 assert page.is_hidden('#inviteManual') and not page.inner_text('#inviteStatus')
 print('PASS')
 browser.close()
