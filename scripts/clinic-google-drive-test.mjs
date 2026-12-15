import test from 'node:test';
import assert from 'node:assert/strict';
import {config,begin,readState,protectToken,unprotectToken,chooseFolder,smokeTest,exchange} from '../src/lib/clinic-google-drive.mjs';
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
 let calls=0;const r=await chooseFolder(c,'fake',true,async()=>++calls===1?json({},404):json({id:'newfolder123'}));assert.equal(r.created,true);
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
