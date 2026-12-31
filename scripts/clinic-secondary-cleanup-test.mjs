import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {config,protectToken} from '../src/lib/clinic-google-drive.mjs';
import {d1OverflowProvider,driveOverflowProvider,providerQueueKey,previewSecondaryCleanup,RECOVERY_TEST_PAYLOAD} from '../src/lib/clinic-overflow-providers.mjs';
import {prepareOverflow} from '../src/lib/clinic-storage-overflow.mjs';
import {maintenanceCutoff} from '../src/lib/clinic-database-maintenance.mjs';
const env={CLINIC_ENCRYPTION_KEY:randomBytes(32).toString('hex'),CLOUDFLARE_ACCOUNT_ID:'fixture-account',CLOUDFLARE_DATABASE_ID:'fixture-db',CLOUDFLARE_API_TOKEN:'synthetic-token',GOOGLE_DRIVE_CLIENT_ID:'fixture.apps.googleusercontent.com',GOOGLE_DRIVE_CLIENT_SECRET:'fixture',GOOGLE_DRIVE_FOLDER_ID:'fixture-clinic-folder'};
const key=providerQueueKey(env),binding='a'.repeat(64),json=x=>new Response(JSON.stringify(x),{status:200});
const envelope=(payload=RECOVERY_TEST_PAYLOAD)=>prepareOverflow({requestToken:randomUUID(),payload},key);
const past=new Date(Date.now()-172800000).toISOString(),fresh=new Date().toISOString();
const nonDummy={...RECOVERY_TEST_PAYLOAD,firstName:'NOT A RECOVERY DUMMY'};
test('D1 scoped cleanup preserves pending, changed-payload synthetic, fresh artifacts and active admission',async()=>{
 const db=new DatabaseSync(':memory:');
 const request=async(url,opts)=>{assert.match(url,/fixture-db\/query$/);const {sql,params}=JSON.parse(opts.body);return json({success:true,result:[{success:true,results:db.prepare(sql).all(...params)}]})};
 try{
 const provider=d1OverflowProvider(env,request,'synthetic');await provider.provision();
 const old=envelope(),pending=envelope(),fake=envelope(nonDummy),recent=envelope();
 const insert=db.prepare('INSERT INTO clinic_storage_overflow_v1 VALUES(?,?,?,?,?)');
 for(const [e,p,c] of [[old,'synthetic',past],[pending,'pending',past],[fake,'synthetic',past],[recent,'synthetic',fresh]])insert.run(e.requestId,e.fingerprint,e.ciphertext,p,c);
 const window=Math.floor(Date.now()/900000),expired=window-200;
 db.prepare('INSERT INTO clinic_overflow_admission_v1 VALUES(?,?,?)').run('global:'+expired,expired,1);
 db.prepare('INSERT INTO clinic_overflow_admission_v1 VALUES(?,?,?)').run('global:'+window,window,1);
 let audit=0;const options={provider,key,source:'d1',binding,cutoff:maintenanceCutoff(),beforeDelete:async()=>{audit++}};
 const preview=await previewSecondaryCleanup(options);assert.equal(preview.eligibleCount,2);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM clinic_storage_overflow_v1').get().n,4);assert.equal(audit,0);
 await assert.rejects(previewSecondaryCleanup({...options,token:'0'.repeat(64)}),/selection changed/);
 await assert.rejects(previewSecondaryCleanup({...options,token:preview.token,beforeDelete:async()=>{throw Error('audit unavailable')}}),/audit unavailable/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM clinic_storage_overflow_v1').get().n,4);
 const result=await previewSecondaryCleanup({...options,token:preview.token});assert.equal(result.removed,2);assert.equal(audit,1);
 assert.deepEqual(db.prepare('SELECT request_id FROM clinic_storage_overflow_v1 ORDER BY request_id').all().map(r=>r.request_id),[pending.requestId,fake.requestId,recent.requestId].sort());
 assert.equal(db.prepare('SELECT window FROM clinic_overflow_admission_v1').get().window,window);
 await assert.rejects(previewSecondaryCleanup({...options,token:preview.token}),/selection changed/);
 }finally{db.close()}
});
test('Drive permanently deletes only exact old app-owned synthetic files in verified clinic folder',async()=>{
 const c=config(env),email='fixture@example.invalid',connection={folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'fixture',email)};
 const files=new Map(),deleted=[];
 function add(id,e,{purpose='synthetic',parents=[c.folderId],createdTime=past,trashed=true,ownedByMe=true}={}){
  const data=JSON.stringify(e);files.set(id,{id,mimeType:'application/octet-stream',parents,createdTime,trashed,ownedByMe,capabilities:{canDelete:true},size:String(Buffer.byteLength(data)),appProperties:{clinicRecordType:'clinic-overflow-v1',clinicPurpose:purpose,clinicRequestId:e.requestId},data});
 }
 add('old-test-file-1',envelope());
 add('pending-file-1',envelope(),{purpose:'pending'});
 add('personal-file-1',envelope(),{parents:['personal-folder']});
 add('not-dummy-file-1',envelope(nonDummy));
 add('new-test-file-1',envelope(),{createdTime:fresh});
 add('shared-test-file-1',envelope(),{ownedByMe:false});
 const request=async(raw,opts={})=>{
  const u=new URL(raw),p=u.pathname;
  if(u.hostname==='oauth2.googleapis.com')return json({access_token:'fixture-access'});
  if(p==='/drive/v3/about')return json({user:{emailAddress:email,me:true}});
  if(p==='/drive/v3/files/'+c.folderId)return json({id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}});
  if(p==='/drive/v3/files'){
   const q=u.searchParams.get('q');assert.match(q,/fixture-clinic-folder.*createdTime.*clinicRecordType.*clinic-overflow-v1.*clinicPurpose.*synthetic/);
   return json({files:[...files.values()].filter(f=>f.parents[0]===c.folderId&&f.appProperties.clinicPurpose==='synthetic'&&f.createdTime===past).map(({data,...m})=>m)});
  }
  const id=p.split('/').at(-1),f=files.get(id);
  assert.notEqual(id,'personal-file-1');assert.notEqual(id,'pending-file-1');
  if(!f)return new Response('',{status:404});
  if(u.searchParams.get('alt')==='media')return new Response(f.data);
  if(opts.method==='DELETE'){assert.equal(id,'old-test-file-1');deleted.push(id);files.delete(id);return new Response(null,{status:204})}
  const {data,...meta}=f;return json(meta);
 };
 const provider=await driveOverflowProvider(connection,env,request,'synthetic');
 let audit=0;const options={provider,key,source:'drive',binding,cutoff:maintenanceCutoff(),beforeDelete:async()=>{audit++}};
 const preview=await previewSecondaryCleanup(options);assert.equal(preview.eligibleCount,1);assert.equal(deleted.length,0);
 await assert.rejects(previewSecondaryCleanup({...options,binding:'b'.repeat(64),token:preview.token}),/selection changed/);
 assert.equal(deleted.length,0);
 const result=await previewSecondaryCleanup({...options,token:preview.token});assert.equal(result.removed,1);assert.equal(audit,1);assert.deepEqual(deleted,['old-test-file-1']);assert.equal(files.size,5);
});
