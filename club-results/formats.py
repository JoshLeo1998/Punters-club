from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 for w in [320,390,1200]:
  t=b.new_page(viewport={'width':w,'height':800},has_touch=True)
  t.set_default_timeout(2500)
  t.goto(Path('Portal.html').resolve().as_uri());t.tap('#manage');t.tap('#newQuaddie')
  t.fill('#rules','Club Saturday\nLeo, Roo\n100')
  assert t.is_hidden('#names') and t.input_value('#bank')=='100'
  t.tap('#publish');assert 'Club Saturday · 1 outstanding' in t.inner_text('#managed')
  t.tap('#close');t.tap('#openResults');t.select_option('#pick',label='Club Saturday · Club · $100.00')
  t.locator('#entries input').nth(1).fill('145');assert t.inner_text('#total')=='Net $45.00'
  t.check('#verified');t.tap('#save');t.tap('#close');t.tap('#manage')
  assert 'Club Saturday · Completed' in t.inner_text('#managed')
  t.tap('#newQuaddie');t.select_option('#format','teams')
  t.fill('#rules','Sunday Q\nTeams: East, West, North\n$100 total')
  inputs=t.locator('#shares input')
  assert inputs.evaluate_all('a=>a.map(x=>x.value)')==['33.34','33.33','33.33']
  inputs.first.fill('60');assert t.is_disabled('#publish')
  inputs.nth(1).fill('20');inputs.nth(2).fill('20')
  assert not t.is_disabled('#publish')
  assert t.locator('#clubDialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
  t.tap('#publish');t.tap('#close');t.tap('#openResults')
  t.select_option('#pick',label='Sunday Q · East · $60.00')
  assert t.locator('#entries input').first.input_value()=='60.00'
  print(w,'one entry, split, custom amounts passed')
