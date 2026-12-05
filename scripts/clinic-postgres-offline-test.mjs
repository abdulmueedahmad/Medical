import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
// Only the disposable CI database is allowed; never connect this suite to hosted data.
const u=new URL(process.env.DATABASE_URL||'postgres://invalid.invalid/');
if(process.env.VERCEL||u.hostname!=='127.0.0.1'||u.pathname!=='/clinic_test'||process.env.CLINIC_SYNTHETIC_POSTGRES!=='1')throw Error('Disposable loopback clinic_test database required');
const {store}=await import('../src/lib/clinic-store.mjs');
const uuid=()=>randomUUID(), hash=v=>createHash('sha256').update(v).digest('hex');
const event=(action,target)=>({id:uuid(),role:'doctor',action,target,createdAt:new Date().toISOString()});
test('PostgreSQL offline transaction safety with synthetic records',async()=>{
 const db=await store(),sessionId=uuid(),patientId=uuid(),deviceId=uuid(),tokenHash=hash(randomBytes(32)),passwordHash='synthetic-hash-only';
 assert.equal(await db.createStaffPassword('doctor',passwordHash),true);
 await db.insert('sessions',{id:sessionId,role:'doctor',expiresAt:new Date(Date.now()+3600000).toISOString()});
 await db.insert('patients',{id:patientId,createdAt:new Date().toISOString()});
 const args={sessionId,passwordHash,deviceId,tokenHash,label:'Synthetic device',auditEvent:event('register',deviceId)};
 assert.equal(await db.registerOfflineDevice({...args,passwordHash:'wrong'}),null);
 assert.equal((await db.registerOfflineDevice(args)).status,'registered');
 const record={id:uuid(),patientId,createdAt:new Date().toISOString(),details:'synthetic-encrypted-placeholder',offlineDeviceId:deviceId,offlinePayloadHash:hash('synthetic')};
 const sync={sessionId,deviceId,deviceTokenHash:tokenHash,record,auditEvent:event('sync',record.id)};
 assert.equal((await db.syncOfflineHistory({...sync,deviceTokenHash:hash('incorrect')})).status,'unauthorized');
 assert.equal((await db.syncOfflineHistory({...sync,record:{...record,patientId:uuid()}})).status,'missing_patient');
 const results=await Promise.all([db.syncOfflineHistory(sync),db.syncOfflineHistory({...sync,auditEvent:event('sync',record.id)})]);
 assert.deepEqual(results.map(r=>r.status).sort(),['already_saved','saved']);
 assert.equal((await db.list('records',{patientId})).length,1);
 assert.equal((await db.syncOfflineHistory({...sync,record:{...record,offlinePayloadHash:hash('conflict')}})).status,'conflict');
 assert.equal((await db.renewOfflineDevice({...args,auditEvent:event('renew',deviceId)})).status,'renewed');
 assert.equal(await db.revokeOfflineDevice({...args,auditEvent:event('revoke',deviceId)}),true);
 assert.equal((await db.syncOfflineHistory(sync)).status,'unauthorized');
 assert.equal((await db.renewOfflineDevice({...args,auditEvent:event('renew',deviceId)})).status,'unauthorized');
 assert.equal((await db.list('records',{patientId})).length,1);
});

test('PostgreSQL routine payment safety with simulated JazzCash and Easypaisa',async()=>{
 // Explicitly enable simulation for this isolated loopback database only.
 process.env.CLINIC_JAZZCASH_TEST_MODE='1';
 process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
 process.env.CLINIC_ORIGIN='http://localhost:3000';
 const {handle}=await import('../src/lib/clinic-api.mjs');
 const db=await store(),adminToken=randomBytes(32).toString('hex'),doctorToken=randomBytes(32).toString('hex');
 for(const [role,token] of [['admin',adminToken],['doctor',doctorToken]])await db.insert('sessions',{id:hash(token),role,expiresAt:new Date(Date.now()+3600000).toISOString()});
 const request=async(action,method='GET',data,token='')=>{
  const response=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin:'http://localhost:3000','Content-Type':'application/json',cookie:token?'clinic_session='+token:'','x-real-ip':'192.0.2.123'},...(data?{body:JSON.stringify(data)}:{})}),action);
  return {status:response.status,data:await response.json()};
 };
 try{
  const config=await request('payment-config');assert.deepEqual(config.data.methods,['jazzcash','easypaisa']);
  const book=async(method,phone)=>{const r=await request('book','POST',{firstName:'Synthetic',lastName:'Payment',phone,service:'Clinic appointment',urgency:'routine',consent:true,paymentMethod:method});assert.equal(r.status,201,JSON.stringify(r.data));assert.equal(r.data.payment.test,true);assert.equal(r.data.payment.amount,2000);assert.equal(r.data.payment.accountNumber,'');assert.equal(r.data.payment.method,method);return r.data};
  const jc=await book('jazzcash','03009999001'),ep=await book('easypaisa','03009999002'),duplicate=await book('easypaisa','03009999003');
  const approve=(id,time,token=adminToken)=>request('approve','POST',{id,status:'approved',date:'2099-01-01',time},token);
  assert.equal((await approve(jc.id,'16:00')).status,409);
  const submit=(row,reference)=>request('payment-submit','POST',{id:row.id,token:row.payment.token,reference});
  assert.equal((await submit(jc,'SYNTH123456')).status,200);
  const race=await Promise.all([submit(ep,'SYNTH123456'),submit(duplicate,'synth-123456')]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const winner=race[0].status===200?ep:duplicate, loser=race[0].status===200?duplicate:ep;
  assert.equal((await submit(loser,'SYNTH654321')).status,200);
  const rows=(await request('appointments','GET',undefined,adminToken)).data.appointments;
  const doctorRows=(await request('appointments','GET',undefined,doctorToken)).data.appointments;
  for(const row of [jc,winner,loser]){
   const listed=rows.find(x=>x.id===row.id);assert.ok(listed.paymentReference);assert.ok(!listed.paymentRefEncrypted&&!listed.paymentRefHash);
   assert.ok(!doctorRows.find(x=>x.id===row.id).paymentReference);
   const verify={id:row.id,expectedUpdatedAt:listed.updatedAt,confirmReceived:true};
   assert.equal((await request('payment-verify','POST',verify,doctorToken)).status,403);
   assert.equal((await request('payment-verify','POST',verify,adminToken)).status,200);
   assert.equal((await request('payment-verify','POST',verify,adminToken)).status,409);
  }
  assert.equal((await approve(jc.id,'16:00')).status,200);
  assert.equal((await approve(ep.id,'16:30')).status,200);
  assert.equal((await approve(duplicate.id,'17:00')).status,200);
  const stored=await db.get('appointments',jc.id);
  assert.ok(stored.paymentRefEncrypted&&!JSON.stringify(stored).includes('SYNTH123456'));
 }finally{delete process.env.CLINIC_JAZZCASH_TEST_MODE;delete process.env.CLINIC_ENCRYPTION_KEY;delete process.env.CLINIC_ORIGIN}
});

test('PostgreSQL staff setup and recovery challenge safety with no external mail',async()=>{
 // All values below are synthetic. The loopback guard at the top of this file
 // prevents this suite from opening a hosted database.
 const db=await store();
 const {default:postgres}=await import('postgres');
 const sql=postgres(process.env.DATABASE_URL,{ssl:'require',max:1,prepare:false});
 const role='admin', emailEncrypted='synthetic-encrypted-address';
 const challenge=(purpose)=>({role,purpose,challengeId:randomBytes(24).toString('hex'),emailEncrypted,otpHash:hash(randomBytes(32))});
 const finish=(c,passwordHash='synthetic-password-hash')=>db.finishStaffChallenge({...c,passwordHash});
 try{
  assert.equal(await db.staffPassword(role),null);
  const setup=challenge('setup');
  assert.equal(await db.issueStaffChallenge(setup),true);
  assert.equal(await db.issueStaffChallenge(challenge('setup')),false,'resend cooldown');
  for(let i=0;i<5;i++)assert.equal(await finish({...setup,otpHash:hash('wrong')}),false);
  assert.equal(await finish(setup),false,'correct code cannot bypass attempt limit');
  assert.equal(await db.staffPassword(role),null);
  await sql`UPDATE public.clinic_staff_challenges SET issued_at=now()-interval '61 seconds' WHERE role=${role} AND purpose='setup'`;
  const expired=challenge('setup');assert.equal(await db.issueStaffChallenge(expired),true);
  await sql`UPDATE public.clinic_staff_challenges SET issued_at=now()-interval '11 minutes',expires_at=now()-interval '1 second' WHERE role=${role} AND purpose='setup'`;
  assert.equal(await finish(expired),false,'expired code cannot activate staff account');
  const valid=challenge('setup');assert.equal(await db.issueStaffChallenge(valid),true);
  assert.equal(await finish(expired),false,'superseded challenge cannot activate');
  const results=await Promise.all([finish(valid),finish(valid)]);
  assert.equal(results.filter(Boolean).length,1,'concurrent OTP consumption must be atomic');
  assert.equal(await finish(valid),false,'consumed OTP cannot be replayed');
  assert.equal(await db.staffPassword(role),'synthetic-password-hash');
  assert.equal(await db.staffRecovery(role),emailEncrypted);
  const adminSession=uuid(),doctorSession=uuid();
  await db.insert('sessions',{id:adminSession,role:'admin',expiresAt:new Date(Date.now()+3600000).toISOString()});
  await db.insert('sessions',{id:doctorSession,role:'doctor',expiresAt:new Date(Date.now()+3600000).toISOString()});
  const reset=challenge('reset');
  assert.equal(await db.issueStaffChallenge(reset),true);
  assert.equal(await finish({...reset,otpHash:hash('wrong')},'synthetic-new-hash'),false);
  assert.equal(await db.staffPassword(role),'synthetic-password-hash');
  assert.equal(await finish(reset,'synthetic-new-hash'),true);
  assert.equal(await db.staffPassword(role),'synthetic-new-hash');
  assert.equal(await db.get('sessions',adminSession),null,'password recovery revokes old sessions');
  assert.ok(await db.get('sessions',doctorSession),'other staff role session unaffected');
  assert.equal(await finish(reset,'synthetic-replay'),false);
 }finally{await sql.end({timeout:1})}
});

test('database storage aggregates are admin-only',async()=>{const {handle}=await import('../src/lib/clinic-api.mjs'),db=await store(),a=randomBytes(32).toString('hex'),d=randomBytes(32).toString('hex');for(const [role,token] of [['admin',a],['doctor',d]])await db.insert('sessions',{id:hash(token),role,expiresAt:new Date(Date.now()+3600000).toISOString()});const request=async token=>{const r=await handle(new Request('http://localhost:3000/api/clinic/database-storage',{headers:{cookie:token?'clinic_session='+token:'','x-real-ip':'192.0.2.124'}}),'database-storage');return {status:r.status,data:await r.json()}};assert.equal((await request('')).status,401);assert.equal((await request(d)).status,403);const old=process.env.CLINIC_DATABASE_CAPACITY_BYTES;try{delete process.env.CLINIC_DATABASE_CAPACITY_BYTES;let r=await request(a);assert.equal(r.status,200);assert.ok(r.data.usedBytes>0);assert.equal(r.data.percent,null);assert.ok(r.data.counts.patients>=1);process.env.CLINIC_DATABASE_CAPACITY_BYTES='1';r=await request(a);assert.equal(r.data.status,'critical');assert.equal(r.data.availableBytes,0)}finally{if(old===undefined)delete process.env.CLINIC_DATABASE_CAPACITY_BYTES;else process.env.CLINIC_DATABASE_CAPACITY_BYTES=old}});
