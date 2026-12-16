#!/bin/bash
set -eu
umask 077
repo=JoshLeo1998/Punters-club
branch=staging/club-results
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
for tool in node npx gh; do
  command -v "$tool" >/dev/null || { echo "Missing $tool. Install Node.js 22+ and GitHub CLI first."; exit 1; }
done
node -e 'if (+process.versions.node.split(".")[0]<22) process.exit(1)' || { echo 'Please install Node.js 22 or later.'; exit 1; }
gh auth status -h github.com >/dev/null 2>&1 || gh auth login --web -h github.com
test "$(gh api user --jq .login | tr '[:upper:]' '[:lower:]')" = joshleo1998 || { echo 'Select your personal JoshLeo1998 account in GitHub CLI.'; exit 1; }
echo "This connects the existing private Soldiers staging web app to GitHub Actions."
echo "Only run this if you trust all writers to $repo. The authorisation can manage Apps Script projects across your account."
echo 'Enable the Google Apps Script API at https://script.google.com/home/usersettings'
read -r -p 'Paste your Apps Script editor URL or Script ID here, then press Return: ' editor
id=$(printf '%s' "$editor" | sed -E 's@^https://script.google.com/.*projects/([^/]+).*@\1@')
[[ "$id" =~ ^[A-Za-z0-9_-]{20,}$ ]] || { echo 'Use the editor URL, not the web app URL.'; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
printf '{"scriptId":"%s","rootDir":"."}\n' "$id" > .clasp.json
printf '%s\n' '{"timeZone":"Australia/Sydney","runtimeVersion":"V8","oauthScopes":["https://www.googleapis.com/auth/script.projects","https://www.googleapis.com/auth/script.deployments","https://www.googleapis.com/auth/userinfo.email"]}' > appsscript.json
npx --yes @google/clasp@3.4.1 --auth "$tmp/auth.json" login --use-project-scopes
node - "$id" <<'JS'
const fs=require('node:fs');
(async()=>{
 const script_id=process.argv[2];
 const {access_token,refresh_token,client_id,client_secret}=JSON.parse(fs.readFileSync('auth.json')).tokens.default;
 if(!refresh_token||!client_id||!client_secret||!access_token)throw Error();
 async function google(path){
   const res=await fetch('https://script.googleapis.com/v1/projects/'+script_id+path,{headers:{Authorization:'Bearer '+access_token},redirect:'error'});
   if(!res.ok)throw Error();
   return res.json()
 }
 const head=await google('/content');
 const code=head.files.find(f=>f.name==='Code')?.source||'';
 if(!code.includes('The Soldiers - STAGING - Test only')||!code.includes('function setupTest()'))throw Error();
 const {deployments}=await google('/deployments');
 const targets=deployments.filter(d=>d.deploymentConfig.versionNumber && d.entryPoints?.some(e=>e.webApp?.entryPointConfig?.access==='MYSELF'&&e.webApp.entryPointConfig.executeAs==='USER_DEPLOYING'));
 if(targets.length!==1)throw Error();
 const deployment_id=targets[0].deploymentId;
 fs.writeFileSync('settings',JSON.stringify({script_id,deployment_id,client_id,client_secret,refresh_token}),{mode:0o600});
 console.log('Verified one private staging deployment.');
})().catch(()=>{console.error('Could not verify the Google connection. Check the API switch, project and private deployment. No secret uploaded.');process.exitCode=1});
JS
read -r -p 'Save the Google credential to the club-staging GitHub environment and retry the deployment? [y/N] ' answer
[[ "$answer" = y || "$answer" = Y ]] || exit 0
gh secret set CLUB_STAGING -R "$repo" --env club-staging < settings
run=$(gh run list -R "$repo" --branch "$branch" --workflow club-staging.yml --limit 1 --json databaseId --jq '.[0].databaseId // empty' 2>/dev/null || true)
if [ -z "$run" ]; then
 run=$(gh run list -R "$repo" --branch "$branch" --limit 30 --json databaseId,workflowName --jq '[.[]|select(.workflowName=="Club staging")][0].databaseId // empty')
fi
test -n "$run" || { echo 'Secret saved. Retry the Club staging job on GitHub.'; exit 1; }
gh run rerun "$run" --failed -R "$repo"
gh run watch "$run" --exit-status -R "$repo"
