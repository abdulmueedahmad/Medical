import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,scryptSync} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {config,protectToken} from '../src/lib/clinic-google-drive.mjs';
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Use an isolated local test environment');
const dir=mkdtempSync(join(tmpdir(),'medical-archive-flow-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'synthetic.sqlite');process.env.CLINIC_ORIGIN='http://localhost:3000';process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
delete process.env.CLINIC_ENCRYPTION_KEY_V2;delete process.env.VERCEL_ENV;delete process.env.CLINIC_REQUIRE_MONGO;
const pass='synthetic-doctor-test-pass',salt=randomBytes(16).toString('hex'),encoded=salt+':'+scryptSync(pass,salt,64).toString('hex');
process.env.CLINIC_DOCTOR_PASSWORD_HASH=encoded;process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';
Object.assign(process.env,{CLOUDFLARE_ACCOUNT_ID:'fixture-account',CLOUDFLARE_DATABASE_ID:'fixture-db',CLOUDFLARE_API_TOKEN:'fixture-token',CLINIC_D1_CAPACITY_BYTES:'10000000',GOOGLE_DRIVE_CLIENT_ID:'fixture.apps.googleusercontent.com',GOOGLE_DRIVE_CLIENT_SECRET:'fixture-secret',GOOGLE_DRIVE_FOLDER_ID:'fixture-clinic-folder'});
const {store}=await import('../src/lib/clinic-store.mjs');const {handle}=await import('../src/lib/clinic-api.mjs');const db=await store();
const realFetch=globalThis.fetch;
const d1=new DatabaseSync(':memory:'),files=new Map(),c=config(),email='fixture@example.invalid',connection={folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'fixture-refresh',email)};
const json=x=>new Response(JSON.stringify(x),{status:200});
let cookie='',moveCalls=0,restoreCalls=0;
async function req(action,data,method=data?'POST':'GET'){
 const path=action.split('?')[0],r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin:'http://localhost:3000','content-type':'application/json',cookie},...(data?{body:JSON.stringify(data)}:{})}),path);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
test('doctor-only prepare, independently verify, move and restore synthetic old visit; missing copy never calls source move',async()=>{
 try{
 db.staffPassword=async()=>encoded;
 const auth=await req('login',{role:'doctor',phone:process.env.CLINIC_DOCTOR_LOGIN_PHONE,password:pass});assert.equal(auth.status,200);cookie=auth.cookie;
 const p=await req('patient',{name:'Synthetic Fixture',phone:'03001234567'});assert.equal(p.status,201);const patientId=p.body.id;
 const v=await req('history',{patientId,visitDate:'2020-01-01',diagnosis:'SYNTHETIC_FIXTURE_ONLY'});assert.equal(v.status,201);const recordId=v.body.id;
 await db.update('records',recordId,{createdAt:'2020-01-01T00:00:00.000Z',archivedAt:'2025-01-01T00:00:00.000Z'});
 const original=await db.get('records',recordId);
 db.driveConnection=async()=>connection;db.medicalArchivePatientClear=async()=>true;
 db.medicalArchivePolicyWrite=async({event})=>{await db.insert('audit',event);return true};
 // Isolated transactional stand-in; production PostgreSQL adapter is separately
 // compiled and uses exact JSONB row equality and a row-locked manifest.
 db.medicalArchiveMove=async({row,index,event})=>db.queueTransaction(async tx=>{assert.deepEqual(row,await tx.get('records',recordId));assert.equal((await tx.get('audit',index.id)).state,'prepared');moveCalls++;await tx.remove('records',recordId);await tx.update('audit',index.id,{state:'moved'});await tx.insert('audit',event);return true});
 db.medicalArchiveRestore=async({row,index,event})=>db.queueTransaction(async tx=>{assert.equal(await tx.get('records',recordId),null);assert.deepEqual(row,original);restoreCalls++;await tx.insert('records',row);await tx.update('audit',index.id,{state:'restored'});await tx.insert('audit',event);return true});
 globalThis.fetch=async(raw,opts={})=>{
  const u=new URL(raw),path=u.pathname;
  if(u.hostname==='api.cloudflare.com'){if(!path.endsWith('/query'))return json({success:true,result:{file_size:100}});const {sql,params}=JSON.parse(opts.body);assert.doesNotMatch(sql,/DELETE|DROP|UPDATE/);return json({success:true,result:[{success:true,results:d1.prepare(sql).all(...params)}]})}
  if(u.hostname==='oauth2.googleapis.com')return json({access_token:'fixture-access'});
  if(path==='/drive/v3/about')return json(u.searchParams.get('fields').startsWith('user')?{user:{emailAddress:email,me:true}}:{storageQuota:{limit:'10000000',usage:'100'}});
  if(path==='/drive/v3/files/'+c.folderId)return json({id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}});
  if(path==='/drive/v3/files'){const q=u.searchParams.get('q');assert.match(q,/fixture-clinic-folder.*clinic-medical-archive-v1/);return json({files:[...files.values()].filter(f=>q.includes(f.appProperties.clinicArchiveId)&&q.includes("value='"+f.appProperties.clinicPurpose+"'")).map(({data,...m})=>m)})}
  if(path==='/upload/drive/v3/files'){const boundary=opts.headers['Content-Type'].split('boundary=')[1],chunks=opts.body.split('--'+boundary),meta=JSON.parse(chunks[1].split('\r\n\r\n')[1].trim()),data=chunks[2].split('\r\n\r\n')[1].trim();assert.ok(!data.includes('SYNTHETIC_FIXTURE_ONLY'));const id='fixture-archive-file-'+(files.size+1);files.set(id,{...meta,id,size:String(Buffer.byteLength(data)),trashed:false,data});return json({id})}
  if(path.startsWith('/drive/v3/files/fixture-archive-file-')){const f=files.get(path.split('/').at(-1));if(!f)return new Response('',{status:404});if(u.searchParams.get('alt')==='media')return new Response(f.data);const {data,...m}=f;return json(m)}
  throw Error('Unexpected synthetic provider request');
 };
 process.env.VERCEL_ENV='production';
 const prep={patientId,recordId,confirm:'PREPARE_REVIEWED_OLD_VISIT'};
 assert.equal((await req('medical-archive-prepare',prep)).status,503);
 assert.equal((await req('medical-archive-policy',{password:'wrong',confirm:'AUTHORIZE_MEDICAL_ARCHIVE'})).status,403);
 const enable=await req('medical-archive-policy',{password:pass,confirm:'AUTHORIZE_MEDICAL_ARCHIVE'});assert.equal(enable.status,200);assert.equal(enable.body.enabled,true);
 const prepared=await req('medical-archive-prepare',prep);assert.equal(prepared.status,200);assert.equal(prepared.body.verifiedCopies,2);assert.deepEqual(await db.get('records',recordId),original);
 const archiveId=prepared.body.archiveId,move={archiveId,password:pass,confirm:'MOVE_VERIFIED_OLD_VISIT'};
 assert.equal((await req('medical-archive-move',{...move,password:'wrong'})).status,403);
 const clinical=[...files.values()].find(f=>f.appProperties.clinicPurpose==='visit');assert.ok(clinical);files.delete(clinical.id);
 assert.equal((await req('medical-archive-move',move)).status,503);assert.equal(moveCalls,0);assert.deepEqual(await db.get('records',recordId),original);
 files.set(clinical.id,clinical);
 const moved=await req('medical-archive-move',move);assert.equal(moved.status,200);assert.equal(moveCalls,1);assert.equal(await db.get('records',recordId),null);
 const view=await req('medical-archive-view',{archiveId,confirm:'VIEW_ARCHIVED_VISIT'});assert.equal(view.status,200);assert.equal(view.body.visit.diagnosis,'SYNTHETIC_FIXTURE_ONLY');
 files.delete(clinical.id); // prove recovery from the one independent remaining authenticated copy
 const restore=await req('medical-archive-restore',{archiveId,password:pass,confirm:'RESTORE_ARCHIVED_VISIT'});assert.equal(restore.status,200);assert.equal(restoreCalls,1);assert.deepEqual(await db.get('records',recordId),original);
 }finally{globalThis.fetch=realFetch;delete process.env.VERCEL_ENV;d1.close();rmSync(dir,{recursive:true,force:true});}
});
