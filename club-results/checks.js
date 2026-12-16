const assert=require('node:assert/strict'),fs=require('fs');
const data={}, sheet=rows=>({rows,getLastRow:()=>rows.length,getRange(r,c,h,w){
  const values=()=>rows.slice(r-1,r-1+h).map(a=>a.slice(c-1,c-1+w));
  return {getFormulas:()=>values().map(row=>row.map(()=>"")),getValues:values,isBlank:()=>values().flat().every(x=>x===''),setValues(v){v.forEach((a,i)=>{rows[r-1+i]??=[];a.forEach((x,j)=>rows[r-1+i][c-1+j]=x)})}}}});
const club=sheet([[],[],['',36,'Joel',100,-100,180,80],['',36,'Smithy',100,-100,'','']]),events=sheet([[]]);
const b={getSheetByName:n=>n==='PC 5'?club:events};
const PropertiesService={getScriptProperties:()=>({getProperty:k=>data[k],getProperties:()=>data,setProperties:o=>Object.assign(data,o),setProperty:(k,v)=>data[k]=v})},SpreadsheetApp={openById:()=>b,flush(){}},LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities={getUuid:()=>crypto.randomUUID()};
const api=eval(fs.readFileSync('Server.js','utf8')+';({report,publish,submitResult,initialise_,organiser})');
api.initialise_();
const [a,z]=api.report().rows,items=[{stake:10000,gross:0}];
assert(!a.open&&z.open);
assert.throws(()=>api.submitResult(a.id,items,[]));
assert.throws(()=>api.submitResult(z.id,[{stake:1,gross:2}],[]));
api.submitResult(z.id,items,['a'.repeat(64)]);
assert.deepEqual(club.rows[3].slice(5),[0,'=F4+E4']);
assert.throws(()=>api.submitResult(z.id,items,[]));
for(const kind of ['Quaddie','Joker']){
 const d={kind,format:'teams',shares:[10000,10000],event:kind+' 1',names:['A','B'],stake:kind==='Quaddie'?20000:10000,rules:'Highest total wins'};
 assert.throws(()=>api.publish('invalid',d));api.publish(data.organiser,d);
 assert.throws(()=>api.publish(data.organiser,d));
 const id=api.report().rows.at(-1).id;
 api.organiser(data.organiser,'lock',id);assert.throws(()=>api.submitResult(id,items,[]));
 api.organiser(data.organiser,'unlock',id);
 assert.throws(()=>api.submitResult(id,items,['a'.repeat(64)]));
 api.submitResult(id,items,[]);
}
console.log('Server checks passed')
data.rotation=JSON.stringify(['Leo','Roo','Joel','Smithy']);
assert.throws(()=>api.organiser('bad','rotate'));
club.rows[3][6]=-100;
club.rows.push(...[37,37,38,38].map(n=>['',n,'','','','','']));
api.organiser(data.organiser,'rotate');
assert.deepEqual(club.rows.slice(4,6).map(x=>x.slice(1,5)),[[37,'Leo',100,-100],[37,'Roo',100,-100]]);
assert.throws(()=>api.organiser(data.organiser,'rotate'),/outstanding/);
const pair=api.report().rows.filter(r=>r.event==='Week 37');
assert.equal(pair.length,2);
for (const gross of [-1,0.5,NaN,'10']) assert.throws(()=>api.submitResult(pair[0].id,[{stake:10000,gross}],[]));
api.submitResult(pair[0].id,[{stake:2550,gross:8599},{stake:7450,gross:5000}],[]);
assert.deepEqual(club.rows[4].slice(5),[135.99,'=F5+E5']);
club.rows[4][6]=35.99;
api.submitResult(pair[1].id,items,[]);club.rows[5][6]=-100;
api.organiser(data.organiser,'rotate');
assert.deepEqual(club.rows.slice(6,8).map(x=>x[2]),['Joel','Smithy']);
assert(!api.report('PC4').rows.some(x=>x.open));
const d={event:'Joker 14',kind:'Joker',rules:'Club round',stake:10000,names:['Leo','Roo']};
assert.throws(()=>api.publish(data.organiser,{...d,names:['Leo','leo']}));
assert.throws(()=>api.publish(data.organiser,{...d,names:['=1+1']}));
api.publish(data.organiser,d);
const first=api.report().rows.at(-2);
api.submitResult(first.id,items,[]);
assert.deepEqual(events.rows.at(-2).slice(5,7),[0,'=F6-E6']);
assert.equal(Object.keys(data).filter(k=>k.startsWith('log_')).length,6);
console.log('Rotation, amounts, archive and event checks passed')

const q={...d,kind:'Quaddie',event:'Flat',format:'one',names:['Club']};
api.publish(data.organiser,q);
const flat=api.report().rows.filter(x=>x.event==='Flat');
assert.equal(flat.length,1);assert.equal(flat[0].stake,10000);
api.submitResult(flat[0].id,[{stake:10000,gross:14500}],[]);
assert.deepEqual(events.rows.at(-1).slice(4,7),[100,145,'=F8-E8']);
const team={...q,event:'Split',format:'teams',names:['A','B','C'],shares:[3334,3333,3333]};
assert.throws(()=>api.publish(data.organiser,{...team,shares:[10000,10000,10000]}));
api.publish(data.organiser,team);
assert.deepEqual(api.report().rows.filter(x=>x.event==='Split').map(x=>x.stake),team.shares);
console.log('Quaddie accounting passed')
