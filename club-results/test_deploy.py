import unittest,json
from pathlib import Path
from deploy import deploy

class Stage(unittest.TestCase):
    def setUp(self):
        self.access={'access':'MYSELF','executeAs':'USER_DEPLOYING'}
        self.source=Path('Code.gs').read_text()
        self.files=[dict(name='Code',type='SERVER_JS',source=self.source.replace('YOUR_PRIVATE_SPREADSHEET_ID','testbook')+'// prior'),dict(name='appsscript',type='JSON',source=json.dumps({'webapp':self.access}))]
        self.saved=self.files
        self.version=8
        self.writes=[]
    def api(self,path,method='GET',data=None):
        if method!='GET':
            self.writes.append(path)
            if path=='/content': self.files=data['files']
            if path=='/versions': return {'versionNumber':9}
            if path=='/deployments/test': self.version=data['deploymentConfig']['versionNumber']
            return {}
        if path.startswith('/content'):
            return {'files':self.saved if path.endswith('=8') else self.files}
        return {'deploymentConfig':{'versionNumber':self.version},'entryPoints':[{'webApp':{'entryPointConfig':self.access}}]}
    def run_deploy(self):
        deploy(self.api,'test',self.source)
    def test_update(self):
        self.run_deploy()
        self.assertEqual(self.writes,['/content','/versions','/deployments/test'])
        self.assertIn("BOOK='testbook'",self.files[0]['source'])
        self.assertEqual(self.saved[1],self.files[1])
        self.run_deploy()
        self.assertEqual(len(self.writes),3)
    def blocked(self):
        with self.assertRaises(ValueError): self.run_deploy()
        self.assertFalse(self.writes)
    def test_public(self):
        self.access['access']='ANYONE';self.blocked()
    def test_unpublished(self):
        self.files=[dict(self.files[0],source='new'),self.files[1]];self.blocked()
    def test_other_script(self):
        self.files[0]['source']='other';self.blocked()
    def test_extra_files(self):
        self.files.append(dict(name='Extra',type='HTML',source=''));self.blocked()
if __name__=='__main__':unittest.main()
