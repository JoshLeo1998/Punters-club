from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for w in [390,1200]:
  t=b.new_page(viewport={'width':w,'height':850})
  t.set_default_timeout(3000)
  t.goto(Path('Portal.html').resolve().as_uri())
  t.click('#manage');t.click('#newJoker')
  def paste(txt):
   t.locator('#rules').fill(txt);t.keyboard.press('Control+a');t.keyboard.press('Control+x');t.keyboard.press('Control+v')
   return [t.input_value('#'+i) for i in ['title','bank','names']]
  assert paste('Leo, Roo \n100')==['','100','Leo, Roo']
  assert paste('Joker 14\nLeo, Roo\n100')==['Joker 14','100','Leo, Roo']
  print(w,paste('Joker 12\n$25 each\nPlayers: Leo, Roo'), t.is_visible('#draft'))
  assert t.is_visible('#draft')
  assert paste('Joker 13\n$100 prize\n$30 per person\nPunters:\n- Leo\n- Roo')==['Joker 13','30','Leo, Roo']
  t.fill('#bank','35');t.locator('#rules').press('End');t.keyboard.insert_text('!')
  assert t.input_value('#bank')=='35'
  t.click('#newQuaddie')
  assert paste('North, South\n50')==['','50','North, South']
  assert paste('Saturday Quaddie\nTeams: North & South\n$50 per team')==['Saturday Quaddie','50','North, South']
  assert paste('Saturday Quaddie\n$30 or $50\nTeams: East, West')[1]==''
