"""Publish a separate version in the already-authorised Google project."""
import json,os,re,sys,hashlib,time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError
from deploy import files,require

LIVE_BOOK='1N-oxZ-6afIs2qF5bLkUGtqU9gcrwAfi2K4Cb7jlSS2M'
def production_source(source):
    require("const MODE='staging';" in source and 'YOUR_PRIVATE_SPREADSHEET_ID' in source,'Invalid build.')
    return source.replace("const MODE='staging';","const MODE='production';").replace('YOUR_PRIVATE_SPREADSHEET_ID',LIVE_BOOK).replace('🏇 The Soldiers · TEST','🏇 The Soldiers')

def release(api,source,revision):
    current=files(api('/content'))
    require([(f['name'],f['type']) for f in current]==[('Code','SERVER_JS'),('appsscript','JSON')],'Unexpected project files.')
    deployments=api('/deployments').get('deployments',[])
    stages=[d for d in deployments if d['deploymentConfig'].get('versionNumber') and any(e.get('webApp',{}).get('entryPointConfig',{}).get('access')=='MYSELF' for e in d.get('entryPoints',[]))]
    require(len(stages)==1,'Expected one private staging deployment.')
    require(current==files(api('/content?versionNumber='+str(stages[0]['deploymentConfig']['versionNumber']))),'Review unpublished editor changes.')
    prod=[d for d in deployments if d['deploymentConfig'].get('description','').startswith('Soldiers production')]
    require(len(prod)<=1,'Choose one production deployment.')
    manifest=json.loads(current[1]['source'])
    require(manifest.get('webapp',{}).get('executeAs')=='USER_DEPLOYING','Expected existing owner execution.')
    manifest['webapp']={'access':'ANYONE_ANONYMOUS','executeAs':'USER_DEPLOYING'}
    newfiles=[dict(current[0],source=production_source(source).replace("const SCHEDULER_KEY='PRIVATE_SCHEDULER_KEY';", "const SCHEDULER_KEY='"+os.environ.get('SCHEDULER_KEY','PRIVATE_SCHEDULER_KEY')+"';")),dict(current[1],source=json.dumps(manifest))]
    previous=prod[0]['deploymentConfig']['versionNumber'] if prod else None
    changed=False
    try:
        api('/content','PUT',{'files':newfiles});changed=True
        require(files(api('/content'))==newfiles,'Content mismatch.')
        version=api('/versions','POST',{'description':'Soldiers production '+revision[:12]})['versionNumber']
        require(files(api('/content?versionNumber='+str(version)))==newfiles,'Version mismatch.')
        config={'versionNumber':version,'manifestFileName':'appsscript','description':'Soldiers production '+revision[:12]}
        if prod:
            config=dict(prod[0]['deploymentConfig'],**config)
            deployment=api('/deployments/'+prod[0]['deploymentId'],'PUT',{'deploymentConfig':config})
        else:
            deployment=api('/deployments','POST',config)
        verified=api('/deployments/'+deployment['deploymentId'])
        for attempt in range(5):
            if verified['deploymentConfig']['versionNumber']==version:break
            time.sleep(2)
            verified=api('/deployments/'+deployment['deploymentId'])
        print('Requested production version',version,'Read version',verified['deploymentConfig']['versionNumber'],flush=True)
        require(verified['deploymentConfig']['versionNumber']==version,'Deployment mismatch.')
        apps=[e['webApp'] for e in verified['entryPoints'] if 'webApp' in e]
        require(len(apps)==1 and apps[0]['entryPointConfig']==manifest['webapp'],'Access mismatch.')
        url=apps[0]['url']
        require(re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec',url),'Unexpected URL.')
        Path('production-deployment.json').write_text(json.dumps({'url':url,'deployment_id':deployment['deploymentId'],'version':version,'previous_version':previous,'revision':revision},indent=2))
        print('Production URL: '+url,flush=True)
        print('Production version:',version,'Previous:',previous,flush=True)
    finally:
        if changed:
            api('/content','PUT',{'files':current})
            require(files(api('/content'))==current,'Restore staging editor contents.')
            print('Staging editor restored.',flush=True)

def main():
    cfg=json.loads(os.environ['CLUB_STAGING'])
    os.environ['SCHEDULER_KEY']=hashlib.sha256(('club-weekly:'+cfg['refresh_token']).encode()).hexdigest()
    token_data={k:cfg[k] for k in ('client_id','client_secret','refresh_token')}
    token_data['grant_type']='refresh_token'
    with urlopen('https://oauth2.googleapis.com/token',data=urlencode(token_data).encode(),timeout=25) as r:token=json.load(r)['access_token']
    def api(path,method='GET',data=None):
        req=Request('https://script.googleapis.com/v1/projects/'+cfg['script_id']+path,method=method,
          headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},
          data=None if data is None else json.dumps(data).encode())
        with urlopen(req,timeout=40) as r:return json.load(r)
    release(api,Path('Code.gs').read_text(),os.environ.get('GITHUB_SHA','local'))
if __name__=='__main__':
    try:main()
    except HTTPError as e:sys.exit('Google production API HTTP '+str(e.code))
    except ValueError as e:sys.exit(str(e))
    except Exception as e:sys.exit('Production deployment stopped. '+type(e).__name__)
