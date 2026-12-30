import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {config,protectToken} from '../src/lib/clinic-google-drive.mjs';
import {d1OverflowProvider,driveOverflowProvider,runProviderRecoveryCheck,providerQueueKey} from '../src/lib/clinic-overflow-providers.mjs';
const env={CLINIC_D1_REPLICA_KEY:'invalid-test-only-key',CLINIC_ENCRYPTION_KEY:randomBytes(32).toString('hex'),CLOUDFLARE_ACCOUNT_ID:'fixture-account',CLOUDFLARE_DATABASE_ID:'fixture-db',CLOUDFLARE_API_TOKEN:'synthetic-token',GOOGLE_DRIVE_CLIENT_ID:'fixture.apps.googleusercontent.com',GOOGLE_DRIVE_CLIENT_SECRET:'fixture',GOOGLE_DRIVE_FOLDER_ID:'fixture-clinic-folder'};
const key=providerQueueKey(env),json=x=>new Response(JSON.stringify(x),{status:200});
test('real D1 adapter provisions isolated queue, stores ciphertext and removes only exact dummy row',async()=>{
 let provisioned=false,deleted=false;const rows=new Map();
 const request=async(url,opts)=>{
  assert.match(url,/fixture-db\/query$/);const {sql,params}=JSON.parse(opts.body);let results=[];
  if(sql.startsWith('CREATE TABLE'))provisioned=true;
  else if(sql.startsWith('INSERT INTO')){assert.ok(provisioned);assert.equal(params[3],'synthetic');assert.equal(params[2].includes('SYNTHETIC ONLY'),false);rows.set(params[0],{request_id:params[0],fingerprint:params[1],ciphertext:params[2],purpose:params[3]});}
  else if(sql.startsWith('SELECT')){const row=rows.get(params[0]);if(row)results=[row]}
  else if(sql.startsWith('DELETE')){assert.match(sql,/purpose='synthetic'/);const row=rows.get(params[0]);assert.equal(row.fingerprint,params[1]);assert.equal(row.ciphertext,params[2]);rows.delete(params[0]);deleted=true;results=[{request_id:params[0]}]}
  else throw Error('Unexpected SQL');
  return json({success:true,result:[{success:true,results}]});
 };
 const r=await runProviderRecoveryCheck({name:'d1',createProvider:async()=>d1OverflowProvider(env,request,'synthetic'),key});assert.deepEqual(r,{status:'verified',created:true,restored:true,cleaned:true});assert.equal(rows.size,0);assert.equal(deleted,true);
});
test('real Drive adapter uses only app-marked clinic folder, verifies encrypted download, trashes exact test file',async()=>{
 const c=config(env),email='fixture@example.invalid';const conn={folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'fixture-refresh',email)};
 const files=new Map();let creates=0,trash=0;
 const request=async(raw,opts={})=>{
  const u=new URL(raw);const p=u.pathname;
  if(u.hostname==='oauth2.googleapis.com')return json({access_token:'fixture-access'});
  if(p==='/drive/v3/about')return json({user:{emailAddress:email,me:true}});
  if(p==='/drive/v3/files/'+c.folderId)return json({id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}});
  if(p==='/drive/v3/files'){assert.match(u.searchParams.get('q'),/fixture-clinic-folder.*clinicRecordType.*clinic-overflow-v1.*clinicPurpose.*synthetic/);return json({files:[...files.values()].filter(f=>!f.trashed).map(({data,...m})=>m)})}
  if(p==='/upload/drive/v3/files'){
   const boundary=opts.headers['Content-Type'].split('boundary=')[1];const chunks=opts.body.split('--'+boundary);
   const meta=JSON.parse(chunks[1].split('\r\n\r\n')[1].trim());const data=chunks[2].split('\r\n\r\n')[1].trim();
   assert.deepEqual(meta.parents,[c.folderId]);assert.equal(meta.appProperties.clinicPurpose,'synthetic');assert.equal(data.includes('SYNTHETIC ONLY'),false);
   const id='synthetic-file-id';files.set(id,{...meta,id,size:String(Buffer.byteLength(data)),trashed:false,data});creates++;return json({id});
  }
  if(p==='/drive/v3/files/synthetic-file-id'){
   const f=files.get('synthetic-file-id');if(u.searchParams.get('alt')==='media')return new Response(f.data);
   if(opts.method==='PATCH'){assert.deepEqual(JSON.parse(opts.body),{trashed:true});f.trashed=true;trash++;return json({id:f.id,trashed:true})}
   const {data,...meta}=f;return json(meta);
  }
  throw Error('Unexpected provider access');
 };
 const r=await runProviderRecoveryCheck({name:'drive',createProvider:()=>driveOverflowProvider(conn,env,request,'synthetic'),key});assert.deepEqual(r,{status:'verified',created:true,restored:true,cleaned:true});assert.equal(creates,1);assert.equal(trash,1);
});
test('provider failure yields not verified, never a success receipt',async()=>{
 const r=await runProviderRecoveryCheck({name:'d1',key,createProvider:async()=>{throw Error('not connected')}});
 assert.deepEqual(r,{status:'not_verified',stage:'connection',created:false,restored:false,cleaned:false});
});

test('overflow key uses the active clinic root, independent of malformed or rotated D1 replica secret',()=>{
 const v2=randomBytes(32).toString('hex');
 const active={...env,CLINIC_ENCRYPTION_KEY_V2:v2};
 assert.equal(providerQueueKey(active),providerQueueKey({...active,CLINIC_D1_REPLICA_KEY:'different-invalid-value'}));
 assert.notEqual(providerQueueKey(active),providerQueueKey({...active,CLINIC_ENCRYPTION_KEY_V2:randomBytes(32).toString('hex')}));
 assert.notEqual(providerQueueKey(active),v2);
 assert.throws(()=>providerQueueKey({...active,CLINIC_ENCRYPTION_KEY_V2:'malformed'}));
});
test('D1 actual SQL schema, admission limits, review and receipt markers work against isolated SQLite',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(':memory:');
 const {prepareOverflow}=await import('../src/lib/clinic-storage-overflow.mjs');const {randomUUID}=await import('node:crypto');
 const request=async(url,opts)=>{
  if(!url.endsWith('/query'))return json({success:true,result:{file_size:99}});
  const {sql,params}=JSON.parse(opts.body);const results=db.prepare(sql).all(...params);return json({success:true,result:[{success:true,results}]});
 };
 try{
  const d1=d1OverflowProvider({...env,CLINIC_D1_CAPACITY_BYTES:'1000'},request,'synthetic');await d1.provision();
  const p=d1OverflowProvider({...env,CLINIC_D1_CAPACITY_BYTES:'1000'},request,'pending');assert.equal(await p.capacityAvailable(),true);
  const scope='a'.repeat(64);for(let i=0;i<10;i++)assert.equal(await p.admit(scope,100),true);assert.equal(await p.admit(scope,100),false);
  const e=prepareOverflow({requestToken:randomUUID(),payload:{consent:true,urgency:'routine',firstName:'Synthetic',lastName:'Fixture',phone:'+920000000000',service:'Clinic appointment',preferredDate:'2030-01-01',preferredTime:'16:00'}},key);
  await p.putIfAbsent(e);assert.equal((await p.listPending()).length,1);await p.markReview(e);assert.equal((await p.listPending()).length,0);assert.equal((await p.listReview()).length,1);assert.equal(await p.retryReview(e),true);assert.equal((await p.listPending()).length,1);await p.markImported(e);assert.equal((await p.listPending()).length,0);assert.deepEqual(await p.get(e.requestId),e);
 }finally{db.close();}
});
test('Drive pending and review queries are clinic-folder scoped; marker changes retain every encrypted source',async()=>{
 const {prepareOverflow}=await import('../src/lib/clinic-storage-overflow.mjs');const {randomUUID}=await import('node:crypto');
 const e=prepareOverflow({requestToken:randomUUID(),payload:{consent:true,urgency:'routine',firstName:'Synthetic',lastName:'Fixture',phone:'+920000000000',service:'Clinic appointment',preferredDate:'2030-01-01',preferredTime:'16:00'}},key);
 const c=config(env),email='fixture@example.invalid',conn={folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'fixture-refresh',email)};
 const data=JSON.stringify(e),meta={id:'fixture-pending-file',mimeType:'application/octet-stream',parents:[c.folderId],trashed:false,size:String(Buffer.byteLength(data)),appProperties:{clinicRecordType:'clinic-overflow-v1',clinicRequestId:e.requestId,clinicPurpose:'pending'}};
 const request=async(raw,opts={})=>{
  const u=new URL(raw),p=u.pathname;
  if(u.hostname==='oauth2.googleapis.com')return json({access_token:'fixture-access'});
  if(p==='/drive/v3/about')return json({user:{emailAddress:email,me:true}});
  if(p==='/drive/v3/files/'+c.folderId)return json({id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}});
  if(p==='/drive/v3/files'){
   const q=u.searchParams.get('q');assert.match(q,/fixture-clinic-folder.*clinicRecordType.*clinic-overflow-v1/);
   const prop=meta.appProperties;
   const hidden=(q.includes("not appProperties has { key='clinicImported'")&&prop.clinicImported==='1')||(q.includes("not appProperties has { key='clinicReview'")&&prop.clinicReview==='1')||(!q.includes("not appProperties has { key='clinicReview'")&&q.includes("appProperties has { key='clinicReview'")&&prop.clinicReview!=='1');
   return json({files:hidden?[]:[meta]});
  }
  if(p==='/drive/v3/files/'+meta.id){
   if(u.searchParams.get('alt')==='media')return new Response(data);
   if(opts.method==='PATCH'){const body=JSON.parse(opts.body);assert.deepEqual(Object.keys(body),['appProperties']);Object.assign(meta.appProperties,body.appProperties);return json({id:meta.id,appProperties:meta.appProperties})}
   assert.notEqual(opts.method,'DELETE');return json(meta);
  }
  throw Error('Unexpected access');
 };
 const p=await driveOverflowProvider(conn,env,request,'pending');
 assert.equal((await p.listPending()).length,1);await p.markReview(e,key);assert.equal((await p.listPending()).length,0);assert.equal((await p.listReview()).length,1);await p.retryReview(e,key);assert.equal((await p.listReview()).length,0);await p.markImported(e,key);assert.equal((await p.listPending()).length,0);assert.deepEqual(await p.get(e.requestId),e);assert.equal(meta.trashed,false);
});
