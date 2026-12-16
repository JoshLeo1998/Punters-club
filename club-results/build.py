from pathlib import Path
import json,re
read=lambda n:Path(n).read_text()
old=read('original.html')
ui=read('controls.html')
css=ui.split('<style>')[1].split('</style>')[0]
css=css[css.index('header,.row'):].replace('header,.row','.row')
css=re.sub('h1\\{[^}]*\\}','',css)
for a,b in zip('b7c9c9 f4cd77 2d4447 102224 425859 0a171b 192324 e9c479 294044 75deba ff998a 234344'.split(),'muted gold border card border bg bg gold border green red card2'.split()):
 css=css.replace('#'+a,'var(--'+b+')')
css=':host{display:block;color:var(--text);font:inherit}*{box-sizing:border-box}'+css.replace('15px','10px')
css+=read('ux.css')
markup='<style>'+css+'</style><div class=row><h2 id=heading>Submit result</h2><button id=close>Close</button></div>'+ui[ui.index('<div id=demo'):ui.index(' <a target=_blank href="https://josh')]
js=ui.split('<script>')[1].split('</script>')[0].replace('document.getElementById(id)','root.getElementById(id)').replace('await load();return t','await load();if(!preview)window.load();return t')
dialog="""<dialog id="clubDialog" style="margin:auto;width:min(550px,94vw);max-height:88dvh;padding:16px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:12px">
<div id="clubControls"></div></dialog>
<script>
(()=>{
const dialog=document.getElementById('clubDialog'), root=document.getElementById('clubControls').attachShadow({mode:'open'});
root.innerHTML="""+json.dumps(markup)+""";

root.getElementById('close').onclick=()=>{if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')};
"""+js+"""})();
</script>"""
base=old.replace('<h2>Weekly Bets</h2>','<h2 style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">Weekly Bets<span style="margin-left:auto;display:flex;gap:12px"><button hidden class="jk-toggle" id="manage">Manage rounds</button><button class="jk-toggle" id="openResults">Submit result</button></span></h2><div id="activeRounds"></div>').replace('</body>',dialog+'\n</body>')
base=base.replace('</style>','#manage,#openResults{min-height:44px;min-width:44px;touch-action:manipulation;font-size:13px} #activeRounds button{min-height:36px} #clubDialog::backdrop{background:rgba(0,0,0,.62)} html:has(#clubDialog[open]){overflow:hidden}</style>')
start=base.index('  let text=null, lastErr')
end=base.index('    status.textContent="Updated',start)
def version(source):
 return base[:start]+'  try{\n    render('+source+');\n'+base[end:]
live=version('await fetchDashboard()')
live=live.replace('load();\n</script>',"""async function fetchDashboard(){
 const result=await new Promise((ok,fail)=>google.script.run.withSuccessHandler(ok).withFailureHandler(fail).dashboardData());
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 newRoundResults=result.events.map(e=>({...e,event:esc(e.event),name:esc(e.name)}));return result.grid;
}
load();
</script>""")
live=live.replace('let chart=null, betsCache=[];', 'let chart=null, betsCache=[],newRoundResults=[];')
live=live.replace('jokers=parseJokers(g);', """jokers=parseJokers(g);
  const extraJokers=new Map();
  for(const e of newRoundResults){
   if(e.kind==='Quaddie')mini.push({game:e.event+' · '+e.name,winner:e.net===null?'Pending':e.name,profit:e.net===null?null:e.net/100});
   else{
    if(!extraJokers.has(e.event))extraJokers.set(e.event,{label:e.event,cols:['Stake','Profit','Net'],rows:[],ord:1000});
    extraJokers.get(e.event).rows.push({name:e.name,pending:e.net===null,vals:[-e.stake/100,e.gross===null?null:e.gross/100,e.net===null?null:e.net/100]});
   }
  }
  jokers.push(...extraJokers.values());""")

live=live.replace('for(let i=rw.vals.length-1;i>=0;i--)', 'if(!rw.pending)for(let i=rw.vals.length-1;i>=0;i--)')
live=live.replace("preview=typeof google==='undefined'", 'preview=false')
Path('Code.gs').write_text(read('Server.js')+'\nconst PAGE='+json.dumps(live)+';\n')
demo=version(read('snapshot.json').strip().replace('<',r'\u003c')).replace('status.textContent="Updated "+new Date().toLocaleString(undefined,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});','status.textContent="Preview · 16 Dec 2026";')
demo=re.sub('<script src="https://cdnjs[^>]*></script>',lambda m:'<script>'+read('chart.js')+'</script>',demo)
Path('Portal.html').write_text(demo)
