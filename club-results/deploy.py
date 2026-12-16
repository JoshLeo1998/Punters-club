"""Deploy only to a pre-existing, owner-only Soldiers test web app."""
import json, os, re, sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError

def require(ok, message):
    if not ok:
        raise ValueError(message)

def private(config):
    return config.get('access') == 'MYSELF' and config.get('executeAs') == 'USER_DEPLOYING'

def files(result):
    return sorted([{k:f[k] for k in ('name','type','source')} for f in result['files']],key=lambda f:f['name'])

def deploy(api, deployment, source):
    target='/deployments/'+deployment
    old=api(target)
    version=old['deploymentConfig']['versionNumber']
    apps=[e['webApp'] for e in old['entryPoints'] if 'webApp' in e]
    require(len(apps)==1 and private(apps[0]['entryPointConfig']), 'Expected a private staging web app.')
    url=apps[0].get('url','')
    if re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec',url):
        print('Private staging URL: '+url,flush=True)
    current=files(api('/content'))
    require(current==files(api('/content?versionNumber='+str(version))), 'Unpublished editor changes. Review before deploying.')
    require([(f['name'], f['type']) for f in current]==[('Code','SERVER_JS'),('appsscript','JSON')], 'Unexpected project files.')
    manifest=json.loads(current[1]['source'])
    require(private(manifest.get('webapp',{})), 'Review webapp settings in manifest.')
    code=current[0]['source']
    book=re.search(r"^const BOOK='([A-Za-z0-9_-]+)';",code,re.M)
    require(book and 'The Soldiers - STAGING - Test only' in code and 'function setupTest()' in code, 'Wrong staging project.')
    require('YOUR_PRIVATE_SPREADSHEET_ID' in source and 'The Soldiers - STAGING - Test only' in source,'Invalid staging build.')
    updated=source.replace('YOUR_PRIVATE_SPREADSHEET_ID',book[1])
    if updated.strip()==code.strip():
        print('Staging is already current.')
        return
    print('Previous private version',version,flush=True)
    newfiles=[dict(current[0], source=updated),current[1]]
    api('/content','PUT',{'files':newfiles})
    require(files(api('/content'))==newfiles,'Verify editor contents before retrying.')
    version_new=api('/versions','POST',{'description':'Club staging '+os.environ.get('GITHUB_SHA','local')[:12]})['versionNumber']
    require(files(api('/content?versionNumber='+str(version_new)))==newfiles,'Version mismatch.')
    require(api(target)['deploymentConfig']['versionNumber']==version,'Deployment changed.')
    config=dict(old['deploymentConfig'],versionNumber=version_new)
    api(target,'PUT',{'deploymentConfig':config})
    after=api(target)
    require(after['deploymentConfig']['versionNumber']==version_new and after['entryPoints']==old['entryPoints'],'Verify deployment manually.')
    print('Verified private version',version_new)

def main():
    raw=os.getenv('CLUB_STAGING')
    if not raw:
        sys.exit('Staging is not connected. Configure CLUB_STAGING before retrying. No Google changes.')
    cfg=json.loads(raw)
    for k in ('script_id','deployment_id'):
        require(re.fullmatch('[a-zA-Z0-9_-]+',cfg[k]),'Invalid project or deployment ID.')
    fields={k:cfg[k] for k in ['client_id','client_secret','refresh_token']}
    fields['grant_type']='refresh_token'
    with urlopen('https://oauth2.googleapis.com/token',data=urlencode(fields).encode(),timeout=25) as response:
        token=json.load(response)['access_token']
    def api(path, method='GET', data=None):
        req=Request('https://script.googleapis.com/v1/projects/'+cfg['script_id']+path,
                    method=method,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},
                    data=None if data is None else json.dumps(data).encode())
        with urlopen(req,timeout=35) as response:
            return json.load(response)
    deploy(api,cfg['deployment_id'],Path('Code.gs').read_text())

if __name__=='__main__':
    try:
        main()
    except HTTPError as e:
        try:
            error=json.load(e).get('error',{})
            message=str(error.get('message','')).lower()
            reasons={str(d.get('reason','')) for d in error.get('details',[]) if isinstance(d,dict)}
        except Exception:
            message=''; reasons=set()
        if 'has not enabled' in message or 'disabled' in message or 'accessnotconfigured' in message or 'SERVICE_DISABLED' in reasons:
            sys.exit('GOOGLE_API_DISABLED: Enable Google Apps Script API in the owner account settings.')
        if 'scope' in message or 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' in reasons:
            sys.exit('GOOGLE_SCOPE_MISSING: Google credential lacks a required Apps Script scope.')
        if 'caller does not have permission' in message or 'permission denied' in message:
            sys.exit('GOOGLE_PERMISSION_DENIED: Check project edit access for the authorising account.')
        sys.exit('Google API HTTP '+str(e.code)+'. Google rejected this API operation. No credentials logged.')
    except Exception as e:
        sys.exit(str(e) if type(e) is ValueError else 'Review staging configuration and project state. '+type(e).__name__)
