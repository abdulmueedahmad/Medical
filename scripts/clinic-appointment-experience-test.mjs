import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,randomBytes,scryptSync} from 'node:crypto';
import {clinicToday,clinicTimeSlots} from '../src/lib/clinic-hours.mjs';
import {reminderConfig,reminderStatus,reminderPolicyId,runAppointmentReminders} from '../src/lib/clinic-appointment-reminders.mjs';
import {appointmentCalendar} from '../src/lib/clinic-calendar.mjs';
import {newYearGreetingYear,visibleNewYearGreeting} from '../src/lib/clinic-new-year.mjs';
import {validateMeetLink,videoJoinWindow,videoBinding} from '../src/lib/clinic-video-visit.mjs';
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Use isolated local database');
const dir=mkdtempSync(join(tmpdir(),'clinic-experience-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'clinic.sqlite');process.env.CLINIC_ORIGIN='http://localhost:3000';
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
delete process.env.CLINIC_REQUIRE_MONGO;
for(const role of ['admin','doctor']){const salt=randomBytes(16).toString('hex');process.env['CLINIC_'+role.toUpperCase()+'_PASSWORD_HASH']=salt+':'+scryptSync(role+'-test-pass',salt,64).toString('hex')}
const {handle}=await import('../src/lib/clinic-api.mjs');const {store}=await import('../src/lib/clinic-store.mjs');const db=await store();
let ip=0;
async function req(action,method='GET',body,cookie='',origin='http://localhost:3000'){
 const r=await handle(new Request('http://localhost:3000/api/clinic/'+action,{method,headers:{origin,'Content-Type':'application/json',cookie,'x-real-ip':'192.0.2.'+(++ip)},...(body?{body:JSON.stringify(body)}:{})}),action.split('?')[0]);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],cache:r.headers.get('cache-control')};
}
async function login(role){const r=await req('login','POST',{role,phone:process.env['CLINIC_'+role.toUpperCase()+'_LOGIN_PHONE'],password:role+'-test-pass'});assert.equal(r.status,200);return r.cookie}
test('calendar file is private, Pakistan-local time converted correctly and invalid appointments rejected',()=>{
 const now=new Date('2027-01-01T00:00:00Z'),uid='synthetic-fixture-id';
 const ics=appointmentCalendar('2027-01-02','04:30 PM',{uid,now});
 assert.match(ics,/DTSTART:20270102T113000Z/);assert.match(ics,/TRIGGER:-PT2H/);assert.ok(!ics.includes('patientId')&&!ics.includes('payment'));
 assert.equal(appointmentCalendar('2027-01-03','04:30 PM',{uid,now}),null);
 assert.equal(appointmentCalendar('2027-01-02','10:00 PM',{uid,now}),null);
 assert.equal(appointmentCalendar('2027-01-02','04:30 PM',{uid:'injection\nEND:VEVENT',now}),null);
});
test('video URL allowlist and confirmed appointment window',()=>{
 const url='https://meet.google.com/abc-defg-hij';assert.equal(validateMeetLink(url),url);
 for(const invalid of ['https://meet.google.com.evil.test/abc-defg-hij','https://meet.google.com@evil.test/abc-defg-hij','http://meet.google.com/abc-defg-hij','https://meet.google.com/abc-defg-hij?authuser=1','https://meet.google.com/abc-defg-hij#x','javascript:alert(1)'])assert.equal(validateMeetLink(invalid),null);
 const row={id:'synthetic',service:'Video Consultation',status:'approved',scheduledDate:'2027-01-02',scheduledTime:'16:00'};
 assert.equal(videoJoinWindow(row,new Date('2027-01-02T10:29:00Z')),false);
 assert.equal(videoJoinWindow(row,new Date('2027-01-02T10:30:00Z')),true);
 assert.equal(videoJoinWindow(row,new Date('2027-01-02T13:01:00Z')),false);
 assert.equal(videoJoinWindow({...row,status:'pending'},new Date('2027-01-02T11:00:00Z')),false);
 assert.notEqual(videoBinding(row),videoBinding({...row,scheduledTime:'16:30'}));
});
test('patient preference / video control are authenticated; encrypted link is never part of staff list or outside window',async()=>{
 const doctor=await login('doctor'),admin=await login('admin');
 const d=Array.from({length:7},(_,i)=>new Date(Date.parse(clinicToday())+(i+2)*86400000).toISOString().slice(0,10)).find(date=>clinicTimeSlots(date).length>0);
 const booked=await req('book','POST',{firstName:'Synthetic',lastName:'Patient',phone:'03005550123',email:'fixture@example.invalid',preferredDate:d,preferredTime:clinicTimeSlots(d)[0],service:'Video Consultation',urgency:'routine',symptoms:'PRIVATE_FIXTURE',consent:true});assert.equal(booked.status,201);
 const id=booked.body.id,code=booked.body.trackingCode;
 assert.equal((await req('appointment-reminder-preference','POST',{id,code:'a'.repeat(64),enabled:true})).status,403);
 assert.equal((await req('appointment-reminder-preference','POST',{id,code,enabled:true})).status,200);
 assert.equal((await req('appointment-status','POST',{id,code})).body.emailReminderOptIn,true);
 assert.equal((await req('appointment-reminder-preference','POST',{id,code,enabled:false})).status,200);
 assert.equal((await req('appointment-status','POST',{id,code})).body.emailReminderOptIn,false);
 assert.equal((await req('appointment-reminder-policy','GET')).status,401);
 assert.equal((await req('appointment-reminder-policy','POST',{enabled:true,password:'admin-test-pass'},admin)).status,403);
 assert.equal((await req('appointment-reminder-policy','POST',{enabled:true,password:'doctor-test-pass',confirm:'VERIFIED_EXISTING_SENDER_AND_QUOTA'},doctor)).status,400); // local not a live configured sender
 const body={id,password:'doctor-test-pass',url:'https://meet.google.com/abc-defg-hij',confirm:'PRIVATE_MEETING_AND_PATIENT_VERIFIED',expectedUpdatedAt:''};
 assert.equal((await req('appointment-video-link','POST',body,doctor)).status,409);
 await db.update('appointments',id,{status:'approved',scheduledDate:d,scheduledTime:'16:00'});
 assert.equal((await req('appointment-video-link','POST',body,admin)).status,403);
 assert.equal((await req('appointment-video-link','POST',{...body,url:'https://evil.example/'},doctor)).status,400);
 assert.equal((await req('appointment-video-link','POST',body,doctor)).status,200);
 const row=await db.get('appointments',id);assert.ok(row.videoJoinEncrypted&&!JSON.stringify(row).includes(body.url));
 const view=await req('appointment-status','POST',{id,code});assert.equal(view.status,200);assert.equal(view.body.videoJoinUrl,null);
 const listed=await req('appointments','GET',undefined,admin);assert.equal(listed.status,200);assert.ok(!JSON.stringify(listed.body).includes('videoJoinEncrypted'));assert.ok(!JSON.stringify(listed.body).includes(body.url));
 assert.equal((await req('appointment-video-link','POST',{id,password:'doctor-test-pass',remove:true,expectedUpdatedAt:row.updatedAt},doctor)).status,200);
});
test('daily reminder worker respects opt-in, provider binding, cap, duplicate claim, cancellation and data minimization',async()=>{
 const env={VERCEL_ENV:'production',CLINIC_RESEND_API_KEY:'synthetic-no-network-key',CLINIC_RESEND_FROM:'clinic@example.invalid',CLINIC_ENCRYPTION_KEY:'a'.repeat(64)};
 const at=new Date('2027-01-02T02:00:00+05:00'),day='2027-01-02';
 const make=async (i,patch={})=>{const r={id:randomUUID(),queueNumber:90000+i,status:'approved',scheduledDate:day,scheduledTime:'16:00',reminderOptIn:true,email:'fixture'+i+'@example.invalid',firstName:'PRIVATE_NAME',clinical:'PRIVATE_CLINICAL',createdAt:at.toISOString(),...patch};await db.insert('appointments',r);return r};
 const first=await make(1),second=await make(2),noConsent=await make(3,{reminderOptIn:false}),cancelled=await make(4,{status:'cancelled'});
 let sends=0;const fetcher=async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');assert.ok(options.headers['Idempotency-Key']);const body=JSON.parse(options.body);assert.ok(!body.text.includes('PRIVATE_'));assert.ok(!body.text.includes(first.id));sends++;return new Response(JSON.stringify({id:'synthetic-receipt'}),{status:200})};
 assert.equal((await runAppointmentReminders({db,env,fetcher,at})).status,'disabled');assert.equal(sends,0);
 const cfg=reminderConfig(env);await db.insert('audit',{id:reminderPolicyId,action:'clinic_reminder_policy_v1',enabled:true,binding:cfg.binding,createdAt:at.toISOString()});
 assert.equal((await reminderStatus(db,{...env,CLINIC_RESEND_API_KEY:'changed'})).enabled,false);
 await Promise.all([runAppointmentReminders({db,env,fetcher,at}),runAppointmentReminders({db,env,fetcher,at})]);assert.equal(sends,2);
 assert.equal((await db.get('appointments',first.id)).reminderReceipt.state,'accepted');
 assert.equal((await db.get('appointments',second.id)).reminderReceipt.state,'accepted');
 assert.equal((await db.get('appointments',noConsent.id)).reminderReceipt,undefined);
 assert.equal((await db.get('appointments',cancelled.id)).reminderReceipt,undefined);
 for(let i=5;i<30;i++)await make(i);
 await runAppointmentReminders({db,env,fetcher,at});assert.equal(sends,20);
 await runAppointmentReminders({db,env,fetcher,at});assert.equal(sends,20);
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));

test('New Year greeting lasts seven days annually, observes Pakistan midnight boundaries and resets dismissal each year',()=>{
 const cases=[
  ['2026-12-31T18:59:59Z',null],
  ['2026-12-31T19:00:00Z','2027'],
  ['2027-01-01T18:59:59Z','2027'],
  ['2027-01-01T19:00:00Z','2027'],
  ['2027-01-07T18:59:59Z','2027'],
  ['2027-01-07T19:00:00Z',null],
  ['2027-06-15T12:00:00Z',null],
  ['2027-12-31T19:00:00Z','2028'],
  ['2028-01-07T18:59:59Z','2028'],
  ['2028-01-07T19:00:00Z',null],
  ['2028-12-31T19:00:00Z','2029'],
  ['2035-01-01T00:00:00Z','2035']
 ];
 for(const [at,expected] of cases)assert.equal(newYearGreetingYear(new Date(at)),expected);
 assert.equal(newYearGreetingYear(new Date('invalid')),null);
 assert.equal(visibleNewYearGreeting(new Date('2027-01-01T12:00:00Z'),'2027'),null);
 assert.equal(visibleNewYearGreeting(new Date('2028-01-01T12:00:00Z'),'2027'),'2028');
 assert.equal(visibleNewYearGreeting(new Date('2028-01-01T12:00:00Z'),null),'2028');
 assert.equal(visibleNewYearGreeting(new Date('2028-01-06T12:00:00Z'),'2028'),null);
 assert.equal(visibleNewYearGreeting(new Date('2028-01-07T19:00:00Z'),null),null);
});

test('Islamic greetings require sourced Pakistan moon sightings; no forecast or unconfirmed month activates',async()=>{
 const {islamicGreeting,confirmedFeedStarts,confirmedRegistryStarts,sanitizeMonthStarts}=await import('../src/lib/clinic-islamic-greeting.mjs');
 const now=new Date('2027-02-08T12:00:00+05:00');
 assert.equal(islamicGreeting(now),null);
 assert.equal(islamicGreeting(now,confirmedFeedStarts({months:{'1448-09-01':{date:'2027-02-08',sources:[]}}},now)),null);
 assert.equal(islamicGreeting(now,confirmedFeedStarts({months:{'1448-09-01':{date:'2027-02-08',sources:['https://www.app.com.pk/fixture']}}},now))?.id,'ramadan');
 assert.equal(islamicGreeting(now,sanitizeMonthStarts({'1448-09-01':'2027-02-30'},now)),null);
 const data={success:true,data:{result:{calendar_source:'pakistan_month_start_registry',calendar_status:'confirmed_registry',civil_gregorian_date:'2027-02-08',effective_gregorian_date:'2027-02-08',hijri_year:1448,hijri_month:9,hijri_day:1,month_start_gregorian_date:'2027-02-08'}}};
 assert.equal(islamicGreeting(now,confirmedRegistryStarts(data,now))?.id,'ramadan');
 data.data.result.calendar_status='predicted';
 assert.deepEqual(confirmedRegistryStarts(data,now),{});
});
test('Islamic occasions expire after exactly three Pakistan civil dates, with annual recurrence and confirmed night dates',async()=>{
 const {islamicGreeting}=await import('../src/lib/clinic-islamic-greeting.mjs');
 const cases=[
  ['miraj','1448-07-01','2026-12-11','2027-01-05'],
  ['barat','1448-08-01','2027-01-10','2027-01-23'],
  ['ramadan','1448-09-01','2027-02-08','2027-02-08'],
  ['qadr','1448-09-01','2027-02-08','2027-03-05'],
  ['eid-fitr','1448-10-01','2027-03-10','2027-03-10'],
  ['eid-adha','1448-12-01','2027-05-08','2027-05-17'],
  ['islamic-new-year','1449-01-01','2027-06-06','2027-06-06'],
  ['ashura','1449-01-01','2027-06-06','2027-06-15'],
  ['milad','1449-03-01','2027-08-04','2027-08-15'],
  ['ramadan','1449-09-01','2028-01-28','2028-01-28']
 ];
 for(const [id,key,date,start] of cases){
  const t=Date.parse(start+'T00:00:00+05:00'),months={[key]:date};
  assert.notEqual(islamicGreeting(new Date(t-1),months)?.id,id,id+' before');
  assert.equal(islamicGreeting(new Date(t),months)?.id,id,id+' start');
  assert.equal(islamicGreeting(new Date(t+3*86400000-1),months)?.id,id,id+' last instant');
  assert.notEqual(islamicGreeting(new Date(t+3*86400000),months)?.id,id,id+' expired');
 }
 assert.notEqual(islamicGreeting(new Date('2027-02-08T00:00:00+05:00'),{'1448-09-01':'2027-02-08'})?.key,islamicGreeting(new Date('2028-01-28T00:00:00+05:00'),{'1449-09-01':'2028-01-28'})?.key);
});
test('calendar service uses fixed anonymous URLs, rejects conflicting confirmations and fails closed on network outage',async()=>{
 const {fetchConfirmedMonthStarts,MONTH_START_FEED,REGISTRY_FEED,islamicGreeting}=await import('../src/lib/clinic-islamic-greeting.mjs');
 const now=new Date('2027-02-09T12:00:00+05:00');
 const fetched=await fetchConfirmedMonthStarts(async(url,options)=>{
  assert.ok([MONTH_START_FEED,REGISTRY_FEED].includes(url));assert.equal(options.redirect,'error');assert.deepEqual(options.headers,{Accept:'application/json'});
  if(url===MONTH_START_FEED)return Response.json({months:{'1448-09-01':{date:'2027-02-08',sources:['https://www.app.com.pk/fixture']}}});
  return Response.json({success:true,data:{result:{calendar_source:'pakistan_month_start_registry',calendar_status:'confirmed_registry',civil_gregorian_date:'2027-02-09',effective_gregorian_date:'2027-02-09',hijri_year:1448,hijri_month:9,hijri_day:1,month_start_gregorian_date:'2027-02-09'}}});
 },now);
 assert.equal(islamicGreeting(now,fetched.monthStarts),null);
 const offline=await fetchConfirmedMonthStarts(async()=>{throw Error('synthetic offline')},now);
 assert.equal(offline.feedReachable,false);assert.equal(islamicGreeting(now,offline.monthStarts),null);
});

test('Pakistan national greetings activate for exactly one local civil date, every year, including leap years',async()=>{
 const {nationalGreeting,NATIONAL_OCCASIONS,visibleNationalGreeting}=await import('../src/lib/clinic-national-greeting.mjs');
 const expected={'02-05':'kashmir-solidarity','03-23':'pakistan-day','05-01':'labour-day','05-28':'youm-e-takbeer','08-11':'minorities-day','08-14':'independence-day','09-06':'defence-day','09-11':'quaid-remembrance','10-27':'kashmir-black-day','11-09':'iqbal-day','12-25':'quaid-day'};
 assert.equal(NATIONAL_OCCASIONS.length,Object.keys(expected).length);
 for(const year of [2027,2028,2035]){
  for(const [date,id] of Object.entries(expected)){
   const t=Date.parse(year+'-'+date+'T00:00:00+05:00');
   assert.equal(nationalGreeting(new Date(t-1)),null,id+' before');
   assert.equal(nationalGreeting(new Date(t))?.id,id,id+' at local midnight');
   assert.equal(nationalGreeting(new Date(t+86400000-1))?.id,id,id+' last instant');
   assert.equal(nationalGreeting(new Date(t+86400000)),null,id+' expiry');
   assert.ok(nationalGreeting(new Date(t)).urdu&&nationalGreeting(new Date(t)).message);
   const key=id+'-'+year;
   assert.equal(visibleNationalGreeting(new Date(t),[key]),null);
   assert.equal(visibleNationalGreeting(new Date(t),[id+'-'+(year-1)])?.id,id);
  }
 }
 assert.equal(nationalGreeting(new Date('2027-08-15T12:00:00+05:00')),null);
 assert.equal(nationalGreeting(new Date('invalid')),null);
});
