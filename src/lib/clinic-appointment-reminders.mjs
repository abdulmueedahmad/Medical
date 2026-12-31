// Same-day reminders: explicit patient consent, verified clinic sender, bounded dispatch.
// No SMS, new paid provider, patient name, contact details in logs, diagnosis or private code.
import {createHmac,createHash} from 'node:crypto';
import {clinicToday,isFutureClinicAppointmentTime} from './clinic-hours.mjs';
export const reminderPolicyId='clinic-reminder-policy-v1';
const sha=s=>createHash('sha256').update(s).digest('hex');
export function reminderConfig(env=process.env){
 if(env.VERCEL_ENV!=='production')return null;
 const apiKey=env.CLINIC_RESEND_API_KEY||env.RESEND_API_KEY||(env.CLINIC_SMTP_HOST==='smtp.resend.com'&&env.CLINIC_SMTP_USER==='resend'?env.CLINIC_SMTP_PASSWORD:'');
 const from=env.CLINIC_RESEND_FROM||env.CLINIC_SMTP_FROM;
 const secret=env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??'';
 if(!apiKey||!from||!(/^[a-f0-9]{64}$/i.test(secret)))return null;
 const binding=createHmac('sha256',Buffer.from(secret,'hex')).update(JSON.stringify(['clinic-reminder-sender-v1',from,apiKey])).digest('hex');
 return {apiKey,from,binding};
}
export async function reminderStatus(db,env=process.env){
 const cfg=reminderConfig(env),policy=await db.get('audit',reminderPolicyId);
 return {configured:!!cfg,enabled:!!cfg&&policy?.enabled===true&&policy.binding===cfg.binding,changedAt:policy?.createdAt||null,maxPerDay:20};
}
const eligible=(row,day,at)=>row?.status==='approved'&&!row.archivedAt&&row.reminderOptIn===true&&typeof row.email==='string'&&row.email.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)&&row.scheduledDate===day&&isFutureClinicAppointmentTime(day,row.scheduledTime,at);
const marker=row=>sha(JSON.stringify(['reminder-v1',row.id,row.scheduledDate,row.scheduledTime]));
export async function runAppointmentReminders({db,env=process.env,fetcher=fetch,at=new Date(),limit=20}){
 const cfg=reminderConfig(env);
 if(!cfg||!(await reminderStatus(db,env)).enabled)return {status:'disabled',attempted:0,accepted:0,failed:0};
 const day=clinicToday(at),batch=Math.min(20,Math.max(0,Math.floor(limit))),stats={status:'checked',attempted:0,accepted:0,failed:0,unconfirmed:0,skipped:0};
 // Stable daily counter prevents multiple Cron invocations exceeding the daily cap.
 const counterId='clinic-reminder-day:'+day,deadline=Date.now()+30000;
 const rows=await db.list('appointments',{status:'approved',scheduledDate:day,reminderOptIn:true},250);
 for(const listed of rows){
  if(stats.attempted>=batch||Date.now()>=deadline)break;
  const claim=await db.queueTransaction(async tx=>{
   const policy=await tx.get('audit',reminderPolicyId);
   if(!policy?.enabled||policy.binding!==cfg.binding)return null;
   const row=await tx.get('appointments',listed.id);
   if(!eligible(row,day,at)||row.reminderReceipt?.key===marker(row))return null;
   const daily=await tx.get('audit',counterId),count=Number(daily?.count||0);
   if(!Number.isSafeInteger(count)||count>=20)return null;
   const receipt={key:marker(row),state:'claimed',attemptedAt:new Date().toISOString()};
   if(daily)await tx.update('audit',counterId,{count:count+1});
   else await tx.insert('audit',{id:counterId,action:'clinic_reminder_day_v1',role:'system',count:1,createdAt:new Date().toISOString()});
   await tx.update('appointments',row.id,{reminderReceipt:receipt});
   return {appointmentId:row.id,receipt};
  });
  if(!claim)continue;
  stats.attempted++;
  let state='unconfirmed';
  // Recheck consent, confirmation and policy immediately before sending. The mail contains
  // only generic appointment time, and asks users to check changes with the clinic.
  const latest=await db.get('appointments',claim.appointmentId),policy=await reminderStatus(db,env);
  if(!policy.enabled||!eligible(latest,day,at)||marker(latest)!==claim.receipt.key)state='skipped';
  else {
   try{
    const message='Reminder: your clinic appointment is scheduled for '+latest.scheduledDate+' at '+latest.scheduledTime+' (Pakistan time). Check your booking status with the clinic if your plans change. Please do not reply with medical or payment information.\nClinic contact: 0335 6372826\nhttps://www.drsharifentclinic.com/patient-portal';
    const r=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+cfg.apiKey,'Content-Type':'application/json','Idempotency-Key':'clinic-reminder-'+claim.receipt.key},body:JSON.stringify({from:cfg.from,to:[latest.email],subject:'Clinic appointment reminder',text:message}),signal:AbortSignal.timeout(8000)});
    if(!r.ok)state='failed';else state=(await r.json()).id?'accepted':'unconfirmed';
   }catch{state='unconfirmed'}
  }
  await db.queueTransaction(async tx=>{
   const current=await tx.get('appointments',claim.appointmentId);
   if(current?.reminderReceipt?.key===claim.receipt.key)await tx.update('appointments',current.id,{reminderReceipt:{...claim.receipt,state,checkedAt:new Date().toISOString()}});
  });
  stats[state]++;
 }
 return stats;
}
