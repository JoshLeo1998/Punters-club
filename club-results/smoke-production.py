import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
meta=json.loads(Path('production-deployment.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.set_default_timeout(60000)
 t.goto(meta['url'],wait_until='domcontentloaded',timeout=90000)
 frame=t.frame_locator('#sandboxFrame').frame_locator('iframe')
 # Apps Script embeds its user page in a nested iframe. Resolve by the dashboard selector instead of relying on names.
 target=None
 for _ in range(60):
  for f in t.frames:
   if f.locator('#status').count():
    target=f;break
  if target:break
  t.wait_for_timeout(1000)
 if target is None:raise RuntimeError('Anonymous dashboard did not load.')
 target.wait_for_function("document.getElementById('status').textContent.startsWith('Updated')",timeout=90000)
 assert not target.locator('#manage').is_visible(),'Anonymous admin controls visible.'
 print('Anonymous dashboard loaded. Club profit:',target.locator('#c-pnl').inner_text(),flush=True)
 target.locator('#openResults').click()
 assert target.locator('#clubDialog').is_visible()
 assert target.locator('#clubDialog').evaluate('e=>e.scrollWidth<=e.clientWidth')
 if os.environ.get('VERIFY_RELEASE_ENTRIES')=='1':
  for kind,gross in [('Joker','0.02'),('Quaddie','0')]:
   target.get_by_role('button',name=kind,exact=True).click()
   assert 'Release check '+kind in target.locator('#pick').inner_text()
   target.locator('#entries input').nth(1).fill(gross)
   target.locator('#verified').check()
   target.locator('#save').click()
   target.wait_for_function("document.querySelector('#clubControls').shadowRoot.getElementById('msg').textContent.startsWith('Recorded')",timeout=60000)
   print(kind+' test result recorded.',flush=True)
 print('Production member browser check passed.',flush=True)
 b.close()
