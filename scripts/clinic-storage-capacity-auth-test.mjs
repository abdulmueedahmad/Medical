import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import {maintenanceCutoff} from '../src/lib/clinic-database-maintenance.mjs';
import {config,protectToken} from '../src/lib/clinic-google-drive.mjs';

// Isolated SQLite auth test with stub maintenance methods. Never access a real DB.
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Use an isolated local environment');
const dir=mkdtempSync(join(tmpdir(),'clinic-maintenance-auth-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'clinic.sqlite');
process.env.CLINIC_ORIGIN='http://localhost:3000';
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
delete process.env.CLINIC_REQUIRE_MONGO;
for(const role of ['admin','doctor']){const salt=randomBytes(16).toString('hex');process.env[`CLINIC_${role.toUpperCase()}_PASSWORD_HASH`]=salt+':'+scryptSync(role+'-test-pass',salt,64).toString('hex');}
const {handle}=await import('../src/lib/clinic-api.mjs');
const {store}=await import('../src/lib/clinic-store.mjs');
const db=await store();
async function request(action,method='GET',payload,cookie='',origin='http://localhost:3000'){
 const r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin,'content-type':'application/json',cookie},...(payload?{body:JSON.stringify(payload)}:{})}),action.split('?')[0]);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
async function login(role){const r=await request('login','POST',{role,phone:process.env[`CLINIC_${role.toUpperCase()}_LOGIN_PHONE`],password:role+'-test-pass'});assert.equal(r.status,200);return r.cookie;}


test('Admin sees read-only aggregate quota; doctor keeps account identity and controls and disk-full maintenance remains authenticated',async()=>{
 const originalFetch=globalThis.fetch;
 try{
  const admin=await login('admin'),doctor=await login('doctor');
  process.env.GOOGLE_DRIVE_CLIENT_ID='synthetic.apps.googleusercontent.com';
  process.env.GOOGLE_DRIVE_CLIENT_SECRET='synthetic-not-real';
  process.env.GOOGLE_DRIVE_FOLDER_ID='synthetic-folder-id';
  const c=config(),email='fixture@example.invalid';
  db.driveConnection=async()=>({folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'synthetic-refresh',email),verified_at:new Date()});
  db.storageMetrics=async()=>({usedBytes:100,itemBytes:90,counts:{}});
  process.env.CLINIC_DATABASE_CAPACITY_BYTES='100';
  globalThis.fetch=async(url)=>{
   const u=new URL(url);let result;
   if(u.hostname==='oauth2.googleapis.com')result={access_token:'fixture'};
   else if(u.hostname==='www.googleapis.com'&&u.pathname==='/drive/v3/about'){
    result=u.searchParams.get('fields').startsWith('user')?{user:{emailAddress:email,me:true}}:{storageQuota:{limit:'1000',usage:'1000',usageInDrive:'100'}};
   }else if(u.hostname==='www.googleapis.com'&&u.pathname==='/drive/v3/files/'+c.folderId)result={id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}};
   else throw Error('Unexpected external request');
   return new Response(JSON.stringify(result),{status:200});
  };
  assert.equal((await request('storage-drive-signal')).status,401);
  assert.equal((await request('google-drive-monitoring','GET',undefined,admin)).status,403);
  const consent={confirm:'TEST_SYNTHETIC_STORAGE_ONLY'};
  assert.equal((await request('storage-recovery-test','POST',consent)).status,401);
  assert.equal((await request('storage-recovery-test','POST',consent,admin)).status,403);
  assert.equal((await request('storage-overflow-policy','GET',undefined,admin)).status,403);
  assert.equal((await request('storage-overflow-policy','POST',{confirm:'ENABLE_ROUTINE_ENCRYPTED_OVERFLOW'},admin)).status,403);
  assert.equal((await request('storage-overflow-reconcile','POST',{confirm:'RECONCILE_ROUTINE_REQUESTS_ONLY'},admin)).status,403);
  assert.equal((await request('storage-overflow-review','POST',{confirm:'VIEW_ROUTINE_OVERFLOW_REVIEW'},admin)).status,403);
  for(const role of ['',admin]){
   const status=role?403:401;
   assert.equal((await request('secondary-storage-maintenance?source=d1','GET',undefined,role)).status,status);
   assert.equal((await request('secondary-storage-maintenance','POST',{confirm:'RECLAIM_SECONDARY_TECHNICAL_ONLY',source:'drive'},role)).status,status);
  }
  assert.equal((await request('secondary-storage-maintenance','POST',{source:'drive',confirm:'DELETE_ALL'},doctor)).status,400);
  assert.equal((await request('secondary-storage-maintenance','POST',{source:'drive',confirm:'RECLAIM_SECONDARY_TECHNICAL_ONLY'},doctor,'https://untrusted.invalid')).status,403);
  assert.equal((await request('secondary-storage-maintenance?source=d1','GET',undefined,doctor)).status,503);
  for(const role of ['',admin]){
   const status=role?403:401;
   for(const action of ['medical-archive-policy','medical-archive-list?patientId=synthetic'])assert.equal((await request(action,'GET',undefined,role)).status,status);
   for(const action of ['medical-archive-policy','medical-archive-prepare','medical-archive-move','medical-archive-view','medical-archive-restore'])assert.equal((await request(action,'POST',{confirm:'TEST_ONLY'},role)).status,status);
  }
  assert.equal((await request('medical-archive-policy','GET',undefined,doctor)).status,503);


  assert.equal((await request('storage-overflow-public-status')).body.available,false);
  assert.equal((await request('book-resilient','POST',{cloudConsent:true,consent:true})).status,503);

  assert.equal((await request('storage-recovery-test','POST',{...consent,patient:'must not be accepted'},doctor)).status,400);
  assert.equal((await request('storage-recovery-test','POST',consent,doctor,'https://untrusted.invalid')).status,403);
  assert.equal((await request('storage-recovery-test','POST',consent,doctor)).status,503);

  const signal=await request('storage-drive-signal','GET',undefined,admin);
  assert.equal(signal.status,200);assert.equal(signal.body.capacityState,'full');assert.deepEqual(Object.keys(signal.body).sort(),['availableBytes','capacityBytes','capacityState','checkedAt','status','usedBytes']);assert.equal(signal.body.capacityBytes,1000);assert.equal(signal.body.usedBytes,1000);assert.equal(signal.body.availableBytes,0);assert.doesNotMatch(JSON.stringify(signal.body),/fixture@example|synthetic-refresh|synthetic-folder|driveUsedBytes/);
  const detailed=await request('google-drive-monitoring','GET',undefined,doctor);
  assert.equal(detailed.body.capacityState,'full');assert.equal(detailed.body.accountEmail,email);assert.equal(detailed.body.capacityBytes,1000);
  const originalInsert=db.insert;db.insert=async(kind,...args)=>{if(kind==='rate')throw Object.assign(Error('disk full'),{code:'53100'});return originalInsert(kind,...args)};
  db.maintenancePreview=async()=>({cutoff:maintenanceCutoff(),eligibleCount:0});
  db.maintenanceReclaim=async()=>{throw Error('not called')};
  assert.equal((await request('database-storage','GET',undefined,admin)).body.status,'full');
  assert.equal((await request('database-maintenance','GET',undefined,doctor)).status,200);
  assert.equal((await request('database-maintenance','GET',undefined,admin)).status,403);
 }finally{globalThis.fetch=originalFetch;rmSync(dir,{recursive:true,force:true});}
});
