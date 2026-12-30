import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import {maintenanceCutoff} from '../src/lib/clinic-database-maintenance.mjs';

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
 const r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin,'content-type':'application/json',cookie},...(payload?{body:JSON.stringify(payload)}:{})}),action);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
async function login(role){const r=await request('login','POST',{role,phone:process.env[`CLINIC_${role.toUpperCase()}_LOGIN_PHONE`],password:role+'-test-pass'});assert.equal(r.status,200);return r.cookie;}

test('database cleanup is doctor-only, explicit, same-origin, and bound to a fresh preview',async()=>{
 try{
  const admin=await login('admin'),doctor=await login('doctor');
  assert.equal((await request('database-maintenance')).status,401);
  assert.equal((await request('database-maintenance','GET',undefined,admin)).status,403);
  assert.equal((await request('database-maintenance','GET',undefined,doctor)).status,503);
  let applied=0;const preview={cutoff:maintenanceCutoff(),eligibleCount:1,expiredSessions:1,expiredRateEntries:0,estimatedBytes:100,batchLimit:250,moreCandidates:false};
  db.maintenancePreview=async()=>preview;db.maintenanceReclaim=async cutoff=>{assert.equal(cutoff,preview.cutoff);applied++;return {...preview,removed:1};};
  assert.equal((await request('database-maintenance','GET',undefined,doctor)).body.eligibleCount,1);
  assert.equal((await request('database-maintenance','POST',{confirm:'RECLAIM_EXPIRED_TECHNICAL_ONLY',cutoff:preview.cutoff},admin)).status,403);
  assert.equal((await request('database-maintenance','POST',{confirm:'wrong',cutoff:preview.cutoff},doctor)).status,400);
  assert.equal((await request('database-maintenance','POST',{confirm:'RECLAIM_EXPIRED_TECHNICAL_ONLY',cutoff:maintenanceCutoff(Date.now()-60*60000)},doctor)).status,409);
  assert.equal((await request('database-maintenance','POST',{confirm:'RECLAIM_EXPIRED_TECHNICAL_ONLY',cutoff:preview.cutoff},doctor,'https://untrusted.invalid')).status,403);
  assert.equal(applied,0);
  assert.equal((await request('database-maintenance','POST',{confirm:'RECLAIM_EXPIRED_TECHNICAL_ONLY',cutoff:preview.cutoff},doctor)).body.removed,1);
  assert.equal(applied,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
