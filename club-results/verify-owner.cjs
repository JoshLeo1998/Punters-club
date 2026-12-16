const fs=require('fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('Code.gs','utf8');
let current='owner@test.invalid',owner=current;
const Session={getActiveUser:()=>({getEmail:()=>current})},SpreadsheetApp={openById:()=>({getOwner:()=>owner?{getEmail:()=>owner}:null})};
const secret='x'.repeat(64),PropertiesService={getScriptProperties:()=>({getProperty:k=>k==='organiser'?secret:null})};
const api=eval(src+';({canManage,admin_,organiser,publish,remind,setupTest,PAGE})');
assert(api.canManage(''));api.admin_('');
for(current of ['','other@test.invalid',null]){
 assert(!api.canManage(''));assert(!api.canManage('invalid'));assert(api.canManage(secret));
 for(const f of [api.organiser,api.publish,api.remind])assert.throws(()=>f(''),/organiser link/);
}
current=owner;owner=null;assert(!api.canManage(''));assert(api.canManage(secret));
for(const m of api.PAGE.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
console.log('Owner, member, unknown, invalid key, valid CEO, missing owner, inline JS checks passed')
