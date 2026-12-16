const fs=require('fs'),assert=require('node:assert/strict');
const rows=[[],[],['',36,'Smithy',100,-100,400,300],['',37,'Leo',100,-100,'',''],['',37,'Roo',100,-100,'',''],['',38,'','','','','']];
const sheet={getLastRow:()=>rows.length,getRange(r,c,h=1,w=1){
 if(typeof r==='string')throw Error('unexpected named range');
 return {getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[r-1+i]?.[c-1+j]??'')),
 setValues:a=>a.forEach((row,i)=>{rows[r-1+i]||=[];row.forEach((v,j)=>rows[r-1+i][c-1+j]=v)})}
}};
const events={getLastRow:()=>1};
const b={getSheetByName:n=>n==='Club events'?events:sheet};
const p={bank:'100',weekly:JSON.stringify({enabled:true,order:['Leo','Roo','Joel'],next:'Joel',hour:8,timezone:'Australia/Sydney'})};
let fail=false;
const raw={getProperty:k=>p[k],setProperty:(k,v)=>p[k]=v,setProperties:o=>{if(fail){fail=false;throw Error('simulated write failure')}Object.assign(p,o)},getProperties:()=>p};
const PropertiesService={getScriptProperties:()=>raw},SpreadsheetApp={openById:()=>b,flush(){}},LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
let day='2026-12-21|1|8';
const Utilities={formatDate:()=>day};
const api=eval(fs.readFileSync('Server.js','utf8')+';({weeklyTick_,report,sheetRotation_})');
assert.equal(api.weeklyTick_(new Date()),'opened');
assert.equal(rows[5][2],'Joel');assert.equal(JSON.parse(p.weekly).next,'Leo');
assert(api.report().rows.filter(x=>x.open).some(x=>x.name==='Roo'));
assert.equal(api.weeklyTick_(new Date()),'already opened');
day='2026-12-28|1|7';assert.equal(api.weeklyTick_(new Date()),'not due');
day='2026-12-28|1|8';fail=true;
assert.throws(()=>api.weeklyTick_(new Date()));
const count=rows.length;
assert.equal(api.weeklyTick_(new Date()),'opened');assert.equal(rows.length,count);
assert.equal(JSON.parse(p.weekly).next,'Roo');
day='2026-12-29|2|8';assert.equal(api.weeklyTick_(new Date()),'not due');
p.weekly=JSON.stringify({...JSON.parse(p.weekly),enabled:false});
assert.equal(api.weeklyTick_(new Date()),'paused');
console.log('Sydney Monday, pending results, one member, retries, rotation, hour and pause passed');

rows.splice(0,rows.length,[],[],['',36,'Smithy',100,-100,'',''],['',37,'Leo',100,-120,'',''],
 ['',37,'Declan','','','',''],['',38,'Roo','','','',''],['',38,'Bailey','','','',''],['',39,'Brady','','','',''],
 ['',39,'Joel','','','',''],['',40,'Smithy','','','',''],['',40,'Leo','','','','']);
for(const k of ['weekly','weeklyDone','weeklyPending'])delete p[k];
const actual=api.sheetRotation_();
assert.deepEqual(actual.order,['Leo','Declan','Roo','Bailey','Brady','Joel','Smithy']);
assert.equal(actual.next,'Declan');
p.weekly=JSON.stringify({...actual,enabled:true});
day='2026-12-21|1|8';
assert.equal(api.weeklyTick_(new Date()),'opened');
assert.deepEqual(rows[4].slice(1,5),[38,'Declan',100,-100]);
assert.equal(JSON.parse(p.weekly).next,'Roo');
day='2026-12-28|1|8';assert.equal(api.weeklyTick_(new Date()),'opened');
assert.deepEqual(rows[5].slice(1,5),[39,'Roo',100,-100]);
assert.equal(rows[3][4],-120);
console.log('Confirmed live sheet cycle, paired placeholders, Declan next, one person and preserved current stake passed');
