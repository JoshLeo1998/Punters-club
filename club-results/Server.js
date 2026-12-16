function setupTest() {
  const book = book_();
  if (book.getName() !== 'The Soldiers - STAGING - Test only' || !book.getSheetByName('PC 5')) throw Error('Check the test spreadsheet name and PC 5 tab.');
  if (!isOwner_()) throw Error('Run setupTest from the Google account that owns the staging spreadsheet.');
  initialise_();
  const rows = report().rows;
  if (!rows.length) throw Error('No weekly entries found.');
  console.log('ADMIN TEST READY — ' + rows.length + ' entries. Notifications disabled.');
}
// Private standalone Apps Script. Only the staging spreadsheet owner or a valid organiser link can manage rounds.
const BOOK='YOUR_PRIVATE_SPREADSHEET_ID';
const seasons=['PC1','PC2','PC3','PC4','PC 5'];
const MODE='staging';
const SCHEDULER_KEY='PRIVATE_SCHEDULER_KEY';
function props_(){
 const raw=PropertiesService.getScriptProperties();
 if(MODE!=='production')return raw;
 const prefix='production_'+BOOK+'_';
 return {
  getProperty:k=>raw.getProperty(prefix+k),
  setProperty:(k,v)=>raw.setProperty(prefix+k,v),
  getProperties:()=>Object.fromEntries(Object.entries(raw.getProperties()).filter(([k])=>k.startsWith(prefix)).map(([k,v])=>[k.slice(prefix.length),v])),
  setProperties:o=>raw.setProperties(Object.fromEntries(Object.entries(o).map(([k,v])=>[prefix+k,v])))
 }
}
const active_=()=>props_().getProperty('season')||'PC 5';
const book_=()=>SpreadsheetApp.openById(BOOK);
const cash_=x=>Math.round(x*100);
function locked_(fn){
  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{return fn()} finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
function doGet(){
  if(isOwner_())initialise_();
  return HtmlService.createHtmlOutput(PAGE).setTitle(MODE==='production'?'The Soldiers':'The Soldiers • TEST')
    .addMetaTag('viewport','width=device-width, initial-scale=1');
}
function list_(s,start,col,width){
  if(!s||s.getLastRow()<start)return [];
  return s.getRange(start,col,s.getLastRow()-start+1,width).getValues();
}
function records_(b,season){
  const rows=[];
  list_(b.getSheetByName(season),3,2,6).forEach(([week,name,bank,stake,gross,net],i)=>{
    if(!Number.isInteger(+week)||+week<1||!String(name).trim()||typeof stake!=='number')return;
    rows.push({kind:'Weekly',event:'Week '+week,name:String(name).trim(),stake:cash_(-stake),
      gross:typeof gross==='number'?cash_(gross):null,net:typeof net==='number'?cash_(net):null,row:i+3});
  });
  list_(b.getSheetByName('Club events'),2,1,8).forEach(([year,kind,event,name,stake,gross,net,rules],i)=>{
    if(year!==season||!['Joker','Quaddie'].includes(kind)||!name||!(stake>0))return;
    rows.push({kind,rules:String(rules),event:String(event),name:String(name),stake:cash_(stake),
      gross:typeof gross==='number'?cash_(gross):null,net:typeof net==='number'?cash_(net):null,row:i+2});
  });
  const first=rows.find(r=>r.kind==='Weekly'&&r.gross===null&&r.net===null&&r.stake>0);
  const locks=JSON.parse(props_().getProperty('locks')||'[]');
  return rows.map(r=>({...r,id:JSON.stringify([season,r.kind,r.event,r.name,r.row,r.stake]),
    locked:locks.includes([season,r.kind,r.event].join("|")),
    open:season===active_()&&r.gross===null&&r.net===null&&r.stake>0&&
      !locks.includes([season,r.kind,r.event].join('|'))}));
}
function report(year){
  const years=seasons.concat(JSON.parse(props_().getProperty('extra')||'[]'));
  year=year||active_();
  if(!years.includes(year))throw Error('Unknown season');
  return {years,year,members:members_(),topic:'',rows:records_(book_(),year)};
}
function assertSchema_(){
 if(MODE!=='production')return;
 const weekly=book_().getSheetByName(active_()),events=book_().getSheetByName('Club events');
 if(!weekly||weekly.getRange('B2:G2').getValues()[0].join('|')!=='Week|Punter|Bank|Stake|Profit|Return')throw Error('Weekly sheet layout changed. Ask Josh to check.');
 if(events&&events.getRange('A1:H1').getValues()[0].join('|')!=='Season|Type|Round|Member or team|Stake|Gross|Net|Rules')throw Error('Events sheet layout changed. Ask Josh to check.');
}
function submitResult(id,items,hashes){
 assertSchema_();
  if(!Array.isArray(items)||!items.length||items.length>100||
    !items.every(x=>x&&Number.isSafeInteger(x.stake)&&x.stake>0&&Number.isSafeInteger(x.gross)&&x.gross>=0&&x.gross<1e10)||
    items.reduce((a,x)=>a+x.gross,0)>1e10||
    !Array.isArray(hashes)||hashes.length>20||new Set(hashes).size!==hashes.length||
    !hashes.every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))throw Error('Check amounts and files.');
  return locked_(()=>{
    const b=book_(),year=active_(),r=records_(b,year).find(x=>x.id===id&&x.open);
    if(!r)throw Error('Result closed or changed. Refresh before submitting.');
    if(items.reduce((a,x)=>a+x.stake,0)!==r.stake)throw Error('Check stake total.');
    const gross=items.reduce((a,x)=>a+x.gross,0)/100;
    const s=b.getSheetByName(r.kind==='Weekly'?year:'Club events');
    const dest=s.getRange(r.row,6,1,2);
    if(!dest.isBlank())throw Error('Occupied result cells. Ask Josh to check.');
    const used=props_().getProperties();
    if(hashes.some(h=>used['slip_'+h]))throw Error('Screenshot already submitted.');
    const formula=r.kind==='Weekly'?'=F'+r.row+'+E'+r.row:'=F'+r.row+'-E'+r.row;
    dest.setValues([[gross,formula]]);
    SpreadsheetApp.flush();
    const audit={};
    hashes.forEach(h=>audit['slip_'+h]=id);
    audit['log_'+Utilities.getUuid()]=JSON.stringify([new Date(),id,gross,hashes]);
    try{props_().setProperties(audit)}catch(e){return 'Recorded '+r.name+' • '+r.event+'. Audit storage needs attention. Do not resubmit.'}
    return 'Recorded '+r.name+' • '+r.event;
  });
}
// Run only from the private editor. Set script properties before running.
function nextWeek_(){
  locked_(()=>{
    const p=props_(), roster=JSON.parse(p.getProperty('rotation')||'[]'),bank=Number(p.getProperty('bank'));
    if(roster.length<1||new Set(roster).size!==roster.length||!roster.every(n=>/^[A-Za-z][A-Za-z .'-]*$/.test(n))||!(bank>0&&isFinite(bank)))throw Error('Configure rotation and bank.');
    const b=book_(),year=active_(),s=b.getSheetByName(year);
    const rows=records_(b,year).filter(r=>r.kind==='Weekly');
    if(rows.some(r=>r.gross===null||r.net===null))throw Error('Finish outstanding results first.');
    const week=1+Math.max(0,...rows.map(r=>+r.event.split(' ')[1]));
    const start=1+Math.max(2,...rows.map(r=>r.row));
    if(year==='PC 5'&&start+1>130)throw Error('Start a new season before exceeding ranking ranges.');
    const range=s.getRange(start,2,2,6);
    if(range.getValues().some(a=>a[0]!==''&&+a[0]!==week)||!s.getRange(start,3,2,5).isBlank()||range.getFormulas().flat().some(Boolean))throw Error('Check future rows.');
    const cursor=Number(p.getProperty('cursor')||0);
    range.setValues([0,1].map(i=>[week,roster[(cursor+i)%roster.length],bank,-bank,'','']));
    p.setProperty('cursor',String((cursor+2)%roster.length));
  });
}
function setupEvents_(){
  const b=book_();
  if(!b.getSheetByName('Club events'))b.insertSheet('Club events').appendRow(['Season','Type','Round','Member or team','Stake','Gross','Net','Rules']);
}
function newSeason_(){
  const name=props_().getProperty('newSeason');
  if(!/^PC ?[0-9]+$/.test(name)||book_().getSheetByName(name))throw Error('Choose unused PC number.');
  book_().insertSheet(name).getRange('B2:G2').setValues([['Week','Punter','Bank','Stake','Profit','Return']]);
  props_().setProperties({season:name,cursor:'0',extra:JSON.stringify([...JSON.parse(props_().getProperty('extra')||'[]'),name])});
}
function isOwner_(){
  try {
    const viewer=String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    if (!viewer) return false;
    const owner=book_().getOwner();
    return !!owner && viewer===String(owner.getEmail() || '').trim().toLowerCase();
  } catch (e) { return false; }
}
function admin_(key){
  if(isOwner_()) return;
  const secret=props_().getProperty('organiser');
  if(!secret||secret.length<32||key!==secret)throw Error('Check organiser link.');
}
function alert_(){return 'Alerts disabled for testing'}
function remind(key){
  admin_(key);
  if(!report().rows.some(x=>x.open))return 'No open results';
  return alert_('The Soldiers • Some results are still outstanding. Tap to check.');
}
function publish(key,d){
  admin_(key);assertSchema_();
  const clean=(x,n)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=n&&!/^[=+@-]/.test(x);
  if(!['Joker','Quaddie'].includes(d.kind)||!clean(d.event,80)||!clean(d.rules,3000)||
    !Array.isArray(d.names)||!d.names.length||d.names.length>50||
    !d.names.every(x=>clean(x,60))||new Set(d.names.map(x=>x.toLowerCase())).size!==d.names.length||
    !Number.isSafeInteger(d.stake)||d.stake<=0||d.stake>1e9)throw Error('Check title, rules, unique names and stake.');
  const roster=members_();
  if(d.kind==='Joker'&&roster.length){
    const canonical=new Map(roster.map(n=>[n.toLowerCase(),n]));
    if(!d.names.every(n=>canonical.has(n.toLowerCase())))throw Error('Select current club members.');
    d.names=d.names.map(n=>canonical.get(n.toLowerCase()));
  }
  let amounts=d.names.map(()=>d.stake);
  if(d.kind==='Quaddie'){
    if(d.format==='one'){
      if(d.names.length!==1||d.names[0]!=='Club')throw Error('One club entry required.');
    }else if(d.format==='teams'){
      const a=d.shares;
      if(d.names.length<2||!Array.isArray(a)||a.length!==d.names.length||!a.every(v=>Number.isSafeInteger(v)&&v>0)||a.reduce((x,y)=>x+y,0)!==d.stake)throw Error('Team shares must equal total.');
      amounts=a;
    }else throw Error('Choose Quaddie format.');
  }
  locked_(()=>{
    setupEvents_();
    const b=book_(),year=active_(),s=b.getSheetByName('Club events');
    if(records_(b,year).some(x=>x.kind===d.kind&&x.event.toLowerCase()===d.event.toLowerCase()))throw Error('Round already exists.');
    s.getRange(s.getLastRow()+1,1,d.names.length,8).setValues(d.names.map((n,i)=>[year,d.kind,d.event,n,amounts[i]/100,'','',d.rules]));
  });
  return 'Published. '+alert_('The Soldiers • New '+d.kind+' round. Tap for details.');
}
function organiser(key,action,id){
  admin_(key);
  if(action==='rotate'&&MODE==='production'){
    const c=JSON.parse(props_().getProperty('weekly')||'null');
    if(!c)throw Error('Save the turn order and next member first.');
    return locked_(()=>nextAssignedWeek_(c,Utilities.formatDate(new Date(),'Australia/Sydney','yyyy-MM-dd')));
  }
  if(action==='rotate'){nextWeek_();return 'Week opened. '+alert_('The Soldiers • Weekly assignments updated.')}
  return locked_(()=>{
    const r=report().rows.find(x=>x.id===id);
    if(!r)throw Error('Refresh first.');
    const k=[active_(),r.kind,r.event].join('|'),p=props_(),locks=new Set(JSON.parse(p.getProperty('locks')||'[]'));
    if(action==='lock')locks.add(k);
    else if(action==='unlock')locks.delete(k);
    else throw Error('Unknown action');
    p.setProperty('locks',JSON.stringify([...locks]));
    return 'Round updated';
  });
}
function initialise_(){
  const p=props_();
  if(!p.getProperty('organiser'))p.setProperty('organiser',Utilities.getUuid()+Utilities.getUuid());
  if(!p.getProperty('bank'))p.setProperty('bank','100');
  setupEvents_();
  if(MODE==='production')setupTotals_();
}
function enableAlerts_(){
  const p=props_();
  if(!p.getProperty('topic'))p.setProperty('topic',Utilities.getUuid()+Utilities.getUuid());
}

function members_(){
 return list_(book_().getSheetByName('PC 5'),5,10,2).slice(0,7).filter(([n,v])=>String(n).trim()&&typeof v==='number').map(([n])=>String(n).trim())
}
function rollup_(g,events){
 const net=events.filter(e=>e.kind!=='Weekly'&&e.net!==null);
 const joker=new Map();
 for(const e of net)if(e.kind==='Joker')joker.set(e.name.toLowerCase(),(joker.get(e.name.toLowerCase())||0)+e.net);
 for(let r=4;r<11;r++){
  const name=String(g[r]?.[9]||'').trim().toLowerCase();
  const old=parseMoney_(g[r]?.[10]);
  if(old!==null&&joker.has(name))g[r][10]=((old+joker.get(name))/100).toFixed(2);
 }
 const ranked=g.slice(4,11).map((row,i)=>({i:i+4,v:parseMoney_(row[10])})).filter(r=>r.v!==null).sort((a,b)=>b.v-a.v);
 ranked.forEach(x=>g[x.i][11]=String(1+ranked.filter(y=>y.v>x.v).length));
 if(net.length&&parseMoney_(g[18]?.[8])!==null)g[18][8]=((parseMoney_(g[18][8])+net.reduce((a,e)=>a+e.net,0))/100).toFixed(2);
 return g
}
function parseMoney_(s){
 if(typeof s==='number')return cash_(s);
 const value=String(s??'').replace(/[$,\s]/g,'');
 return /^-?\d+(\.\d+)?$/.test(value)?cash_(Number(value)):null;
}
function dashboardGrid(){
 const year=active_();
 if(year!=='PC 5')throw Error('Dashboard season needs configuration.');
 return rollup_(book_().getSheetByName(year).getRange('A1:V130').getDisplayValues(),records_(book_(),year));
}
function dashboardData(){return {grid:dashboardGrid(),events:records_(book_(),active_()).filter(e=>e.kind!=='Weekly')}}
function setupTotals_(){
 const b=book_();setupEvents_();
 if(b.getSheetByName('Club totals'))return;
 const s=b.insertSheet('Club totals');
 s.getRange('A1:C1').setValues([['Season','Member','Combined net']]);
 const members=members_();
 if(members.length)s.getRange(2,1,members.length,3).setValues(members.map((n,i)=>['PC 5',n,`='PC 5'!K${i+5}+SUMIFS('Club events'!G:G,'Club events'!A:A,A${i+2},'Club events'!B:B,"Joker",'Club events'!D:D,B${i+2})`]));
 s.getRange('E1:F2').setValues([['Season','Club net'],['PC 5',`='PC 5'!I19+SUMIFS('Club events'!G:G,'Club events'!A:A,E2)`]]);
}


function canManage(key){
  try { admin_(key); return true; } catch (e) { return false; }
}

function sheetRotation_(){
 const s=book_().getSheetByName(active_());
 const raw=list_(s,3,2,6);
 let last=-1;
 raw.forEach((a,i)=>{if(String(a[1]||'').trim()&&typeof a[3]==='number')last=i});
 if(last<0)return null;
 const current=String(raw[last][1]).trim(),order=[current];
 for(const a of raw.slice(last+1)){
  const n=String(a[1]||'').trim();
  if(!n)break;
  if(n.toLowerCase()===current.toLowerCase()){
   if(order.length<2)return null;
   return {enabled:MODE==='production',order,next:order[1],hour:8,timezone:'Australia/Sydney',source:'Spreadsheet'};
  }
  if(order.some(x=>x.toLowerCase()===n.toLowerCase())||typeof a[3]==='number')return null;
  order.push(n);
 }
 return null;
}
function weeklySettings(key){
 admin_(key);
 const p=props_(),roster=members_();
 return JSON.parse(p.getProperty('weekly')||'null')||sheetRotation_()||{enabled:false,order:roster,next:roster[0]||'',hour:8,timezone:'Australia/Sydney'};
}
function saveWeekly(key,c){
 admin_(key);
 const roster=[...new Set([...members_(),...(sheetRotation_()?.order||[]),...(JSON.parse(props_().getProperty('weekly')||'null')?.order||[])])],names=Array.isArray(c.order)?c.order:[];
 if(typeof c.enabled!=='boolean'||!Number.isInteger(c.hour)||c.hour<0||c.hour>23||
    c.timezone!=='Australia/Sydney'||!names.length||new Set(names).size!==names.length||
    !names.every(n=>roster.includes(n))||!names.includes(c.next))throw Error('Check the order, next member and Monday hour.');
 return locked_(()=>{
  props_().setProperty('weekly',JSON.stringify({enabled:c.enabled,order:names,next:c.next,hour:c.hour,timezone:'Australia/Sydney'}));
  return c.enabled?'Monday rotation enabled for Sydney time.':'Monday rotation paused.';
 });
}
function nextAssignedWeek_(settings,key){
 assertSchema_();
 const p=props_(),s=book_().getSheetByName(active_());
 if(p.getProperty('weeklyDone')===key)return 'already opened';
 const pending=JSON.parse(p.getProperty('weeklyPending')||'null');
 let job=pending?.key===key?pending:null;
 if(!job){
  const rows=records_(book_(),active_()).filter(r=>r.kind==='Weekly');
  const row=1+Math.max(2,...rows.map(r=>r.row)),week=1+Math.max(0,...rows.map(r=>+r.event.split(' ')[1]));
  if(active_()==='PC 5'&&row>130)throw Error('Start a new season before extending ranking ranges.');
  const old=s.getRange(row,2,1,6).getValues()[0];
  if(old.slice(2).some(v=>v!==''))throw Error('Check future weekly amounts.');
  const planned=String(old[1]||'').trim(),name=planned||settings.next;
  if(!settings.order.includes(name))throw Error('Check planned member against the turn order.');
  const bank=Number(p.getProperty('bank')||100);
  if(!Number.isFinite(bank)||bank<=0||cash_(bank)!==bank*100)throw Error('Check bank amount.');
  job={key,row,week,name,bank};
  p.setProperty('weeklyPending',JSON.stringify(job));
 }
 const dest=s.getRange(job.row,2,1,6),old=dest.getValues()[0];
 const written=+old[0]===job.week&&old[1]===job.name&&old[2]===job.bank&&old[3]===-job.bank;
 if(!written){
  if(old.slice(2).some(v=>v!=='')||(old[1]&&String(old[1]).trim()!==job.name))throw Error('Check partially created weekly entry.');
  dest.setValues([[job.week,job.name,job.bank,-job.bank,'','']]);
 }
 SpreadsheetApp.flush();
 const updated={...settings,next:settings.order[(settings.order.indexOf(job.name)+1)%settings.order.length]};
 p.setProperties({weekly:JSON.stringify(updated),weeklyDone:key});
 return 'opened';
}
function weeklyTick_(now){
 return locked_(()=>{
  const p=props_();
  let settings=JSON.parse(p.getProperty('weekly')||'null');
  if(!settings){settings=sheetRotation_();if(settings)p.setProperty('weekly',JSON.stringify(settings))}

  if(!settings?.enabled)return 'paused';
  const local=Utilities.formatDate(now,'Australia/Sydney','yyyy-MM-dd|u|H').split('|');
  if(local[1]!=='1'||Number(local[2])<settings.hour)return 'not due';
  return nextAssignedWeek_(settings,local[0]);
 });
}
function doPost(e){
 const output=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
 try{
  const d=JSON.parse(e.postData.contents),now=Date.now();
  if(!Number.isSafeInteger(d.timestamp)||Math.abs(now-d.timestamp)>300000||typeof d.signature!=='string')throw Error();
  if(SCHEDULER_KEY==='PRIVATE_SCHEDULER_KEY')throw Error();
  const bytes=Utilities.computeHmacSha256Signature(String(d.timestamp)+'|weekly',SCHEDULER_KEY);
  const expected=bytes.map(n=>(n&255).toString(16).padStart(2,'0')).join('');
  if(d.signature!==expected)throw Error();
  const result=weeklyTick_(new Date(now));
  const settings=JSON.parse(props_().getProperty('weekly')||'null');
  return output({ok:true,result,rotation:settings?{enabled:settings.enabled,next:settings.next,timezone:settings.timezone}:null});
 }catch(err){return output({ok:false,error:'Scheduler request rejected or settings need attention.'})}
}
