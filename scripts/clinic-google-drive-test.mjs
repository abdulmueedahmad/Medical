import test from 'node:test';
import assert from 'node:assert/strict';
import {config,begin,readState,protectToken,unprotectToken,chooseFolder,smokeTest,exchange,driveMonitoring,encryptedRecoverySmokeTest,createClinicFolder,safeDriveReason,verifyDriveAccount,authorizedDriveEmail,normalizeDriveEmail} from '../src/lib/clinic-google-drive.mjs';
const c=config({GOOGLE_DRIVE_CLIENT_ID:'test.apps.googleusercontent.com',GOOGLE_DRIVE_CLIENT_SECRET:'dummy',GOOGLE_DRIVE_FOLDER_ID:'dummyfolder123',CLINIC_ENCRYPTION_KEY_V2:'a'.repeat(64)});
const session='b'.repeat(64), t=1700000000000;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
test('OAuth state is session bound and expires',()=>{
 const u=new URL(begin(c,session,false,t));
 assert.equal(u.searchParams.get('redirect_uri'),'https://www.drsharifentclinic.com/api/google-drive/callback');
 assert.equal(u.searchParams.get('scope'),'https://www.googleapis.com/auth/drive.file');
 assert.equal(u.searchParams.get('code_challenge_method'),'S256');
 const s=u.searchParams.get('state');assert.equal(readState(c,s,session,t).allowNew,false);
 assert.throws(()=>readState(c,s,'c'.repeat(64),t));assert.throws(()=>readState(c,s,session,t+600001));
});
test('refresh token encryption',()=>{
 const enc=protectToken(c,'fake-refresh-token');assert.equal(unprotectToken(c,enc),'fake-refresh-token');
 assert.throws(()=>unprotectToken({...c,key:'b'.repeat(64)},enc));
});
test('OAuth requires offline permission',async()=>{
 await assert.rejects(exchange(c,'fake-code','v',async()=>json({access_token:'fake'})));
 const out=await exchange(c,'fake-code','v',async()=>json({access_token:'fake',refresh_token:'r',scope:'https://www.googleapis.com/auth/drive.file'}));assert.equal(out.refresh_token,'r');
});
test('folder creation requires explicit consent',async()=>{
 await assert.rejects(chooseFolder(c,'fake',false,async()=>json({},404)));
 let calls=0;const r=await chooseFolder(c,'fake',true,async()=>++calls===1?json({},404):json({id:'newfolder123',mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}}));assert.equal(r.created,true);
});
test('synthetic file create, read, rename, trash',async()=>{
 let marker,calls=0;
 const result=await smokeTest('fake','dummyfolder123',async(url,opts)=>{
  calls++;assert.equal(opts.headers.Authorization,'Bearer fake');
  if(calls===1){marker=opts.body.match(/clinic-drive-test-[a-f0-9]{24}/)[0];return json({id:'dummyfile123'})}
  if(calls===2){assert.ok(url.endsWith('?alt=media'));return new Response(marker)}
  if(calls===3){assert.equal(JSON.parse(opts.body).name,marker+'-verified.txt');return json({name:marker+'-verified.txt'})}
  assert.equal(JSON.parse(opts.body).trashed,true);return json({trashed:true});
 });assert.equal(calls,4);assert.deepEqual(result,{created:true,read:true,updated:true,trashed:true});
});

test('doctor monitoring uses saved folder and only quota metadata', async()=>{
 const connection={folder_id:'authorizedfolder123',encrypted_refresh_token:protectToken(c,'fake-refresh','clinic@example.com')};
 let calls=0;
 const result=await driveMonitoring(c,connection,async(url,opts)=>{
  calls++;
  if(calls===1){assert.equal(url,'https://oauth2.googleapis.com/token');assert.equal(new URLSearchParams(opts.body).get('grant_type'),'refresh_token');return json({access_token:'fake'})}
  if(calls===2){assert.ok(url.includes('/about?fields='));return json({user:{emailAddress:'clinic@example.com',me:true}})}
  if(calls===3){assert.ok(url.includes('/files/authorizedfolder123'));assert.equal(opts.headers.Authorization,'Bearer fake');return json({id:'authorizedfolder123',mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}})}
  assert.ok(url.includes('/about?fields='));assert.equal(opts.headers.Authorization,'Bearer fake');
  return json({storageQuota:{limit:'15000',usage:'4000',usageInDrive:'2500'},user:{emailAddress:'not returned'}});
 });
 assert.equal(calls,4);assert.deepEqual(result,{accountEmail:'clinic@example.com',capacityBytes:15000,usedBytes:4000,driveUsedBytes:2500,availableBytes:11000});
});
test('monitoring exposes no guessed quota, rejects invalid stored folder and refresh errors',async()=>{
 const connection={folder_id:'authorizedfolder123',encrypted_refresh_token:protectToken(c,'fake-refresh','clinic@example.com')};
 let calls=0;const result=await driveMonitoring(c,connection,async(url,opts)=>++calls===1?json({access_token:'fake'}):calls===2?json({user:{emailAddress:'clinic@example.com',me:true}}):calls===3?json({id:'authorizedfolder123',mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}}):json({storageQuota:{usage:'500'}}));
 assert.equal(result.capacityBytes,null);assert.equal(result.availableBytes,null);
 await assert.rejects(driveMonitoring(c,{...connection,folder_id:'invalid folder'},async()=>{throw Error('must not call')}));
 await assert.rejects(driveMonitoring(c,connection,async()=>json({error:'invalid_client'},401)),e=>e.safeReason==='invalid_client');
});
test('encrypted synthetic file uploads ciphertext, recovers and trashes only the test object',async()=>{
 let name,body,calls=0;
 const result=await encryptedRecoverySmokeTest('fake','authorizedfolder123',async(url,opts)=>{
  calls++;assert.equal(opts.headers.Authorization,'Bearer fake');
  if(calls===1){
   name=opts.body.match(/clinic-encrypted-recovery-test-[a-f0-9]{24}/)[0];
   body=opts.body.match(/Content-Type: text\/plain\r\n\r\n([A-Za-z0-9_-]+)\r\n/)[1];
   assert.ok(body.length>60);assert.doesNotMatch(opts.body,/"synthetic":true/);
   assert.ok(opts.body.includes('authorizedfolder123'));
   return json({id:'dummyfile123'});
  }
  if(calls===2){assert.ok(url.endsWith('?alt=media'));return new Response(body)}
  if(calls===3){assert.equal(JSON.parse(opts.body).name,name+'-verified.enc');return json({name:name+'-verified.enc'})}
  assert.equal(JSON.parse(opts.body).trashed,true);return json({trashed:true});
 });
 assert.equal(calls,4);assert.deepEqual(result,{encrypted:true,restored:true,cleaned:true});
});
test('encrypted recovery test fails closed on tampering and cleans up synthetic object',async()=>{
 let calls=0;
 await assert.rejects(encryptedRecoverySmokeTest('fake','authorizedfolder123',async(url,opts)=>{
  calls++;if(calls===1)return json({id:'dummyfile123'});if(calls===2)return new Response('tampered');
  assert.equal(JSON.parse(opts.body).trashed,true);return json({trashed:true});
 }),/download mismatch/);
 assert.equal(calls,3);
});

const folderMeta={id:'newfolder123',mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}};
test('explicit new folder selection is signed into OAuth state',()=>{
 const u=new URL(begin(c,session,false,t,'new'));
 const state=u.searchParams.get('state');
 assert.equal(readState(c,state,session,t).folderMode,'new');
 assert.equal(readState(c,state,session,t).allowNew,false);
 assert.throws(()=>readState(c,state,'d'.repeat(64),t));
});
test('new folder creation never reads the old configured Drive folder',async()=>{
 let calls=0;
 const result=await createClinicFolder('test-access',async(url,opts)=>{
  calls++;
  assert.ok(url.includes('/drive/v3/files?fields='));
  assert.equal(opts.method,'POST');
  assert.ok(!url.includes(c.folderId));
  assert.deepEqual(JSON.parse(opts.body),{name:'Clinic Secure Storage (website)',mimeType:'application/vnd.google-apps.folder'});
  return json(folderMeta);
 });
 assert.equal(calls,1);
 assert.deepEqual(result,{id:'newfolder123',created:true});
});
test('folder access 403 uses fallback only for specific folder reasons and explicit consent',async()=>{
 const denied=jsonFactory=>async()=>jsonFactory();
 await assert.rejects(chooseFolder(c,'fake',false,denied(()=>json({error:{errors:[{reason:'appNotAuthorizedToFile'}]}},403))),e=>e.safeReason==='appNotAuthorizedToFile');
 let calls=0;
 const result=await chooseFolder(c,'fake',true,async()=>++calls===1?json({error:{errors:[{reason:'insufficientFilePermissions'}]}},403):json(folderMeta));
 assert.equal(calls,2);assert.equal(result.created,true);
 calls=0;
 await assert.rejects(chooseFolder(c,'fake',true,async()=>{calls++;return json({error:{errors:[{reason:'forbidden'}],details:[{reason:'SERVICE_DISABLED'}]}},403)}),e=>e.safeReason==='SERVICE_DISABLED');
 assert.equal(calls,1);
});
test('Google API errors allowlisted, no raw identifiers exposed',()=>{
 assert.equal(safeDriveReason({error:{errors:[{reason:'forbidden',message:'private-account'}],details:[{reason:'ACCESS_TOKEN_SCOPE_INSUFFICIENT'}]}}),'ACCESS_TOKEN_SCOPE_INSUFFICIENT');
 assert.equal(safeDriveReason({error:{errors:[{reason:'secret-user@example.invalid'}],message:'secret id'}}),'drive_request_rejected');
 assert.equal(safeDriveReason({error:{status:'PERMISSION_DENIED'}}),'PERMISSION_DENIED');
});
test('refuse unverified new folder response',async()=>{await assert.rejects(createClinicFolder('fake',async()=>json({...folderMeta,capabilities:{canAddChildren:false}})),/creation not verified/)});


test('dedicated account and prior connection revision are bound to session state',()=>{
 const params=new URL(begin(c,session,false,t,'new',{email:' CLINIC@example.com ',revision:'2026-12-30 12:00:00+00'})).searchParams;
 assert.equal(params.get('prompt'),'select_account consent');
 assert.deepEqual(readState(c,params.get('state'),session,t).account,{email:'clinic@example.com',revision:'2026-12-30 12:00:00+00'});
 assert.throws(()=>begin(c,session,false,t,'configured',{email:'clinic@example.com',revision:null}));
 assert.equal(normalizeDriveEmail('not email'),null);
});
test('Google account mismatch fails before any folder is read or created',async()=>{
 let calls=0;
 await assert.rejects(verifyDriveAccount('dummy','clinic@example.com',async(url,opts)=>{
  calls++;assert.match(url,/about\?fields=/);return json({user:{emailAddress:'other@example.com',me:true}});
 }),e=>e.safeReason==='account_mismatch');
 assert.equal(calls,1);
});
test('legacy saved connection is paused without contacting old Google account',async()=>{
 const legacy=protectToken(c,'old-token');
 assert.equal(authorizedDriveEmail(c,legacy),null);
 let calls=0;
 await assert.rejects(driveMonitoring(c,{folder_id:'oldfolder123',encrypted_refresh_token:legacy},async()=>{calls++;throw Error('must not contact')}),e=>e.safeReason==='account_verification_required');
 assert.equal(calls,0);
});
test('verified account email is encrypted with the refresh token',()=>{
 const enc=protectToken(c,'fake-token','Clinic@example.com');
 assert.equal(authorizedDriveEmail(c,enc),'clinic@example.com');
 assert.equal(unprotectToken(c,enc),'fake-token');
 assert.doesNotMatch(enc,/clinic@example.com/);
});
