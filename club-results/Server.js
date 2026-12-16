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
const props_=()=>PropertiesService.getScriptProperties();
const active_=()=>props_().getProperty('season')||'PC 5';
const book_=()=>SpreadsheetApp.openById(BOOK);
const cash_=x=>Math.round(x*100);
function locked_(fn){
  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try{return fn()} finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
function doGet(){
  return HtmlService.createHtmlOutput(PAGE).setTitle('The Soldiers • TEST')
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
      (r.kind!=='Weekly'||r.event===first?.event)&&!locks.includes([season,r.kind,r.event].join('|'))}));
}
function report(year){
  const years=seasons.concat(JSON.parse(props_().getProperty('extra')||'[]'));
  year=year||active_();
  if(!years.includes(year))throw Error('Unknown season');
  return {years,year,topic:props_().getProperty('topic')||'',rows:records_(book_(),year)};
}
function submitResult(id,items,hashes){
  if(!Array.isArray(items)||!items.length||items.length>100||
    !items.every(x=>x&&Number.isSafeInteger(x.stake)&&x.stake>0&&Number.isSafeInteger(x.gross)&&x.gross>=0&&x.gross<1e10)||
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
    props_().setProperties(audit);
    return 'Recorded '+r.name+' • '+r.event;
  });
}
// Run only from the private editor. Set script properties before running.
function nextWeek_(){
  locked_(()=>{
    const p=props_(), roster=JSON.parse(p.getProperty('rotation')||'[]'),bank=Number(p.getProperty('bank'));
    if(roster.length<2||new Set(roster).size!==roster.length||!roster.every(n=>/^[A-Za-z][A-Za-z .'-]*$/.test(n))||!(bank>0&&isFinite(bank)))throw Error('Configure rotation and bank.');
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
  admin_(key);
  const clean=(x,n)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=n&&!/^[=+@-]/.test(x);
  if(!['Joker','Quaddie'].includes(d.kind)||!clean(d.event,80)||!clean(d.rules,3000)||
    !Array.isArray(d.names)||!d.names.length||d.names.length>50||
    !d.names.every(x=>clean(x,60))||new Set(d.names.map(x=>x.toLowerCase())).size!==d.names.length||
    !Number.isSafeInteger(d.stake)||d.stake<=0||d.stake>1e9)throw Error('Check title, rules, unique names and stake.');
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
}
function enableAlerts_(){
  const p=props_();
  if(!p.getProperty('topic'))p.setProperty('topic',Utilities.getUuid()+Utilities.getUuid());
}

function dashboardGrid(){
  return book_().getSheetByName('PC 5').getRange('A1:V130').getDisplayValues();
}

function canManage(key){
  try { admin_(key); return true; } catch (e) { return false; }
}
