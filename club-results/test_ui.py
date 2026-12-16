from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
source=Path('Code.gs').read_text().split('const PAGE=',1)[1].strip()[:-1]
html=json.loads(source)
Path('/tmp/prod-ui.html').write_text(html)
grid=json.loads(Path('snapshot.json').read_text())
while len(grid)<130:grid.append([])
for r,n in enumerate(['Leo','Roo','Joel','Smithy','Bailey','Brady','Wolf'],4):
 while len(grid[r])<12:grid[r].append('')
 grid[r][9]=n;grid[r][10]='100';grid[r][11]='1'
grid[18]=['']*9;grid[18][8]='700'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 for w in [320,390,1200]:
  t=b.new_page(viewport={'width':w,'height':850})
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.route('https://cdnjs.cloudflare.com/**',lambda r:r.fulfill(path='chart.js',content_type='application/javascript'))
  t.add_init_script('''window.savedRounds=[];window.google={script:{url:{getLocation:fn=>fn({hash:''})},run:new Proxy({},{get(_,name){
   if(name==='withSuccessHandler')return fn=>{window.ok=fn;return google.script.run};
   if(name==='withFailureHandler')return fn=>{window.bad=fn;return google.script.run};
   return (...args)=>{
    const out=name==='canManage'?true:name==='dashboardData'?{grid:GRID,events:[]}:
     name==='report'?{year:'PC 5',years:['PC1','PC 5'],members:['Leo','Roo','Joel','Smithy','Bailey','Brady','Wolf'],rows:[]}:
     name==='weeklySettings'?{enabled:false,order:['Leo','Roo'],next:'Leo',hour:8}:
     name==='saveWeekly'?'Enabled':
     name==='publish'?(window.savedRounds.push(args[1]),'Published'):'OK';
    const cb=window.ok;setTimeout(()=>cb(out),0)
   }
  }})}}'''.replace('GRID',json.dumps(grid)))
  t.goto(Path('/tmp/prod-ui.html').as_uri())
  t.wait_for_timeout(800)
  print(t.locator('#status').inner_text(),t.locator('#error').inner_text(),errors,flush=True)
  t.wait_for_function("document.getElementById('status').textContent.startsWith('Updated')",timeout=1500)
  t.click('#manage');t.click('#newJoker');t.fill('#rules','Saturday Joker\n$25 each\nPick any racing market. Deadline Sunday.')
  t.get_by_text('Select all',exact=True).click()
  assert t.locator('#jokerMembers input:checked').count()==7
  t.get_by_label('Leo',exact=True).uncheck()
  assert t.locator('#jokerMembers input:checked').count()==6
  t.click('#publish');t.wait_for_selector('#compose',state='hidden')
  data=t.evaluate('savedRounds[0]')
  assert len(data['names'])==6 and 'Deadline Sunday.' in data['rules']
  t.locator('#admin summary').filter(has_text='Weekly rotation').click()
  assert t.locator('#weeklyHour').input_value()=='8'
  assert not errors,errors
  assert t.locator('#clubDialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
  print(w,'member selector, context, rotation settings and live renderer passed')
