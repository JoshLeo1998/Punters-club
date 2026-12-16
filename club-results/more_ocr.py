from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
im=Image.new('RGB',(800,440),'white')
ImageDraw.Draw(im).multiline_text((40,30),'Settled\nStake $25.00\nReturn $85.00\nStake $75.00\nLost',font=ImageFont.truetype('DejaVuSans.ttf',48),fill='black',spacing=18)
im.save('sample.png')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.on('pageerror',lambda e:print(e))
 def route(r):
  f=Path('/tmp/ocr/'+r.request.url.split('/')[-1])
  if 'tesseract.min.js' in r.request.url:f=Path('/tmp/ocr.js')
  print(f)
  r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'},content_type='application/javascript' if f.suffix=='.js' else 'application/octet-stream')
 t.route('https://cdn.jsdelivr.net/**',route)
 t.goto(Path('Portal.html').resolve().as_uri())
 t.set_default_timeout(12000)
 print(t.locator('#status').inner_text(),t.locator('#t-bets tbody tr').count());t.click('#openResults')
 assert t.locator('#entries input').first.input_value()=='100.00'
 for tab,amount in [('Joker','25.00'),('Quaddie','50.00')]:
  t.get_by_role('button',name=tab,exact=True).click()
  t.select_option('#pick',index=1)
  assert t.locator('#entries input').first.input_value()==amount
  assert t.locator('#clubDialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
 t.get_by_role('button',name='Weekly',exact=True).click()
 t.locator('#files').set_input_files('sample.png')
 t.wait_for_function("document.querySelector('#clubControls').shadowRoot.querySelector('#msg').textContent.includes('Check the extracted')")
 print(t.locator('#total').inner_text())
 assert '−$15.00' in t.locator('#total').inner_text()

 t.locator('#files').set_input_files('sample.png')
 t.get_by_text('Duplicate image skipped.').wait_for()
 assert t.locator('#entries .slip').count()==2
 pending=Image.new('RGB',(800,440),'white')
 ImageDraw.Draw(pending).multiline_text((40,30),'Pending\nStake $100.00\nPotential return $180.00',font=ImageFont.truetype('DejaVuSans.ttf',48),fill='black',spacing=18)
 from io import BytesIO
 buf=BytesIO();pending.save(buf,format='PNG')
 t.locator('#files').set_input_files({'name':'pending.png','mimeType':'image/png','buffer':buf.getvalue()})
 t.get_by_text('Possible pending bet skipped.',exact=False).wait_for()
 assert t.locator('#entries .slip').count()==2
 print('Duplicate and pending slip checks passed')
