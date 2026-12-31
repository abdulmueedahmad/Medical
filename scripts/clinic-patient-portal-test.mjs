import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,scryptSync,randomUUID} from 'node:crypto';
import {clinicToday,clinicTimeSlots} from '../src/lib/clinic-hours.mjs';
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Use isolated local test database');
const dir=mkdtempSync(join(tmpdir(),'clinic-patient-portal-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'clinic.sqlite');
process.env.CLINIC_ORIGIN='http://localhost:3000';
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';
process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
delete process.env.CLINIC_REQUIRE_MONGO;
for(const role of ['admin','doctor']){const salt=randomBytes(16).toString('hex');process.env['CLINIC_'+role.toUpperCase()+'_PASSWORD_HASH']=salt+':'+scryptSync(role+'-test-pass',salt,64).toString('hex')}
const {handle}=await import('../src/lib/clinic-api.mjs');
const {store}=await import('../src/lib/clinic-store.mjs');
const db=await store();
async function request(action,method='GET',payload,cookie='',origin='http://localhost:3000'){
 const r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin,'content-type':'application/json',cookie},...(payload?{body:JSON.stringify(payload)}:{})}),action.split('?')[0]);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],cache:r.headers.get('Cache-Control')};
}
async function login(role){const r=await request('login','POST',{role,phone:process.env['CLINIC_'+role.toUpperCase()+'_LOGIN_PHONE'],password:role+'-test-pass'});assert.equal(r.status,200);return r.cookie}
test('private portal, appointment tracking and availability protect clinical data', async t=>{
 const doctor=await login('doctor'),admin=await login('admin');
 const next=(n)=>new Date(Date.parse(clinicToday())+n*86400000).toISOString().slice(0,10);
 const day=Array.from({length:7},(_,i)=>next(i+1)).find(d=>clinicTimeSlots(d).length>0);
 const slot=clinicTimeSlots(day)[0];
 const payload={firstName:'PRIVATE_NAME',lastName:'Synthetic',phone:'03005550123',preferredDate:day,preferredTime:slot,service:'Clinic appointment',urgency:'routine',consent:true,symptoms:'PRIVATE_SYMPTOM'};
 assert.equal((await request('book','POST',{...payload,urgency:'emergency'})).status,400);
 const booked=await request('book','POST',payload);assert.equal(booked.status,201);assert.match(booked.body.trackingCode,/^[a-f0-9]{64}$/);
 const reference=booked.body.id,code=booked.body.trackingCode,bookingId=booked.body.bookingId;assert.match(bookingId,/^BK1-[A-Za-z0-9_-]{43}$/);
 await t.test('access requires valid private capability; response is minimal',async()=>{
  assert.equal((await request('appointment-status')).status,405);
  assert.equal((await request('appointment-status','POST',{id:reference,code:'0'.repeat(64)})).status,403);
  assert.equal((await request('appointment-status','POST',{id:randomUUID(),code})).status,403);
  const r=await request('appointment-status','POST',{id:reference,code});assert.equal(r.status,200);assert.equal(r.cache,'no-store');assert.equal(r.body.status,'pending');assert.equal(r.body.queueNumber,booked.body.queueNumber);
  assert.deepEqual(Object.keys(r.body).sort(),['queueNumber','status','requestedDate','requestedTime','confirmedDate','confirmedTime','paymentStatus','emailReminderAvailable','emailReminderOptIn','reminderState','videoVisit','videoJoinAvailable','videoJoinUrl','changeRequest'].sort());
  assert.ok(!JSON.stringify(r.body).includes('PRIVATE_'));
  const single=await request('appointment-status','POST',{bookingId});assert.equal(single.status,200);assert.deepEqual(single.body,r.body);assert.equal(single.cache,'no-store');
  assert.equal((await request('appointment-status','POST',{bookingId:reference})).status,403);
  const altered=bookingId.slice(0,12)+(bookingId[12]==='A'?'B':'A')+bookingId.slice(13);
  assert.equal((await request('appointment-status','POST',{bookingId:altered})).status,403);
  assert.equal((await request('appointment-status','POST',{bookingId:'BS1-'+bookingId.slice(4)})).status,403);
  assert.equal((await request('patient-portal-view','POST',{code:bookingId})).status,403);
  assert.ok(!JSON.stringify(await db.get('appointments',reference)).includes(bookingId));

 });
 await t.test('availability excludes confirmed slots, never exposes records',async()=>{
  await db.update('appointments',reference,{status:'approved',scheduledDate:day,scheduledTime:slot});
  const r=await request('appointment-availability?date='+day);assert.equal(r.status,200);assert.ok(!r.body.slots.includes(slot));assert.deepEqual(Object.keys(r.body).sort(),['date','slots','subjectToConfirmation'].sort());
  assert.equal((await request('appointment-availability?date=2099-01-01')).status,400);
  const status=await request('appointment-status','POST',{bookingId});assert.equal(status.body.confirmedDate,day);assert.equal(status.body.confirmedTime,slot);assert.equal(status.body.status,'approved');
  const requestChange={id:reference,code,type:'reschedule',date:day,time:slot,confirm:true};
  assert.equal((await request('appointment-change-request','POST',{...requestChange,code:'a'.repeat(64)})).status,403);
  assert.equal((await request('appointment-change-request','POST',{...requestChange,time:'23:00'})).status,400);
  assert.equal((await request('appointment-change-request','POST',{bookingId,type:'reschedule',date:day,time:slot,confirm:true})).status,202);
  const pending=await request('appointment-status','POST',{id:reference,code});assert.equal(pending.body.status,'approved');assert.equal(pending.body.changeRequest.state,'pending');
  assert.equal((await request('appointment-change-request','POST',requestChange)).status,409);
  const a=await db.get('appointments',reference);
  assert.equal((await request('appointment-change-review','POST',{id:reference,expectedUpdatedAt:a.updatedAt})).status,401);
  assert.equal((await request('appointment-change-review','POST',{id:reference,expectedUpdatedAt:a.updatedAt},admin)).status,200);
  assert.equal((await db.get('appointments',reference)).status,'approved');
  await db.update('appointments',reference,{createdAt:'2000-01-01T00:00:00Z'});
  assert.equal((await request('appointment-status','POST',{id:reference,code})).status,403);
  assert.equal((await request('appointment-status','POST',{bookingId})).status,403);
 });
 const patient=await request('patient','POST',{name:'Synthetic patient',phone:'03005550124'},doctor);assert.equal(patient.status,201);
 const patientId=patient.body.id;
 const grant={patientId,summary:'SYNTHETIC_APPROVED_SUMMARY',medicines:'SYNTHETIC_MEDICATION_TEXT_NOT_REAL',followUp:'Synthetic follow-up',password:'doctor-test-pass',confirm:'IDENTITY_VERIFIED_AND_CONTENT_APPROVED'};
 let created;
 await t.test('release is doctor-only, password-confirmed and identity-attested',async()=>{
  assert.equal((await request('patient-portal-release','POST',grant)).status,401);
  assert.equal((await request('patient-portal-release','POST',grant,admin)).status,403);
  assert.equal((await request('patient-portal-release','POST',{...grant,password:'invalid'},doctor)).status,403);
  assert.equal((await request('patient-portal-release','POST',{...grant,confirm:false},doctor)).status,400);
  created=await request('patient-portal-release','POST',grant,doctor);assert.equal(created.status,201);assert.match(created.body.code,/^[a-f0-9]{64}$/);
  const rows=await db.list('audit',{action:'patient_portal_release_v1',target:patientId});assert.equal(rows.length,1);assert.ok(!JSON.stringify(rows).includes(grant.summary));assert.ok(!JSON.stringify(rows).includes(created.body.code));
 });
 await t.test('view returns explicitly approved snapshot only; list contains no secret',async()=>{
  const r=await request('patient-portal-view','POST',{code:created.body.code});assert.equal(r.status,200);assert.equal(r.cache,'no-store');assert.equal(r.body.summary,grant.summary);assert.deepEqual(Object.keys(r.body).sort(),['summary','medicines','followUp','expiresAt'].sort());
  assert.equal((await request('patient-portal-view','POST',{code:'a'.repeat(64)})).status,403);
  assert.equal((await request('patient-portal-view','POST',{code:created.body.code},'','https://evil.example')).status,403);
  assert.equal((await request('patient-portal-releases?patientId='+patientId,'GET',undefined,admin)).status,403);
  const grants=await request('patient-portal-releases?patientId='+patientId,'GET',undefined,doctor);assert.equal(grants.status,200);assert.ok(!JSON.stringify(grants.body).includes(grant.summary));assert.ok(!JSON.stringify(grants.body).includes(created.body.code));
  const grantId=grants.body.items[0].id;
  assert.equal((await request('patient-portal-view','POST',{code:grantId})).status,403);
  assert.equal((await request('patient-portal-revoke','POST',{id:grantId,password:'doctor-test-pass'},admin)).status,403);
  assert.equal((await request('patient-portal-revoke','POST',{id:grantId,password:'doctor-test-pass'},doctor)).status,200);
  assert.equal((await request('patient-portal-view','POST',{code:created.body.code})).status,403);
  assert.ok(await db.get('patients',patientId));
  assert.equal((await db.get('audit',grantId)).releasedDetails,'');
 });
 await t.test('expired or archived-patient grants cannot be read',async()=>{
  const r=await request('patient-portal-release','POST',grant,doctor);assert.equal(r.status,201);
  const [g]=await db.list('audit',{action:'patient_portal_release_v1',target:patientId});
  await db.update('audit',g.id,{expiresAt:'2000-01-01T00:00:00Z'});
  assert.equal((await request('patient-portal-view','POST',{code:r.body.code})).status,403);
  const other=await request('patient-portal-release','POST',grant,doctor);assert.equal(other.status,201);
  await db.update('patients',patientId,{archivedAt:new Date().toISOString()});
  assert.equal((await request('patient-portal-view','POST',{code:other.body.code})).status,403);
 });
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
