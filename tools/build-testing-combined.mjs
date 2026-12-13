// Build a private, single-file backend from the owner's existing member source.
// The generated source retains the original sheet IDs; do not commit that output.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {Script} from 'node:vm';

export function combineTesting(main, testing) {
  if (!/function route\(req\)/.test(main) || !main.includes("case 'vaultPut'")) throw Error('Expected the existing SutarTech V11 member backend.');
  if (!testing.includes('function tmRegisterGet_(') || !testing.includes('function tmFeedbackPost_(')) throw Error('Testing module is missing its named handlers.');
  const names=[...main.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m=>m[1]);
  const mapping=Object.fromEntries(names.map(name=>[name,'st_'+name+'_']));
  // Only call/declaration identifiers are replaced; quoted action names remain unchanged.
  const pattern=new RegExp('\\b('+names.join('|')+')(?=\\s*\\()','g');
  main=main.replace(pattern,name=>mapping[name]);
  main=main.replace("version: '11.0', cloudVault: true", "version: '11.3', cloudVault: true, testingManager: true");
  testing=testing.replace(/^function doGet\(e\)\{return tmRegisterGet_\(e\)\}\n/m,'')
    .replace(/^function doPost\(e\)\{return tmFeedbackPost_\(e\)\}\n/m,'')
    .replace("if(!id)throw Error('Set TESTING_SHEET_ID in Script Properties first.');return SpreadsheetApp.openById(id)","return id?SpreadsheetApp.openById(id):st_ss_()");
  const entry=`
/* Shared-deployment entry points. Main JSON routes remain compatible. */
function doGet(e) {
  const p=e&&e.parameter||{};
  if(p.health==='testingManager'||p.health==='mytripFeedback')return tmRegisterGet_(e);
  if(p.slug||p.ping)return st_doGet_(e);
  if(!p.app||p.app==='testing')return tmRegisterGet_(e);
  return st_json_({ok:false,error:'Unknown application'});
}
function doPost(e) {
  try {
    const request=JSON.parse(String(e&&e.postData&&e.postData.contents||''));
    if(request&&request.action==='mytripPublicFeedback')return tmFeedbackPost_(e);
    return st_json_(st_route_(request));
  } catch(error) { return st_json_({ok:false,error:String(error&&error.message||error)}); }
}
// These recovery/setup aliases work only for the deploying owner in the editor.
function UPGRADE_V11_3(){tmRequireEditor_();st_UPGRADE_V11_();return 'SutarTech V11.3 ready. Existing accounts and records retained. Deploy a new version.';}
function UPGRADE_V11_2(){return UPGRADE_V11_3();}
function UPGRADE_V11(){return UPGRADE_V11_3();}
function UPGRADE_V7(){return UPGRADE_V11_3();}
function RUN_ALL_SETUP(){return UPGRADE_V11_3();}
function resetPassword(userId,newPassword){tmRequireEditor_();return st_resetPassword_(userId,newPassword);}
`;
  const output=`/** SutarTech V11.3 — member dashboard + Testing Manager email-by-day tracker.
 * Replace the existing consolidated Code.gs; retain all Script properties.
 * Keep one copy of each module; do not append another Testing Manager .gs file.
 * Existing member sessions, password hashes, vaults, TM_ records and links remain compatible.
 * Existing TESTING_SHEET_ID takes priority; otherwise the current main spreadsheet is used.
 * setupTesting is an editor-visible, non-destructive alias; no password or key is generated.
 * Publish a NEW VERSION of the EXISTING deployment to retain shared links.
 */\n${main}\n\n${testing}\n${entry}`;
  new Script(output,{filename:'SutarTech_V11_3_Testing_Fix_Code.gs'});
  return output;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [source,destination]=process.argv.slice(2);
  if(!source||!destination)throw Error('Usage: node tools/build-testing-combined.mjs <existing-private-Code.gs> <private-output.gs>');
  const testing=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../admin/testing/Code.gs'),'utf8');
  writeFileSync(destination,combineTesting(readFileSync(source,'utf8'),testing));
  console.log('Combined backend generated and syntax checked. Main data configuration retained.');
}
