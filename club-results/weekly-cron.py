import json,os,time,hmac,hashlib,sys
from urllib.request import Request,urlopen
from urllib.parse import urlencode

def main():
 cfg=json.loads(os.environ['CLUB_STAGING'])
 credentials={k:cfg[k] for k in ('client_id','client_secret','refresh_token')}
 credentials['grant_type']='refresh_token'
 with urlopen('https://oauth2.googleapis.com/token',data=urlencode(credentials).encode(),timeout=25) as r:
  token=json.load(r)['access_token']
 req=Request('https://script.googleapis.com/v1/projects/'+cfg['script_id']+'/deployments',headers={'Authorization':'Bearer '+token})
 with urlopen(req,timeout=30) as r:deployments=json.load(r)['deployments']
 targets=[d for d in deployments if d['deploymentConfig'].get('description','').startswith('Soldiers production')]
 if not targets:
  print('Production is not connected yet.');return
 if len(targets)!=1:raise ValueError()
 url=next(e['webApp']['url'] for e in targets[0]['entryPoints'] if 'webApp' in e)
 timestamp=int(time.time()*1000)
 key=hashlib.sha256(('club-weekly:'+cfg['refresh_token']).encode()).hexdigest()
 signature=hmac.new(key.encode(),(str(timestamp)+'|weekly').encode(),hashlib.sha256).hexdigest()
 req=Request(url,data=json.dumps({'timestamp':timestamp,'signature':signature}).encode(),headers={'Content-Type':'application/json'})
 with urlopen(req,timeout=60) as r:result=json.load(r)
 if not result.get('ok'):raise ValueError()
 print('Weekly rotation:',result['result'])
 if result.get('rotation'):
  status=result['rotation'];print('Enabled:',status['enabled'],'Next:',status['next'],'Timezone:',status['timezone'])
if __name__=='__main__':
 try:main()
 except Exception as e:sys.exit('Weekly rotation needs attention. '+type(e).__name__)
