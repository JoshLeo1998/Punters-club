import unittest,json
from pathlib import Path
from deploy_production import release,production_source
class Release(unittest.TestCase):
 def setUp(self):
  self.stage=[dict(name='Code',type='SERVER_JS',source="const BOOK='test';"),dict(name='appsscript',type='JSON',source=json.dumps({'webapp':{'access':'MYSELF','executeAs':'USER_DEPLOYING'},'oauthScopes':['sheets']}))]
  self.head=self.stage;self.writes=[];self.version={}
  self.stage_deploy=dict(deploymentId='stage',deploymentConfig={'versionNumber':1},entryPoints=[{'webApp':{'entryPointConfig':{'access':'MYSELF','executeAs':'USER_DEPLOYING'}}}])
  self.prod=None
 def api(self,path,method='GET',data=None):
  if method!='GET':
   self.writes.append((path,method))
   if path=='/content':self.head=data['files']
   elif path=='/versions':self.version[2]=self.head;return {'versionNumber':2}
   elif path=='/deployments':
    self.prod=dict(deploymentId='prod',deploymentConfig=data,entryPoints=[{'webApp':{'entryPointConfig':{'access':'ANYONE_ANONYMOUS','executeAs':'USER_DEPLOYING'},'url':'https://script.google.com/macros/s/PROD/exec'}}]);return self.prod
   return {}
  if path=='/content':return {'files':self.head}
  if path=='/content?versionNumber=1':return {'files':self.stage}
  if path=='/content?versionNumber=2':return {'files':self.version[2]}
  if path=='/deployments':return {'deployments':[self.stage_deploy]}
  if path=='/deployments/prod':return self.prod
  raise ValueError('Unexpected mock request')
 def test_release(self):
  release(self.api,Path('Code.gs').read_text(),'test')
  self.assertEqual(self.head,self.stage)
  code=self.version[2][0]['source']
  self.assertIn("const MODE='production'",code)
  self.assertNotIn('YOUR_PRIVATE_SPREADSHEET_ID',code)
  self.assertEqual(json.loads(self.version[2][1]['source'])['oauthScopes'],['sheets'])
 def test_unpublished(self):
  self.head=[dict(self.stage[0],source='edited'),self.stage[1]]
  with self.assertRaises(ValueError):release(self.api,Path('Code.gs').read_text(),'test')
  self.assertEqual(self.writes,[])
 def test_failed_version_restores(self):
  def fail(path,method='GET',data=None):
   if path=='/versions':raise RuntimeError('API failure')
   return self.api(path,method,data)
  with self.assertRaises(RuntimeError):release(fail,Path('Code.gs').read_text(),'test')
  self.assertEqual(self.head,self.stage)
  self.assertIsNone(self.prod)
if __name__=='__main__':unittest.main()
