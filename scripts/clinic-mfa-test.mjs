import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import {encodeBase32,totpAt,matchTotp,mfaRecordId,mfaPendingId,newTotpSecret} from '../src/lib/clinic-mfa.mjs';
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Use isolated local database');
const dir=mkdtempSync(join(tmpdir(),'clinic-mfa-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'clinic.sqlite');process.env.CLINIC_ORIGIN='http://localhost:3000';
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
delete process.env.CLINIC_REQUIRE_MONGO;
for(const role of ['admin','doctor']){const salt=randomBytes(16).toString('hex');process.env['CLINIC_'+role.toUpperCase()+'_PASSWORD_HASH']=salt+':'+scryptSync(role+'-test-pass',salt,64).toString('hex')}
const {handle}=await import('../src/lib/clinic-api.mjs');const {store}=await import('../src/lib/clinic-store.mjs');const db=await store();
const credentials=role=>({role,phone:process.env['CLINIC_'+role.toUpperCase()+'_LOGIN_PHONE'],password:role+'-test-pass'});
let ip=0;
async function req(action,method='GET',body,cookie='',origin='http://localhost:3000'){
 const r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin,'Content-Type':'application/json',cookie,'x-real-ip':'192.0.2.'+(++ip)},...(body?{body:JSON.stringify(body)}:{})}),action);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],cache:r.headers.get('cache-control')};
}
async function login(role,code){return req('login','POST',{...credentials(role),...(code?{code}:{})})}
test('TOTP interoperability, fixed time window and replay prevention',()=>{
 const s=encodeBase32(Buffer.from('12345678901234567890'));
 assert.equal(totpAt(s,1),'287082'); // RFC 6238 8-digit vector 94287082, truncated to 6 digits.
 assert.equal(matchTotp(s,'287082',-1,59000),1);
 assert.equal(matchTotp(s,'287082',1,59000),null);
 assert.equal(matchTotp(s,'287082',-1,180000),null);
 assert.match(newTotpSecret(),/^[A-Z2-7]{32}$/);
});
test('staff MFA: enrollment, MFA enforcement, single-use recovery, session revocation, no bypass',async t=>{
 const a=await login('admin'),d=await login('doctor'),old=await login('doctor');
 assert.equal(d.status,200);assert.ok(d.cookie);assert.ok(old.cookie);assert.ok(a.cookie);
 const pw='doctor-test-pass';
 let enrollment;
 await t.test('cannot enroll without auth and password; no factor activated before confirmation',async()=>{
  assert.equal((await req('staff-mfa-status')).status,401);
  assert.equal((await req('staff-mfa-start','POST',{password:pw})).status,401);
  assert.equal((await req('staff-mfa-start','POST',{password:'wrong'},d.cookie)).status,403);
  assert.equal((await req('staff-mfa-start','POST',{password:pw},d.cookie,'https://evil.example')).status,403);
  const result=await req('staff-mfa-start','POST',{password:pw},d.cookie);assert.equal(result.status,200);assert.equal(result.cache,'no-store');enrollment=result.body;
  assert.equal(enrollment.recoveryCodes.length,8);assert.match(enrollment.secret,/^[A-Z2-7]{32}$/);
  const pending=await db.get('audit',mfaPendingId('doctor'));
  assert.ok(!JSON.stringify(pending).includes(enrollment.secret));assert.ok(!JSON.stringify(pending).includes(enrollment.recoveryCodes[0]));
  assert.equal((await req('staff-mfa-status','GET',undefined,d.cookie)).body.enabled,false);
  assert.equal((await req('session','GET',undefined,old.cookie)).status,200);
 });
 let firstCode;
 await t.test('session-bound setup requires fresh TOTP and saved backup codes',async()=>{
  firstCode=totpAt(enrollment.secret,Math.floor(Date.now()/30000));
  const fields={password:pw,enrollmentId:enrollment.enrollmentId,code:firstCode,savedRecoveryCodes:true};
  assert.equal((await req('staff-mfa-enable','POST',{...fields,savedRecoveryCodes:false},d.cookie)).status,403);
  assert.equal((await req('staff-mfa-enable','POST',fields,old.cookie)).status,403);
  assert.equal((await req('staff-mfa-enable','POST',fields,a.cookie)).status,403);
  assert.equal((await req('staff-mfa-enable','POST',fields,d.cookie)).status,200);
  const pending=await db.get('audit',mfaPendingId('doctor'));assert.equal(pending.secretEncrypted,'');
  const active=await db.get('audit',mfaRecordId('doctor'));assert.equal(active.enabled,true);assert.ok(!JSON.stringify(active).includes(enrollment.secret));
  assert.equal((await req('session','GET',undefined,d.cookie)).status,200);
  assert.equal((await req('session','GET',undefined,old.cookie)).status,401);
  assert.equal((await req('staff-mfa-status','GET',undefined,a.cookie)).body.enabled,false);
 });
 let fresh;
 await t.test('password alone never issues session; consumed code is rejected; recovery is single-use',async()=>{
  const missing=await login('doctor');assert.equal(missing.body.mfaRequired,true);assert.equal(missing.cookie,undefined);
  assert.equal((await login('doctor',firstCode)).status,401);
  fresh=await login('doctor',enrollment.recoveryCodes[0]);assert.equal(fresh.status,200);assert.ok(fresh.cookie);
  assert.equal((await login('doctor',enrollment.recoveryCodes[0])).status,401);
  const status=await req('staff-mfa-status','GET',undefined,fresh.cookie);assert.deepEqual(status.body,{enabled:true,recoveryCodesRemaining:7});
  // Concurrent use of a recovery code cannot produce two sessions.
  const twice=await Promise.all([login('doctor',enrollment.recoveryCodes[1]),login('doctor',enrollment.recoveryCodes[1])]);
  assert.equal(twice.filter(r=>!!r.cookie).length,1);assert.equal(twice.filter(r=>r.status===401).length,1);
 });
 await t.test('MFA factor change needs password plus enrolled factor and invalidates former sessions',async()=>{
  const fields={password:pw,code:enrollment.recoveryCodes[2],confirm:true};
  assert.equal((await req('staff-mfa-disable','POST',{...fields,password:'wrong'},fresh.cookie)).status,403);
  assert.equal((await req('staff-mfa-disable','POST',{...fields,code:enrollment.recoveryCodes[0]},fresh.cookie)).status,403);
  assert.equal((await req('staff-mfa-disable','POST',fields,fresh.cookie)).status,200);
  assert.equal((await req('session','GET',undefined,d.cookie)).status,401);
  assert.equal((await req('session','GET',undefined,fresh.cookie)).status,200);
  const active=await db.get('audit',mfaRecordId('doctor'));assert.equal(active.enabled,false);assert.equal(active.secretEncrypted,'');assert.deepEqual(active.recoveryHashes,[]);
  const result=await login('doctor');assert.equal(result.status,200);assert.ok(result.cookie);
 });
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
