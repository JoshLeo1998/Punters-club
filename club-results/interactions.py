from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 for width in [390,320,768,1200]:
  t=b.new_page(viewport={'width':width,'height':720},has_touch=True)
  t.set_default_timeout(2500)
  t.goto(Path('Portal.html').resolve().as_uri())
  t.evaluate('window.confirm=()=>false')
  t.tap('#openResults')
  t.locator('#entries input').nth(1).fill('123.45')
  t.tap('#close');t.tap('#manage')
  assert t.is_visible('#admin'), 'Manage rounds failed after editing a result'
  t.tap('#newJoker');t.fill('#rules','Joker 27\n$25 each\nPlayers: Sam, Tom')
  t.tap('#publish');t.wait_for_selector('#compose',state='hidden')
  t.tap('#close');t.tap('#openResults')
  assert t.locator('#entries input').nth(1).input_value()=='123.45'
  assert t.locator('#clubDialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
  print(width,'PASS')
  t.close()
