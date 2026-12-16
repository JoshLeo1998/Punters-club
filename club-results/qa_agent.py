from playwright.sync_api import sync_playwright
import os
from pathlib import Path
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 for width in [390,1200]:
  t=browser.new_page(viewport={'width':width,'height':815},has_touch=True)
  t.set_default_timeout(2400)
  t.route('https://**/*',lambda r:r.abort())
  def start():
   t.goto(Path('Portal.html').resolve().as_uri())
   t.tap('#manage')
  def check(title,observed,expected):
   status='PASS' if observed==expected else 'FAIL'
   results.append([width,title,status,repr(expected),repr(observed)])
   if status=='FAIL':print(results[-1],flush=True)
  def paste(txt):
   t.fill('#rules',txt);t.keyboard.press('Control+a');t.keyboard.press('Control+x');t.keyboard.press('Control+v')
   return [t.input_value('#'+i) for i in ['title','bank','names']]
  def publish(kind,text):
   t.tap('#new'+kind)
   if kind=='Quaddie':t.select_option('#format','teams')
   t.fill('#rules',text)
   if t.is_enabled('#publish'):t.tap('#publish')
  start();t.tap('#newJoker')
  check('Paste Leo, Roo followed by 100',paste('Leo, Roo \n100'),['','100','Leo, Roo'])
  check('Conflicting amounts',paste('Joker 23\n$30 or $40\nPlayers: Leo, Roo')[1],'')
  check('Prize alone does not imply stake',paste('Joker 23\n$300 prize\nPlayers: Leo, Roo')[1],'')
  check('Buy-in and prize',paste('Joker 23\n$300 prize\n$35 each\nPlayers: Leo, Roo')[1],'35')
  check('Stake on opening line alone',paste('100\nLeo, Roo'),['','100','Leo, Roo'])
  check('Joker with numbered players',paste('Joker 21\nPlayers:\n1. Leo\n2. Roo\n100'),['Joker 21','100','Leo, Roo'])
  t.tap('#newQuaddie')
  check('Fresh Quaddie after drafting Joker',t.input_value('#rules'),'')
  start()
  publish('Joker','Joker 28\nLeo, Leo\n100')
  check('Duplicate member blocked',t.is_visible('#compose'),True)
  start()
  text='Saturday Test\nTeams: North, South\n$100 total'
  publish('Quaddie',text)
  check('Publish two team entries','2 outstanding' in t.locator('#managed').get_by_text('Saturday Test',exact=False).first.inner_text(),True)
  publish('Quaddie',text)
  check('Same title cannot publish twice',t.is_visible('#compose'),True)
  start()
  publish('Quaddie',text)
  t.tap('#close');t.tap('#openResults')
  t.select_option('#pick',label='Saturday Test · North · $50.00')
  check('Team stake',t.locator('#entries input').first.input_value(),'50.00')
  t.locator('#entries input').nth(1).fill('0')
  check('Require settlement check',t.is_disabled('#save'),True)
  t.check('#verified')
  check('Loss net',t.inner_text('#total'),'Net −$50.00')
  t.tap('#save')
  check('Submitted team removed','North · $50.00' in t.inner_text('#pick'),False)
  t.select_option('#pick',label='Saturday Test · South · $50.00')
  t.locator('#entries input').first.fill('20');t.locator('#entries input').nth(1).fill('50')
  t.check('#verified');check('Stake mismatch blocks save',t.is_disabled('#save'),True)
  t.tap('#add');t.locator('#entries input').nth(2).fill('30');t.locator('#entries input').nth(3).fill('40.55')
  check('Split entry net',t.inner_text('#total'),'Net $40.55')
  check('No horizontal scroll',t.locator('#clubDialog').evaluate('el=>el.scrollWidth<=el.clientWidth'),True)
  t.check('#verified');t.tap('#save')
  check('Settled round removed from active list','Saturday Test' in t.inner_text('#activeRounds'),False)
  t.tap('#close');t.tap('#manage')
  check('Completed state','Saturday Test · Completed' in t.inner_text('#managed'),True)
  t.close()
n=sum(r[2]=='PASS' for r in results)
summary=f'{n} of {len(results)} checks passed in the local preview. Both viewport widths used Chromium touch emulation. No external requests, live saves, notifications or physical devices.'
print(summary)
Path('qa_results.md').write_text('# Independent preview QA\n\n'+summary+'\n\n| Width | Scenario | Result | Expected | Actual |\n|---|---|---|---|---|\n'+'\n'.join('| '+' | '.join(map(str,row))+' |' for row in results)+'\n')
