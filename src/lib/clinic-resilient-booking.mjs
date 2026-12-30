// Routine requests only. No secondary medical histories, payment or slot allocation.
import {createCipheriv,createHmac,randomBytes} from 'node:crypto';
import {clinicToday,isFutureClinicAppointmentTime} from './clinic-hours.mjs';
import {prepareOverflow,restoreOverflow,queueOverflow} from './clinic-storage-overflow.mjs';
import {providerQueueKey,d1OverflowProvider,driveOverflowProvider} from './clinic-overflow-providers.mjs';

const hex=/^[a-f0-9]{64}$/;
const error=(status,message)=>Object.assign(Error(message),{status});
export const capacityWriteError=e=>['53100','25006'].includes(e?.code);
export function primaryId(requestId){
 if(!hex.test(requestId||''))throw error(400,'Invalid request reference');
 return requestId.slice(0,8)+'-'+requestId.slice(8,12)+'-4'+requestId.slice(13,16)+'-8'+requestId.slice(17,20)+'-'+requestId.slice(20,32);
}
const mac=(key,value)=>createHmac('sha256',Buffer.from(key,'hex')).update(value).digest('hex');
export function overflowBinding(connection,env=process.env){
 if(!connection?.folder_id||!connection?.encrypted_refresh_token||!env.CLOUDFLARE_ACCOUNT_ID||!env.CLOUDFLARE_DATABASE_ID)return null;
 return mac(providerQueueKey(env),JSON.stringify(['policy-binding-v1',connection.folder_id,connection.encrypted_refresh_token,env.CLOUDFLARE_ACCOUNT_ID,env.CLOUDFLARE_DATABASE_ID]));
}
export async function readOverflowPolicy(db,env=process.env){
 if(env.VERCEL_ENV!=='production')return {configured:false,enabled:false};
 try{
  const [last]=await db.list('audit',{action:'storage_overflow_policy_v1'},1);
  const connection=await db.driveConnection?.();
  const binding=overflowBinding(connection,env);
  const configured=Boolean(last&&binding&&last.binding===binding);
  return {configured,enabled:configured&&last.enabled===true,connection,changedAt:last?.createdAt??null};
 }catch{return {configured:false,enabled:false}}
}
export async function recordOverflowPolicy(db,id,enabled,binding){
 if(typeof enabled!=='boolean'||!hex.test(binding||''))throw error(503,'Storage authorization must be verified');
 await db.insert('audit',{id,action:'storage_overflow_policy_v1',target:'database',role:'doctor',enabled,binding,createdAt:new Date().toISOString()});
}
export function sealClinical(obj,env=process.env){
 const raw=env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??'';
 if(!/^[a-f0-9]{64}$/i.test(raw))throw error(503,'Clinic encryption configuration missing');
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',Buffer.from(raw,'hex'),iv);
 const ciphertext=Buffer.concat([c.update(JSON.stringify(obj)),c.final()]);
 return [iv,c.getAuthTag(),ciphertext].map(x=>x.toString('base64')).join('.');
}
export async function importRoutineEnvelope(db,envelope,key,{clinical={},env=process.env,clock=()=>new Date(),source='cloud-overflow'}={}){
 const p=restoreOverflow(envelope,key);
 if(p.consent!==true||p.urgency!=='routine'||!['clinic appointment','routine checkup'].includes(String(p.service||'').toLowerCase())||!/^\+\d{7,15}$/.test(p.phone||'')||!p.firstName||!p.lastName)throw error(409,'Queued request requires doctor review');
 // The preference may have expired during an outage. Never create an invalid slot.
 const when=clock(),valid=isFutureClinicAppointmentTime(p.preferredDate,p.preferredTime,when),id=primaryId(envelope.requestId);
 let result;
 await db.queueTransaction(async tx=>{
  const existing=await tx.get('appointments',id);
  if(existing){
   if(existing.overflowRequestId!==envelope.requestId||existing.offlineFingerprint!==envelope.fingerprint)throw error(409,'Request identifier conflict; contact clinic');
   result={record:existing,created:false};return;
  }
  const dayKey=p.phone+'|'+clinicToday(when);
  const [other]=await tx.list('appointments',{dayKey},1);
  if(other)throw error(409,'A request already exists for this phone today. Contact clinic for review.');
  const record={id,overflowRequestId:envelope.requestId,offlineFingerprint:envelope.fingerprint,bookingSource:source,firstName:p.firstName,lastName:p.lastName,phone:p.phone,email:p.email||'',preferredDate:valid?p.preferredDate:'',preferredTime:valid?p.preferredTime:'',...(!valid?{offlineOriginalDate:p.preferredDate,offlineScheduleNeedsConfirmation:true}:{}),service:p.service,status:'pending',patientId:'',createdAt:when.toISOString(),clinical:sealClinical({address:clinical.address||'',city:clinical.city||'',symptoms:clinical.symptoms||'',urgency:'routine'},env),queueNumber:await tx.nextQueue(),dayKey,activeKey:null};
  await tx.insert('appointments',record);result={record,created:true};
 });
 return result;
}
export function primaryReceipt(result){
 return {id:result.record.id,queueNumber:result.record.queueNumber,status:'pending',dateNeedsConfirmation:!!result.record.offlineScheduleNeedsConfirmation};
}
export async function routeRoutineBooking({db,payload,requestToken,key,env=process.env,clinical,admitPrimary,admitSecondary,primaryCritical,d1,createDrive,notify=async()=>{}}){
 const envelope=prepareOverflow({requestToken,payload},key);
 let capacityFailure=false;
 try{await admitPrimary()}catch(e){if(!capacityWriteError(e))throw e;capacityFailure=true;if(!await admitSecondary())throw error(429,'Emergency request limit reached; call the clinic. Request not saved.')}
 // Check whether an earlier attempt already committed before routing elsewhere.
 const existing=await db.get('appointments',primaryId(envelope.requestId));
 if(existing){
  if(existing.overflowRequestId!==envelope.requestId||existing.offlineFingerprint!==envelope.fingerprint)throw error(409,'Request identifier conflict; contact clinic');
  return {statusCode:200,data:primaryReceipt({record:existing})};
 }
 let critical=false;if(!capacityFailure)try{critical=await primaryCritical()}catch{/* A failed metric is not proof the DB is full. Try the primary transaction. */}
 if(!capacityFailure&&!critical){
  try{const result=await importRoutineEnvelope(db,envelope,key,{env,clinical,source:'resilient'});if(result.created)try{await notify(result.record)}catch{/* primary write is already durable */}return {statusCode:result.created?201:200,data:primaryReceipt(result)}}
  catch(e){if(e?.code==='23505'||e?.code===11000||String(e?.message).includes('UNIQUE constraint failed'))throw error(409,'A request already exists for this phone today. Contact clinic.');if(!capacityWriteError(e))throw e;}
 }
 // A known primary capacity/read-only problem or configured critical threshold.
 // D1 reserves 5% for the admission ledger; a failed check routes to Drive only
 // after admission has succeeded. Full capacity and missing credentials fail closed.
 let d1Ready=false;try{d1Ready=!!d1&&await d1.capacityAvailable()}catch{}
 if(d1Ready){
  const r=await queueOverflow(envelope,key,[{name:'d1',store:d1}]);if(r.state==='queued_not_confirmed')return {statusCode:202,data:r};
 }
 let drive;try{drive=await createDrive()}catch{}
 const r=await queueOverflow(envelope,key,[{name:'drive',store:drive}]);
 if(r.state==='queued_not_confirmed')return {statusCode:202,data:r};
 throw error(503,'Secondary storage could not verify your request. It is not confirmed. Keep your details and call the clinic before retrying.');
}
export async function reconcileRoutineQueues({db,key,env=process.env,providers,notify=async()=>{},limit=2}){
 const results={imported:0,alreadyImported:0,review:0,unavailable:0,providers:{}};
 for(const {name,create} of providers){
  const stat={imported:0,alreadyImported:0,review:0,unavailable:0};results.providers[name]=stat;
  let provider,rows;try{provider=await create();rows=await provider.listPending(limit)}catch{stat.unavailable++;results.unavailable++;continue}
  for(const e of rows){
   try{
    const r=await importRoutineEnvelope(db,e,key,{env});
    // Never delete the encrypted source copy; mark after durable primary readback.
    const saved=await db.get('appointments',primaryId(e.requestId));
    if(!saved||saved.overflowRequestId!==e.requestId||saved.offlineFingerprint!==e.fingerprint||!Number.isSafeInteger(saved.queueNumber))throw Error('Primary receipt not verified');
    if(r.created){stat.imported++;results.imported++;try{await notify(r.record)}catch{}}else{stat.alreadyImported++;results.alreadyImported++}
    await provider.markImported(e,key);
   }catch(err){if(err?.status===409||err?.code==='23505'||err?.code===11000){stat.review++;results.review++;try{await provider.markReview?.(e,key)}catch{stat.unavailable++;results.unavailable++}}else{stat.unavailable++;results.unavailable++;}}
  }
 }
 return results;
}
