import {EMAIL_RELEASE_MODE,EMAIL_RELEASE_MS,OTP_MS,OTP_ATTEMPTS,normalizePortalEmail,contactBinding,contactId,otpId,otpHash,makeCode,nonce,safeEqual,issuePatientPortalId,decodePatientPortalId,matchesPatientPortalId,activeEmailRelease} from './clinic-patient-otp.mjs';
import {validateMeetLink,videoVisit,videoJoinWindow,videoBinding} from './clinic-video-visit.mjs';
import {reminderConfig,reminderPolicyId,reminderStatus,runAppointmentReminders} from './clinic-appointment-reminders.mjs';
import {mfaRecordId,mfaPendingId,newTotpSecret,matchTotp,newRecoveryCodes,recoveryCodeHash,matchRecoveryCode} from './clinic-mfa.mjs';
import {clinicMethods} from './clinic-observability.mjs';
import {ClinicBodyError,requestMediaType,readClinicBody} from './clinic-http.mjs';
import {isClinicAppointmentTime,isFutureClinicAppointmentTime,clinicTimeSlots,timeMinutes,CLINIC_HOURS_TEXT} from './clinic-hours.mjs';
import {maintenanceCutoff,maintenanceCutoffValid} from './clinic-database-maintenance.mjs';
import {storageCapacity,capacityReadGuard} from './clinic-storage-capacity.mjs';
import {providerQueueKey,d1OverflowProvider,driveOverflowProvider,runProviderRecoveryCheck,previewSecondaryCleanup} from './clinic-overflow-providers.mjs';
import {restoreOverflow} from './clinic-storage-overflow.mjs';
import {archiveRoot,archiveAgeCutoff,eligibleMedicalVisit,medicalArchiveBinding,makeMedicalEnvelope,writeMedicalCopies,verifyMedicalCopies,readOneMedicalCopy,medicalD1,medicalDrive,medicalArchiveIndexId,MEDICAL_ARCHIVE_ACTION} from './clinic-medical-archive.mjs';
import {readOverflowPolicy,recordOverflowPolicy,overflowBinding,primaryId,routeRoutineBooking,reconcileRoutineQueues} from './clinic-resilient-booking.mjs';
import {invitationAllowed} from './clinic-staff-invitation.mjs';
import {findSurgery} from './clinic-surgeries.mjs';
import {answerClinicWithAI} from './clinic-chat-ai.mjs';
import {verifyStoredLiveGateway,liveVerificationSupported} from './clinic-gateway-live-verification.mjs';
import {liveGatewaySetupEnabled} from './clinic-gateway-live-credentials.mjs';
import {inquireJazzCashSandbox} from './clinic-jazzcash-inquiry.mjs';
import {testJazzCashSandboxPurchase} from './clinic-jazzcash-purchase.mjs';
import {createHash,createHmac,randomBytes,randomInt,scryptSync,timingSafeEqual,createCipheriv,createDecipheriv,createECDH} from 'node:crypto';
import {store,id} from './clinic-store.mjs';
import {config as driveConfig,driveMonitoring} from './clinic-google-drive.mjs';
import {answerChat} from './clinic-chat.mjs';
import {createSandboxCheckout} from './clinic-safepay-sandbox.mjs';
const storageRateGuard=capacityReadGuard();
const now=()=>new Date().toISOString(), hash=s=>createHash('sha256').update(s).digest('hex');
class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
const fail=(s,m)=>{throw new HttpError(s,m)};
const text=(v,n=500,required=false)=>{if(typeof v!=='string'){if(!required&&v==null)return '';fail(400,'Invalid field')};v=v.trim();if(v.length>n||(!v&&required))fail(400,'Invalid or missing field');return v};
const phone=v=>{let p=text(v,30,true).replace(/[\s().-]/g,'');if(/^03\d{9}$/.test(p))p='+92'+p.slice(1);if(/^92\d{10}$/.test(p))p='+'+p;if(/^00\d{7,15}$/.test(p))p='+'+p.slice(2);if(/^3\d{9}$/.test(p))p='+92'+p;if(/^\d{7,15}$/.test(p))p='+'+p;if(!/^\+\d{7,15}$/.test(p))fail(400,'Enter a valid phone number');return p};
const email=v=>{const e=text(v,200);if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))fail(400,'Invalid email');return e};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const date=(v,required=false)=>{v=text(v,10,required);if(v&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))fail(400,'Invalid date');return v};
function encryptionKeyValue(env=process.env){return env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??''}
function key(){const s=encryptionKeyValue();if(!/^[0-9a-f]{64}$/i.test(s))fail(503,'Clinic security configuration missing');return Buffer.from(s,'hex')}
// A booking-tracking capability is domain-separated from payment and staff tokens.
const trackingCode=id=>createHmac('sha256',key()).update('clinic-patient-booking-status-v1:'+id).digest('hex');
const validCode=(code,expected)=>typeof code==='string'&&/^[a-f0-9]{64}$/.test(code)&&timingSafeEqual(Buffer.from(code,'hex'),Buffer.from(expected,'hex'));
// A single copyable Booking ID is a bearer capability, not an enumerable queue number.
// 128-bit MAC, canonical encoding, separate scope for offline/secondary receipts.
const bookingIdPrefix='BK1-',statusIdPrefix='BS1-';
const bookingIdTag=(uuid,prefix)=>createHmac('sha256',key()).update('clinic-single-booking-id-v1:'+prefix+uuid).digest().subarray(0,16);
function issueBookingId(uuid,readOnly=false){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(uuid))fail(503,'Booking reference unavailable');
 const prefix=readOnly?statusIdPrefix:bookingIdPrefix;
 return prefix+Buffer.concat([Buffer.from(uuid.replaceAll('-',''),'hex'),bookingIdTag(uuid,prefix)]).toString('base64url');
}
function bookingAuth(b,write=false){
 if(Object.hasOwn(b,'bookingId')){
  const token=typeof b.bookingId==='string'?b.bookingId.trim():'';
  if(!/^(BK1-|BS1-)[A-Za-z0-9_-]{43}$/.test(token))fail(403,'Invalid or expired Booking ID.');
  const prefix=token.slice(0,4),encoded=token.slice(4),bytes=Buffer.from(encoded,'base64url');
  if(bytes.length!==32||bytes.toString('base64url')!==encoded)fail(403,'Invalid or expired Booking ID.');
  const h=bytes.subarray(0,16).toString('hex'),uuid=h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  if(!timingSafeEqual(bytes.subarray(16),bookingIdTag(uuid,prefix)))fail(403,'Invalid or expired Booking ID.');
  const readOnly=prefix===statusIdPrefix;
  if(write&&readOnly)fail(403,'This Booking ID allows appointment status only.');
  return {id:uuid,readOnly};
 }
 // Legacy references remain valid; no change to previously issued credentials.
 const appointmentId=text(b.id,80,true);
 if(!validCode(b.code,trackingCode(appointmentId)))fail(403,'Invalid or expired access code. Contact the clinic.');
 return {id:appointmentId,readOnly:false};
}
const trackerLifetime=90*86400000;
const portalReleaseAction='patient_portal_release_v1';
const portalLifetime=7*86400000;
function seal(obj,secret=key()){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',secret,iv);const b=Buffer.concat([c.update(JSON.stringify(obj)),c.final()]);return [iv,c.getAuthTag(),b].map(x=>x.toString('base64')).join('.')}
function unseal(s){const [iv,tag,data]=s.split('.').map(x=>Buffer.from(x,'base64'));const d=createDecipheriv('aes-256-gcm',key(),iv);d.setAuthTag(tag);return JSON.parse(Buffer.concat([d.update(data),d.final()]).toString())}

// Patient offline envelopes use an ephemeral P-256 key and AES-GCM. The private
// recipient key is derived on the server only, in a domain separate from record encryption.
function patientOfflineKey(){
 const ecdh=createECDH('prime256v1');
 for(let i=0;i<10;i++){try{ecdh.setPrivateKey(createHmac('sha256',key()).update('clinic-patient-offline-key-v1:'+i).digest());return ecdh}catch{}}
 fail(503,'Offline encryption unavailable');
}
function patientOfflinePublic(){
 const pub=patientOfflineKey().getPublicKey();
 return {publicKey:pub.toString('base64'),keyId:hash(pub)};
}
function openPatientOfflineEnvelope(envelope){
 const ecdh=patientOfflineKey();
 if(envelope.keyId!==hash(ecdh.getPublicKey()))fail(409,'Offline encryption key changed. Contact the clinic and create a new request.');
 try{
  const pub=Buffer.from(text(envelope.publicKey,100,true),'base64'),iv=Buffer.from(text(envelope.iv,24,true),'base64'),data=Buffer.from(text(envelope.ciphertext,18000,true),'base64');
  if(pub.length!==65||iv.length!==12||data.length<17||data.length>12000)throw Error();
  const shared=ecdh.computeSecret(pub),secret=createHash('sha256').update('clinic-patient-offline-v1').update(shared).digest();
  const decipher=createDecipheriv('aes-256-gcm',secret,iv);decipher.setAuthTag(data.subarray(-16));
  const decoded=JSON.parse(Buffer.concat([decipher.update(data.subarray(0,-16)),decipher.final()]).toString('utf8'));
  if(!decoded||typeof decoded!=='object'||Array.isArray(decoded)||!decoded.payload||typeof decoded.payload!=='object'||Array.isArray(decoded.payload)||typeof decoded.token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(decoded.token))throw Error();
  return decoded;
 }catch{fail(400,'Invalid encrypted offline request')}
}

function passwordOK(p,encoded){if(typeof p!=='string'||p.length>256||!encoded)return false;const [salt,h]=encoded.split(':');if(!/^[a-f0-9]{32}$/i.test(salt||'')||!/^[a-f0-9]{128}$/i.test(h||''))return false;return timingSafeEqual(scryptSync(p,salt,64),Buffer.from(h,'hex'))}

// Staff phone allowlist is private server configuration.
function allowedStaffPhone(role){
 if(!['admin','doctor'].includes(role))fail(401,'Invalid login');
 const admin=process.env.CLINIC_ADMIN_LOGIN_PHONE,doctor=process.env.CLINIC_DOCTOR_LOGIN_PHONE;
 if(!/^\+923\d{9}$/.test(admin||'')||!/^\+923\d{9}$/.test(doctor||'')||admin===doctor)fail(503,'Staff phone verification is not configured');
 return role==='admin'?admin:doctor;
}
function requireStaffPhone(role,value){
 const allowed=allowedStaffPhone(role);let normalized;
 try{normalized=phone(value)}catch{fail(401,'Invalid login')}
 if(normalized!==allowed)fail(401,'Invalid login');return allowed;
}
function staffPhoneBinding(role,to){return createHmac('sha256',key()).update(JSON.stringify(['staff-phone-v1',role,to])).digest('hex')}
// Signed proof scoped to role, phone, operation, phase and current credential.
function phoneProofMac(role,purpose,phase,to,current,expiry,nonce){
 return createHmac('sha256',key()).update(JSON.stringify(['staff-phone-v2',role,purpose,phase,to,current,expiry,nonce])).digest('hex');
}
export function issuePhoneProof(role,purpose,phase,to,current,at=Date.now()){
 const expiry=at+600000,nonce=randomBytes(24).toString('hex');
 return expiry+'.'+nonce+'.'+phoneProofMac(role,purpose,phase,to,current,expiry,nonce);
}
export function validPhoneProof(token,role,purpose,phase,to,current,at=Date.now()){
 if(typeof token!=='string'||!/^\d{13}\.[a-f0-9]{48}\.[a-f0-9]{64}$/.test(token))return false;
 const [raw,nonce,mac]=token.split('.'),expiry=Number(raw);
 if(expiry<=at||expiry>at+600000)return false;
 return timingSafeEqual(Buffer.from(mac,'hex'),Buffer.from(phoneProofMac(role,purpose,phase,to,current,expiry,nonce),'hex'));
}
// Owner-controlled launch gate. The flag is an attestation, not a backup health probe.
// Keep staff setup, reads, existing payment reconciliation and sign-in available.
export async function clinicLiveIntakeReady(db,env=process.env){
 if(env.VERCEL_ENV!=='production'&&!(env.NODE_ENV==='production'&&!env.VERCEL))return true;
 if(env.CLINIC_LIVE_INTAKE_ENABLED!=='1'||!env.DATABASE_URL||!env.CLINIC_ORIGIN||! /^[0-9a-f]{64}$/i.test(encryptionKeyValue(env)))return false;
 // Keep intake closed when staff cannot complete the required staff sign-in.
 if(!/^\+923\d{9}$/.test(env.CLINIC_ADMIN_LOGIN_PHONE||'')||!/^\+923\d{9}$/.test(env.CLINIC_DOCTOR_LOGIN_PHONE||'')||env.CLINIC_ADMIN_LOGIN_PHONE===env.CLINIC_DOCTOR_LOGIN_PHONE)return false;
 if(!db.staffPassword)return false;
 for(const role of ['admin','doctor'])if(!await db.staffPassword(role))return false;
 return true;
}
// Independent review intake: private contact is encrypted; reviews publish immediately.
export function clinicReviewIntakeReady(env=process.env){
 return env.CLINIC_REVIEW_INTAKE_ENABLED==='1'&&Boolean(env.DATABASE_URL&&env.CLINIC_ORIGIN)&&/^[0-9a-f]{64}$/i.test(env.CLINIC_REVIEW_ENCRYPTION_KEY||'');
}
const cookieName='clinic_session';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json',...extra}});
function cookie(req,value,maxAge){return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(req.url).protocol==='https:'||process.env.VERCEL?'; Secure':''}`}
async function staff(req,db,roles){const token=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.split('=')[1];if(!token||!/^\w{64}$/.test(token))fail(401,'Staff login required');const s=await db.get('sessions',hash(token));if(!s||new Date(s.expiresAt).getTime()<=Date.now())fail(401,'Session expired');if(!roles.includes(s.role))fail(403,'Access denied');if(s.phoneBinding!==staffPhoneBinding(s.role,allowedStaffPhone(s.role)))fail(401,'Sign in again');if(s.passwordBinding&&s.passwordBinding!==staffPasswordBinding(s.role,await currentStaffPassword(db,s.role)))fail(401,'Password changed. Sign in again.');const mfa=await db.get('audit',mfaRecordId(s.role));if((s.mfaVersion||'')!==(mfa?.version||''))fail(401,'Security settings changed. Sign in again.');return s}
async function currentStaffPassword(db,role){
 const stored=db.staffPassword?await db.staffPassword(role):null;
 const local=(!process.env.VERCEL&&process.env.NODE_ENV!=='production'&&!process.env.DATABASE_URL&&!process.env.MONGODB_URI)?process.env[role==='admin'?'CLINIC_ADMIN_PASSWORD_HASH':'CLINIC_DOCTOR_PASSWORD_HASH']:null;
 return stored||local;
}
const staffPasswordBinding=(role,passwordHash)=>createHmac('sha256',key()).update(JSON.stringify(['staff-password-session-binding-v1',role,passwordHash])).digest('hex');
function mfaVersionMatches(session,record){return (session.mfaVersion||'')===(record?.version||'')}
function mfaProof(record,code){
 if(!record?.enabled||!record.secretEncrypted)return null;
 const {secret}=unseal(record.secretEncrypted),counter=matchTotp(secret,code,record.lastCounter);
 if(counter!==null)return {lastCounter:counter,recoveryHashes:record.recoveryHashes};
 const index=matchRecoveryCode(key(),record.role,record.version,code,record.recoveryHashes);
 if(index<0)return null;
 return {lastCounter:record.lastCounter,recoveryHashes:record.recoveryHashes.filter((_,i)=>i!==index)};
}
async function audit(db,role,action,target){await db.insert('audit',{id:id(),role,action,target,createdAt:now()})}
async function rate(db,req,action,limit,seconds,scope){const ip=scope||(req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')||'local').split(',')[0];const bucket=Math.floor(Date.now()/(seconds*1000));const key=hash(`${action}|${ip}|${bucket}`);for(let i=0;i<limit;i++){try{await db.insert('rate',{id:key+'-'+i,createdAt:now(),expiresAt:new Date((bucket+2)*seconds*1000)});return}catch(e){if(!duplicate(e))throw e}}fail(429,'Too many requests; try again later')}

// Notification recipients are clinic staff only. No patient identifiers or clinical details are sent.
// Provider acceptance is not proof of delivery. The dashboard remains the source of truth.
async function notifyStaff(queueNumber,event='booking'){
 const token=process.env.CLINIC_WHATSAPP_TOKEN,phoneId=process.env.CLINIC_WHATSAPP_PHONE_ID,version=process.env.CLINIC_WHATSAPP_API_VERSION,template=event==='payment_submitted'?process.env.CLINIC_WHATSAPP_PAYMENT_SUBMITTED_TEMPLATE:event==='payment_verified'?process.env.CLINIC_WHATSAPP_PAYMENT_VERIFIED_TEMPLATE:event==='surgery_booking'?(process.env.CLINIC_WHATSAPP_SURGERY_TEMPLATE||process.env.CLINIC_WHATSAPP_TEMPLATE):process.env.CLINIC_WHATSAPP_TEMPLATE;
 const recipients=event==='payment_submitted'||event==='payment_verified'?{doctor:'923356372826'}:{admin:'923072027492',doctor:'923356372826'};
 if(process.env.VERCEL_ENV!=='production'||process.env.CLINIC_WHATSAPP_ENABLED!=='1'||!token||!/^\d+$/.test(phoneId||'')||!/^v\d+\.\d+$/.test(version||'')||!template)return Object.fromEntries(Object.keys(recipients).map(role=>[role,'not_configured']));
 const results=await Promise.all(Object.entries(recipients).map(async ([role,to])=>{
  try{
   const response=await fetch('https://graph.facebook.com/'+version+'/'+phoneId+'/messages',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to,type:'template',template:{name:template,language:{code:process.env.CLINIC_WHATSAPP_LANGUAGE||'en_US'},components:[{type:'body',parameters:[{type:'text',text:String(queueNumber)}]}]}}),signal:AbortSignal.timeout(5000)});
   if(!response.ok)return [role,'failed'];
   const result=await response.json();return [role,result.messages?.[0]?.id?'accepted':'unconfirmed'];
  }catch{return [role,'unconfirmed']}
 }));
 return Object.fromEntries(results)
}

// Payment state is committed before attempting optional notifications. Never send patient data.
async function notifyPaymentStaff(db,appointmentId,queueNumber,event){
 try{
  const statuses=await notifyStaff(queueNumber,event);
  const field=event==='payment_submitted'?'paymentSubmittedNotification':'paymentVerifiedNotification';
  await db.update('appointments',appointmentId,{[field]:statuses});
 }catch{console.error('Payment notification status unavailable')}
}
function duplicate(e){return e?.code===11000||e?.code==='23505'||String(e?.message).includes('UNIQUE constraint failed')}
async function page(db,req,kind,filter={}){const raw=new URL(req.url).searchParams.get('offset')||'0';if(!/^\d{1,9}$/.test(raw))fail(400,'Invalid page');const offset=Number(raw),size=250;const result=await db.list(kind,filter,size+1,offset);return {items:result.slice(0,size),nextOffset:result.length>size?offset+size:null}}
function publicReview(r){return {id:r.id,name:r.name,rating:r.rating,comment:r.comment,date:r.createdAt,service:r.service,verified:false,status:r.status}}
function appointment(r,role){const {clinical,patientId,activeKey,dayKey,paymentRefHash,paymentRefEncrypted,gatewayTransactionFingerprint,gatewayOrderId,paymentAccountLast4,offlineFingerprint,videoJoinEncrypted,videoJoinBinding,...safe}=r;const publicSafe={...safe,videoLinkConfigured:!!videoJoinEncrypted&&videoJoinBinding===videoBinding(r)};return role==='doctor'?{...publicSafe,patientId,...unseal(clinical),...(paymentRefEncrypted?{paymentReference:unseal(paymentRefEncrypted).reference}:{})}:publicSafe}
const routineFee=2000;
const paymentMethods=['jazzcash','easypaisa'];
// Persistent stop switch is separate from appointment intake; production collection
// must be explicitly released by the owner. Failure to read safety state blocks payment.
const paymentStopId='payment-emergency-stop-v1';
async function paymentCollectionAllowed(db,env=process.env){
 if(env.CLINIC_PAYMENT_EMERGENCY_STOP==='1')return false;
 if((env.VERCEL_ENV==='production'||(env.NODE_ENV==='production'&&!env.VERCEL))&&env.CLINIC_PAYMENT_COLLECTION_ENABLED!=='1')return false;
 return !(await db.get('audit',paymentStopId));
}
function paymentConfig(method){
 if(!paymentMethods.includes(method))return null;
 const test=process.env.VERCEL_ENV==='preview'||(!process.env.VERCEL&&process.env.CLINIC_JAZZCASH_TEST_MODE==='1');
 if(test)return {method,test:true,amount:routineFee,accountName:'Demo only',accountNumber:''};
 const prefix=method==='jazzcash'?'CLINIC_JAZZCASH_':'CLINIC_EASYPAISA_';
 const accountName=(process.env[prefix+'ACCOUNT_NAME']||'').trim(),accountNumber=(process.env[prefix+'ACCOUNT_NUMBER']||'').trim();
 if(process.env[prefix+'ENABLED']!=='1'||!accountName||!/^03\d{9}$/.test(accountNumber))return null;
 return {method,test:false,amount:routineFee,accountName,accountNumber};
}
function paymentToken(appointmentId){return createHmac('sha256',key()).update('jazzcash-booking:'+appointmentId).digest('hex')}
function validPaymentToken(appointmentId,token){return typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)&&timingSafeEqual(Buffer.from(token,'hex'),Buffer.from(paymentToken(appointmentId),'hex'))}
function paymentReference(value){const ref=text(value,64,true).replace(/[\s-]/g,'').toUpperCase();if(!/^[A-Z0-9]{6,40}$/.test(ref))fail(400,'Enter a valid payment transaction reference');return ref}
async function body(req){
 try{
  const d=JSON.parse(await readClinicBody(req,24000));
  if(!d||typeof d!=='object'||Array.isArray(d))throw Error();
  return d;
 }catch(e){if(e instanceof ClinicBodyError&&e.status===413)fail(413,'Request too large');fail(400,'Invalid JSON')}
}
// Trust exact configured and Vercel-provided origins, never arbitrary request headers.
export function clinicOriginAllowed(req,env=process.env){
 const origin=req.headers.get('origin');
 if(!origin||origin==='null')return false;
 const normalized=(value,httpsOnly=false)=>{try{const u=new URL(value);if(u.username||u.password||u.search||u.hash||u.pathname!=='/'||!['http:','https:'].includes(u.protocol)||(httpsOnly&&u.protocol!=='https:'))return null;return u.origin}catch{return null}};
 if(normalized(origin)!==origin)return false;
 const allowed=new Set();
 const configured=normalized(env.CLINIC_ORIGIN,Boolean(env.VERCEL));
 if(configured)allowed.add(configured);
 if(env.VERCEL&&env.VERCEL_ENV==='preview'){
   for(const hostname of [env.VERCEL_URL,env.VERCEL_BRANCH_URL]){
     if(typeof hostname==='string'&&/^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.vercel\.app$/i.test(hostname)){
       const trusted=normalized('https://'+hostname,true);
       if(trusted)allowed.add(trusted);
     }
   }
 }
 if(!env.VERCEL&&!env.CLINIC_ORIGIN){const local=new URL(req.url);if(['localhost','127.0.0.1','[::1]'].includes(local.hostname))allowed.add(local.origin)}
 return allowed.has(origin);
}


// Email recovery uses a verified address, never an arbitrary reset destination.
function recoveryConfig(env=process.env){
 if(env.CLINIC_STAFF_RECOVERY_ENABLED!=='1')return null;
 const origin=env.CLINIC_ORIGIN;
 try{const u=new URL(origin);if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password)return null;}catch{return null}
 const apiKey=env.CLINIC_RESEND_API_KEY||env.RESEND_API_KEY,from=env.CLINIC_RESEND_FROM;
 if(apiKey&&from)return {provider:'resend',apiKey,from,origin};
 const host=env.CLINIC_SMTP_HOST,port=Number(env.CLINIC_SMTP_PORT),user=env.CLINIC_SMTP_USER,pass=env.CLINIC_SMTP_PASSWORD,smtpFrom=env.CLINIC_SMTP_FROM;
 if(!host||![465,587].includes(port)||!user||!pass||!smtpFrom)return null;
 return {provider:'smtp',host,port,user,pass,from:smtpFrom,origin};
}
const recoveryAddress=v=>{const a=email(v).toLowerCase();if(!a)fail(400,'Enter a valid email address');return a};
const recoveryOtpHash=(role,purpose,challengeId,code,current)=>createHmac('sha256',key()).update(JSON.stringify(['staff-email-recovery-v1',role,purpose,challengeId,code,current])).digest('hex');
async function sendRecoveryCode(cfg,to,code,link){
 const subject=link?'Reset your clinic staff password':'Clinic staff verification code';
 const message='Your clinic staff verification code is '+code+'.'+(link?'\n\nReset password: '+link:'')+'\n\nExpires in 10 minutes. Do not share this code or link. If you did not request this, ignore this email.';
 try{
 if(cfg.provider==='resend'){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+cfg.apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:cfg.from,to:[to],subject,text:message}),signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Email rejected');
 const result=await response.json();if(!result.id)throw Error('Email unconfirmed');
 }else{
 const {default:nodemailer}=await import('nodemailer');
 const transport=nodemailer.createTransport({host:cfg.host,port:cfg.port,secure:cfg.port===465,requireTLS:true,auth:{user:cfg.user,pass:cfg.pass},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
 const result=await transport.sendMail({from:cfg.from,to,subject,text:message});
 if(!result.accepted?.length)throw Error('Not accepted');
 }
 }catch{fail(503,'Email verification temporarily unavailable. Try again later.')}
}
// Reuse the configured clinic mail sender, without changing provider or using SMS.
function patientOtpConfig(){
 if(process.env.VERCEL&&process.env.VERCEL_ENV!=='production')return null;
 const cfg=recoveryConfig();
 // The clinic's existing Resend SMTP key also supports the provider's HTTPS API.
 if(cfg?.provider==='smtp'&&cfg.host==='smtp.resend.com'&&cfg.user==='resend')return {provider:'resend',apiKey:cfg.pass,from:cfg.from,origin:cfg.origin};
 return cfg;
}
async function sendPatientOtp(cfg,to,code,challengeId){
 const subject='Clinic verification code',message='Your one-time clinic verification code is '+code+'. It expires in 10 minutes. Do not share it. If you did not request it, ignore this email.';
 if(cfg.provider==='resend'){
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+cfg.apiKey,'Content-Type':'application/json','Idempotency-Key':'patient-otp-'+challengeId},body:JSON.stringify({from:cfg.from,to:[to],subject,text:message}),signal:AbortSignal.timeout(10000)});
  if(!r.ok||!(await r.json()).id)throw Error('Email unavailable');
 }else{
  const {default:nodemailer}=await import('nodemailer');
  const transport=nodemailer.createTransport({host:cfg.host,port:cfg.port,secure:cfg.port===465,requireTLS:true,auth:{user:cfg.user,pass:cfg.pass},connectionTimeout:6000,greetingTimeout:6000,socketTimeout:8000});
  const r=await transport.sendMail({from:cfg.from,to,subject,text:message});if(!r.accepted?.length)throw Error('Email unavailable');
 }
}
async function resolveMedicalCredential(db,credential){
 let patientId,contact;
 const decoded=decodePatientPortalId(credential);
 if(decoded){
  patientId=decoded.patient;contact=await db.get('audit',contactId(key(),patientId));
  if(!contact||!matchesPatientPortalId(key(),decoded,contact.version))return null;
 }else{
  // Status-only offline IDs never authorize medical access. Existing online ID
  // can identify a linked, approved patient, but never unlock records alone.
  let proof;try{proof=bookingAuth({bookingId:credential},true)}catch{return null}
  const a=await db.get('appointments',proof.id);
  if(!a||a.archivedAt||!['approved','completed'].includes(a.status)||!a.patientId||!(Date.parse(a.createdAt)+trackerLifetime>Date.now()))return null;
  patientId=a.patientId;contact=await db.get('audit',contactId(key(),patientId));
 }
 if(!contact||contact.action!=='patient_portal_contact_v1'||contact.target!==patientId)return null;
 const patient=await db.get('patients',patientId);
 if(!patient||patient.archivedAt)return null;
 return {patientId,contact};
}
async function eligibleEmailGrants(db,patientId,version){
 const rows=await db.list('audit',{action:portalReleaseAction,target:patientId,state:'active',mode:EMAIL_RELEASE_MODE,contactVersion:version},100);
 return rows.filter(row=>activeEmailRelease(row,version));
}
// Notify only the contact address supplied on the booking; never include clinical details.
// Use only each role's verified recovery address; never expose it in the booking response.
async function sendVerifiedStaffAlert(db,role,subject,message,idempotencyKey){
 const env=process.env;
 const apiKey=env.CLINIC_RESEND_API_KEY||env.RESEND_API_KEY||(env.CLINIC_SMTP_HOST==='smtp.resend.com'&&env.CLINIC_SMTP_USER==='resend'?env.CLINIC_SMTP_PASSWORD:'');
 const from=env.CLINIC_RESEND_FROM||env.CLINIC_SMTP_FROM;
 if(env.VERCEL_ENV!=='production'||!apiKey||!from||!db.staffRecovery)return {state:'not_configured'};
 try{
  const encrypted=await db.staffRecovery(role);
  if(!encrypted)return {state:'no_verified_email'};
  const to=unseal(encrypted).email;
  if(!to)return {state:'no_verified_email'};
  const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},body:JSON.stringify({from,to:[to],subject,text:message}),signal:AbortSignal.timeout(10000)});
  if(!res.ok){console.warn('Clinic staff email rejected',role,res.status);return {state:'failed',httpStatus:res.status}}
  const result=await res.json();
  return result.id?{state:'accepted',providerId:String(result.id)}:{state:'unconfirmed'};
 }catch{console.warn('Clinic staff email outcome unconfirmed',role);return {state:'unconfirmed'}}
}
async function notifyStaffBookingEmail(db,record){
 const message='A new appointment request is waiting for your review. Please log in to the clinic dashboard to approve, reject or reschedule the appointment.\n\nQueue #'+record.queueNumber+'\n\nOpen Clinic Dashboard: https://www.drsharifentclinic.com/staff';
 const roles=['admin','doctor'];
 const results=await Promise.all(roles.map(role=>sendVerifiedStaffAlert(db,role,'New Appointment Received',message,'clinic-booking-'+record.id+'-'+role)));
 return {states:Object.fromEntries(roles.map((role,i)=>[role,results[i].state])),receipts:Object.fromEntries(roles.map((role,i)=>[role,{...results[i],checkedAt:now()}]))};
}
async function notifyPatientDecision(db,appointmentId,to,event){
 let state='not_configured',providerId;
 const env=process.env;
 const apiKey=env.CLINIC_RESEND_API_KEY||env.RESEND_API_KEY||(env.CLINIC_SMTP_HOST==='smtp.resend.com'&&env.CLINIC_SMTP_USER==='resend'?env.CLINIC_SMTP_PASSWORD:'');
 const from=env.CLINIC_RESEND_FROM||env.CLINIC_SMTP_FROM;
 if(!to)state='no_email';
 else if(env.VERCEL_ENV==='production'&&apiKey&&from){
  const labels={approved:'approved',rejected:'not approved',postponed:'rescheduled',cancelled:'cancelled'};
  const message='Your clinic appointment request has been '+labels[event.decision]+'.'+(event.date?'\nAppointment date: '+event.date+' at '+event.time+' (Pakistan time).':'')+'\nIf you have questions, please contact the clinic.\nPlease do not reply with personal or medical information.';
  try{
   const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'clinic-decision-'+event.id},body:JSON.stringify({from,to:[to],subject:'Clinic appointment update',text:message}),signal:AbortSignal.timeout(12000)});
   if(!res.ok)state='failed';
   else{const result=await res.json();providerId=result.id;state=providerId?'accepted':'unconfirmed'}
  }catch{state='unconfirmed'}
 }
 try{
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row)return;
   const history=(row.decisionHistory||[]).map(d=>d.id===event.id?{...d,notification:state,notificationCheckedAt:now()}:d);
   await tx.update('appointments',appointmentId,{decisionHistory:history});
  });
 }catch{console.error('Patient notification status could not be recorded')}
 return state;
}
async function issueRecoveryEmail(db,cfg,role,purpose,to,current,encrypted){
 const challengeId=randomBytes(32).toString('hex'),code=String(randomInt(0,1000000)).padStart(6,'0');
 const token=purpose==='reset'?randomBytes(32).toString('hex'):null;
 const otpHash=recoveryOtpHash(role,purpose,challengeId,code,current)+(token?'.'+recoveryOtpHash(role,purpose,challengeId,token,current):'');
 const ok=await db.issueStaffChallenge({role,purpose,challengeId,emailEncrypted:encrypted,otpHash});
 if(!ok)fail(429,'Wait at least 60 seconds before requesting another code');
 const link=token?cfg.origin+'/staff#'+new URLSearchParams({reset:'1',role,challenge:challengeId,token}).toString():null;
 await sendRecoveryCode(cfg,to,code,link);
 return challengeId;
}

async function notifyResilientBooking(db,record){
 const [notification,staffEmailNotification]=await Promise.all([notifyStaff(record.queueNumber,'booking'),notifyStaffBookingEmail(db,record)]);
 await db.update('appointments',record.id,{notification,staffEmailNotification:staffEmailNotification.states,staffEmailReceipts:staffEmailNotification.receipts});
}
export async function runClinicAppointmentReminders(){return runAppointmentReminders({db:await store()})}
export async function runOverflowReconciliation(){
 const db=await store(),policy=await readOverflowPolicy(db);
 if(!policy.configured||!await clinicLiveIntakeReady(db))return {status:'not_configured'};
 const raw=process.env.CLINIC_DATABASE_CAPACITY_BYTES||'',capacity=/^[1-9][0-9]{0,14}$/.test(raw)?Number(raw):0;
 if(capacity>0&&db.storageCapacityBytes&&await db.storageCapacityBytes()/capacity>=.95)return {status:'primary_capacity_critical'};
 const env=process.env,key=providerQueueKey(env);
 const result=await reconcileRoutineQueues({db,key,env,providers:[{name:'d1',create:async()=>d1OverflowProvider(env,fetch,'pending')},{name:'drive',create:()=>driveOverflowProvider(policy.connection,env,fetch,'pending')}],notify:r=>notifyResilientBooking(db,r)});
 return {status:'checked',...result};
}
export async function handle(req,action){try{
 const method=req.method,allowed=clinicMethods(action);
 if(!allowed.length)return reply({error:'Not found'},404);
 if(!allowed.includes(method))return reply({error:'Method not allowed'},405,{'Allow':allowed.join(', ')});
 if(method!=='GET'){if(!clinicOriginAllowed(req))fail(403,'Invalid request origin');if(requestMediaType(req)!=='application/json')fail(415,'JSON required')}
 // Malformed or oversized inputs must not open the database connection.
 let b=method==='GET'?{}:await body(req);const db=await store();
 let offlineToken='',offlineFingerprint='';
 if(action==='appointment-availability'&&method==='GET'){
  const day=date(new URL(req.url).searchParams.get('date'),true);
  const diff=Date.parse(day)-Date.parse(today());
  if(diff<0||diff>90*86400000)fail(400,'Choose a date within the next 90 days');
  const times=clinicTimeSlots(day,new Date());
  const rows=times.length?await db.list('appointments',{status:'approved',scheduledDate:day},250):[];
  const taken=new Set(rows.map(r=>timeMinutes(r.scheduledTime)));
  return reply({date:day,slots:times.filter(t=>!taken.has(timeMinutes(t))),subjectToConfirmation:true});
 }
 if(action==='appointment-status'&&method==='POST'){
  await rate(db,req,'appointment-status',15,900);
  const {id:appointmentId,readOnly}=bookingAuth(b);
  const row=await db.get('appointments',appointmentId);
  if(!row||!Number.isFinite(Date.parse(row.createdAt))||Date.now()-Date.parse(row.createdAt)>trackerLifetime)fail(403,'Booking not available or expired. If your request was queued, check after import or contact the clinic.');
  const schedule={queueNumber:row.queueNumber,status:row.status,requestedDate:row.preferredDate||'',requestedTime:row.preferredTime||'',confirmedDate:row.status==='approved'||row.status==='completed'?row.scheduledDate||'':'',confirmedTime:row.status==='approved'||row.status==='completed'?row.scheduledTime||'':''};
  if(readOnly)return reply({...schedule,readOnly:true});
  // Explicit allowlist: no clinical, contact, identity, transaction or provider details.
  let videoJoinUrl=null;
  if(videoJoinWindow(row)&&row.videoJoinEncrypted&&row.videoJoinBinding===videoBinding(row))videoJoinUrl=validateMeetLink(unseal(row.videoJoinEncrypted).url);
  return reply({...schedule,paymentStatus:row.paymentStatus||'pay_at_clinic',emailReminderAvailable:!!row.email&&['pending','approved'].includes(row.status),emailReminderOptIn:row.reminderOptIn===true,reminderState:row.reminderReceipt?.state||'not_sent',videoVisit:videoVisit(row),videoJoinAvailable:!!videoJoinUrl,videoJoinUrl,changeRequest:row.patientChangeRequest?{type:row.patientChangeRequest.type,date:row.patientChangeRequest.date,time:row.patientChangeRequest.time,state:row.patientChangeRequest.state}:null});
 }
 if(action==='appointment-video-link'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  await rate(db,req,'appointment-video-link',10,900,session.role);
  if(!passwordOK(b.password,await currentStaffPassword(db,'doctor')))fail(403,'Current doctor password required');
  const remove=b.remove===true; if(b.remove!==undefined&&typeof b.remove!=='boolean')fail(400,'Invalid removal flag');
  const appointmentId=text(b.id,80,true),url=remove?null:validateMeetLink(b.url);
  if(!remove&&(!url||b.confirm!=='PRIVATE_MEETING_AND_PATIENT_VERIFIED'))fail(400,'Confirm a private meeting with restricted admission and verified patient identity.');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||!videoVisit(row))fail(404,'Video consultation not found');
   if(!remove&&(row.status!=='approved'||row.archivedAt||!isFutureClinicAppointmentTime(row.scheduledDate,row.scheduledTime)))fail(409,'Confirm a future video consultation first.');
   if(b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Appointment changed. Refresh first.');
   const patch=remove?{videoJoinEncrypted:'',videoJoinBinding:''}:{videoJoinEncrypted:seal({url}),videoJoinBinding:videoBinding(row)};
   await tx.update('appointments',appointmentId,{...patch,updatedAt:now()});
   await audit(tx,session.role,remove?'clinic_video_link_removed':'clinic_video_link_configured',appointmentId);
  });return reply({ok:true});
 }
 if(action==='appointment-reminder-preference'&&method==='POST'){
  await rate(db,req,'appointment-reminder-preference',8,900);
  const {id:appointmentId}=bookingAuth(b,true);
  if(typeof b.enabled!=='boolean')fail(400,'Choose a reminder preference');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||!Number.isFinite(Date.parse(row.createdAt))||Date.now()-Date.parse(row.createdAt)>trackerLifetime)fail(403,'Invalid or expired access code. Contact the clinic.');
   if(row.archivedAt||!['pending','approved'].includes(row.status)||!row.email)fail(409,'Email reminders are unavailable for this appointment.');
   await tx.update('appointments',appointmentId,{reminderOptIn:b.enabled,reminderPreferenceAt:now()});
   await audit(tx,'patient',b.enabled?'appointment_reminder_opt_in':'appointment_reminder_opt_out',appointmentId);
  });return reply({enabled:b.enabled});
 }
 if(action==='appointment-reminder-policy'&&method==='GET'){
  await staff(req,db,['admin','doctor']);return reply(await reminderStatus(db));
 }
 if(action==='appointment-reminder-policy'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  await rate(db,req,'appointment-reminder-policy',4,900,session.role);
  if(typeof b.enabled!=='boolean'||!passwordOK(b.password,await currentStaffPassword(db,'doctor')))fail(403,'Current doctor password required');
  const cfg=reminderConfig();
  if(b.enabled&&(!cfg||b.confirm!=='VERIFIED_EXISTING_SENDER_AND_QUOTA'))fail(400,'Confirm your existing email sender and quota before enabling reminders.');
  await db.queueTransaction(async tx=>{
   const row={id:reminderPolicyId,action:'clinic_reminder_policy_v1',role:'doctor',enabled:b.enabled,binding:cfg?.binding||'',createdAt:now()};
   if(await tx.get('audit',row.id))await tx.update('audit',row.id,row);else await tx.insert('audit',row);
   await audit(tx,session.role,b.enabled?'appointment_reminders_enabled':'appointment_reminders_disabled','staff');
  });return reply(await reminderStatus(db));
 }
 if(action==='appointment-change-request'&&method==='POST'){
  await rate(db,req,'appointment-change-request',5,900);
  const {id:appointmentId}=bookingAuth(b,true);
  if(b.confirm!==true||!['cancel','reschedule'].includes(b.type))fail(400,'Confirm the requested change');
  const requestedDate=b.type==='reschedule'?date(b.date,true):'',requestedTime=b.type==='reschedule'?text(b.time,40,true):'';
  if(b.type==='reschedule'&&(!isFutureClinicAppointmentTime(requestedDate,requestedTime)||Date.parse(requestedDate)-Date.parse(today())>90*86400000))fail(400,'Choose a future clinic appointment time within 90 days.');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||!Number.isFinite(Date.parse(row.createdAt))||Date.now()-Date.parse(row.createdAt)>trackerLifetime)fail(403,'Invalid or expired access code. Contact the clinic.');
   if(row.archivedAt||!['pending','approved'].includes(row.status))fail(409,'Appointment is closed. Contact the clinic.');
   if(row.patientChangeRequest?.state==='pending')fail(409,'A change request is already awaiting clinic review.');
   const requestedAt=now();
   await tx.update('appointments',appointmentId,{patientChangeRequest:{type:b.type,date:requestedDate,time:requestedTime,state:'pending',requestedAt},updatedAt:requestedAt},{status:row.status});
   await audit(tx,'patient','appointment_change_requested',appointmentId);
  });
  return reply({ok:true,state:'pending'},202);
 }
 if(action==='appointment-change-review'&&method==='POST'){
  const session=await staff(req,db,['admin','doctor']);
  const appointmentId=text(b.id,80,true);
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||row.patientChangeRequest?.state!=='pending'||b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Request changed; refresh first');
   await tx.update('appointments',appointmentId,{patientChangeRequest:{...row.patientChangeRequest,state:'reviewed'},updatedAt:now()},{status:row.status});
   await audit(tx,session.role,'appointment_change_reviewed',appointmentId);
  });return reply({ok:true});
 }
 if(action==='patient-portal-release'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  await rate(db,req,'patient-portal-release',10,900,session.id);
  const stored=db.staffPassword?await db.staffPassword('doctor'):(!process.env.VERCEL&&!process.env.DATABASE_URL?process.env.CLINIC_DOCTOR_PASSWORD_HASH:null);
  if(!passwordOK(b.password,stored))fail(403,'Current doctor password required');
  const patientId=text(b.patientId,80,true);
  if(b.confirm!=='IDENTITY_VERIFIED_AND_CONTENT_APPROVED')fail(400,'Doctor must verify identity and approve the exact information');
  const summary=text(b.summary,3000,true),medicines=text(b.medicines,2000),followUp=text(b.followUp,1000);
  const emailMode=b.mode===EMAIL_RELEASE_MODE;
  if(b.mode!==undefined&&!emailMode)fail(400,'Invalid release method');
  const to=emailMode?normalizePortalEmail(b.email):'';
  if(emailMode&&(!to||b.emailConfirm!=='EXCLUSIVE_PATIENT_EMAIL_VERIFIED'))fail(400,'Verify the patient’s own email before approving access');
  if(emailMode&&!patientOtpConfig())fail(503,'Clinic email verification is not configured. Contact the clinic owner.');
  const code=randomBytes(32).toString('hex'),releaseId=hash(code),issuedAt=now(),expiresAt=new Date(Date.now()+(emailMode?EMAIL_RELEASE_MS:portalLifetime)).toISOString();
  const portalId=await db.queueTransaction(async tx=>{
   const patient=await tx.get('patients',patientId);
   if(!patient||patient.archivedAt)fail(404,'Active patient not found');
   let contact=null;
   if(emailMode){
    const cid=contactId(key(),patientId),binding=contactBinding(key(),patientId,to);
    contact=await tx.get('audit',cid);
    if(!contact||contact.binding!==binding||b.rotatePortalId===true){
     const next={id:cid,action:'patient_portal_contact_v1',role:'doctor',target:patientId,binding,emailEncrypted:seal({email:to}),version:nonce(),createdAt:issuedAt};
     if(contact){await tx.update('audit',cid,next);await audit(tx,'doctor','patient_portal_contact_replaced',patientId)}
     else await tx.insert('audit',next);
     contact=next;
    }
   }
   await tx.insert('audit',{id:releaseId,action:portalReleaseAction,role:'doctor',target:patientId,createdAt:issuedAt,expiresAt,state:'active',...(emailMode?{mode:EMAIL_RELEASE_MODE,contactVersion:contact.version}:{}),releasedDetails:seal({summary,medicines,followUp})});
   await audit(tx,'doctor','patient_portal_release_created',releaseId);
   return emailMode?issuePatientPortalId(key(),patientId,contact.version):'';
  });
  return reply(emailMode?{portalId,expiresAt,mode:EMAIL_RELEASE_MODE}:{code,expiresAt},201);
 }
 if(action==='patient-portal-releases'&&method==='GET'){
  await staff(req,db,['doctor']);
  const patientId=text(new URL(req.url).searchParams.get('patientId'),80,true);
  const rows=await db.list('audit',{action:portalReleaseAction,target:patientId},100);
  const contact=await db.get('audit',contactId(key(),patientId));
  return reply({emailAvailable:!!patientOtpConfig(),approvedEmail:contact?.emailEncrypted?unseal(contact.emailEncrypted).email:'',items:rows.map(r=>({id:r.id,createdAt:r.createdAt,expiresAt:r.expiresAt,mode:r.mode===EMAIL_RELEASE_MODE?'email':'code',state:r.state==='active'?(Date.parse(r.expiresAt)<=Date.now()?'expired':r.mode===EMAIL_RELEASE_MODE&&r.contactVersion!==contact?.version?'superseded':'active'):r.state}))});
 }
 if(action==='patient-portal-revoke'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  await rate(db,req,'patient-portal-revoke',10,900,session.id);
  const stored=db.staffPassword?await db.staffPassword('doctor'):(!process.env.VERCEL&&!process.env.DATABASE_URL?process.env.CLINIC_DOCTOR_PASSWORD_HASH:null);
  if(!passwordOK(b.password,stored))fail(403,'Current doctor password required');
  const releaseId=text(b.id,64,true);if(!/^[a-f0-9]{64}$/.test(releaseId))fail(400,'Invalid identifier');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('audit',releaseId);if(!row||row.action!==portalReleaseAction)fail(404,'Release not found');
   if(row.state!=='active')return;
   await tx.update('audit',releaseId,{state:'revoked',releasedDetails:'',revokedAt:now()},{state:'active'});
   await audit(tx,'doctor','patient_portal_release_revoked',releaseId);
  });
  return reply({ok:true});
 }
 if(action==='patient-portal-view'&&method==='POST'){
  await rate(db,req,'patient-portal-view',15,900);
  if(typeof b.code!=='string'||!/^[a-f0-9]{64}$/.test(b.code))fail(403,'Invalid or expired access code. Contact the clinic.');
  const row=await db.get('audit',hash(b.code));
  if(!row||row.action!==portalReleaseAction||row.mode===EMAIL_RELEASE_MODE||row.state!=='active'||!(Date.parse(row.expiresAt)>Date.now())||!row.releasedDetails)fail(403,'Invalid or expired access code. Contact the clinic.');
  const patient=await db.get('patients',row.target);
  if(!patient||patient.archivedAt)fail(403,'Invalid or expired access code. Contact the clinic.');
  const {summary,medicines,followUp}=unseal(row.releasedDetails);
  await audit(db,'patient','patient_portal_release_viewed',row.id);
  return reply({summary,medicines,followUp,expiresAt:row.expiresAt});
 }
 if(action==='patient-portal-otp-start'&&method==='POST'){
  await rate(db,req,'patient-portal-otp-start',8,900);
  const cfg=patientOtpConfig();if(!cfg)fail(503,'Email verification temporarily unavailable. Call the clinic if you need help.');
  const credential=text(b.credential,80,true),to=normalizePortalEmail(b.email);
  if(!to)fail(400,'Enter a valid email address');
  const challengeId=nonce(),code=makeCode(),credentialHash=hash(credential);
  // The same response is used regardless of a matching approved contact, grant,
  // cooldown, quota, or actual delivery. Codes never enter logs or response.
  const claim=await db.queueTransaction(async tx=>{
   const access=await resolveMedicalCredential(tx,credential);
   if(!access||!safeEqual(access.contact.binding,contactBinding(key(),access.patientId,to)))return null;
   if(!(await eligibleEmailGrants(tx,access.patientId,access.contact.version)).length)return null;
   const cid=otpId(key(),access.patientId),previous=await tx.get('audit',cid);
   if(previous&&Date.now()-Date.parse(previous.createdAt)<60000)return null;
   const day=today(),counterId='clinic-patient-otp-day:'+day,quota=await tx.get('audit',counterId),count=Number(quota?.count||0);
   // Bounded recipient and shared sender usage. No quota consumption for unknown identities.
   const recipientCount=previous?.day===day?Number(previous.dayCount||0):0;
   if(!Number.isSafeInteger(count)||count>=25||!Number.isSafeInteger(recipientCount)||recipientCount>=5)return null;
   const row={id:cid,action:'patient_portal_otp_v1',role:'system',target:access.patientId,challengeId,credentialHash,contactVersion:access.contact.version,proof:otpHash(key(),access.patientId,access.contact.version,credentialHash,challengeId,code),attempts:0,state:'sending',day,dayCount:recipientCount+1,createdAt:now(),expiresAt:new Date(Date.now()+OTP_MS).toISOString()};
   if(previous)await tx.update('audit',cid,row);else await tx.insert('audit',row);
   if(quota)await tx.update('audit',counterId,{count:count+1});else await tx.insert('audit',{id:counterId,action:'patient_portal_otp_quota_v1',role:'system',count:1,createdAt:now()});
   return {cid};
  });
  if(claim){
   let sent=false;try{await sendPatientOtp(cfg,to,code,challengeId);sent=true}catch{console.warn('Patient portal email delivery not confirmed')}
   await db.queueTransaction(async tx=>{
    const current=await tx.get('audit',claim.cid);
    if(current?.challengeId===challengeId&&current.state==='sending')await tx.update('audit',claim.cid,sent?{state:'sent'}:{state:'failed',proof:''});
   });
  }
  return reply({challengeId,message:'If your details match an approved record and email delivery is available, a code will arrive shortly. Check spam or contact the clinic if needed.'},202);
 }
 if(action==='patient-portal-otp-verify'&&method==='POST'){
  await rate(db,req,'patient-portal-otp-verify',15,900);
  const credential=text(b.credential,80,true),to=normalizePortalEmail(b.email),challengeId=text(b.challengeId,48,true),code=text(b.code,6,true);
  if(!to||!/^\d{6}$/.test(code)||! /^[a-f0-9]{48}$/.test(challengeId))fail(403,'Invalid or expired verification code.');
  const credentialHash=hash(credential);
  const result=await db.queueTransaction(async tx=>{
   const access=await resolveMedicalCredential(tx,credential);
   if(!access||!safeEqual(access.contact.binding,contactBinding(key(),access.patientId,to)))return null;
   const cid=otpId(key(),access.patientId),row=await tx.get('audit',cid);
   if(!row||row.state!=='sent'||row.challengeId!==challengeId||row.contactVersion!==access.contact.version||row.credentialHash!==credentialHash||!(Date.parse(row.expiresAt)>Date.now())||!Number.isInteger(row.attempts)||row.attempts>=OTP_ATTEMPTS)return null;
   const expected=otpHash(key(),access.patientId,access.contact.version,credentialHash,challengeId,code);
   if(!safeEqual(row.proof,expected)){
    const attempts=row.attempts+1;await tx.update('audit',cid,{attempts,...(attempts>=OTP_ATTEMPTS?{state:'locked',proof:''}:{})});return null;
   }
   const grants=await eligibleEmailGrants(tx,access.patientId,access.contact.version);
   await tx.update('audit',cid,{state:'consumed',proof:'',consumedAt:now()});
   if(!grants.length)return null;
   await audit(tx,'patient','patient_portal_otp_viewed',access.patientId);
   return grants.map(g=>{const {summary,medicines,followUp}=unseal(g.releasedDetails);return {summary,medicines,followUp,createdAt:g.createdAt,expiresAt:g.expiresAt}});
  });
  if(!result)fail(403,'Invalid or expired verification code. Request a new code if needed.');
  return reply({items:result});
 }
 if(action==='storage-overflow-public-status'&&method==='GET'){
  const policy=await readOverflowPolicy(db);return reply({available:policy.enabled===true&&await clinicLiveIntakeReady(db)});
 }
 if(action==='book-resilient'&&method==='POST'){
  const policy=await readOverflowPolicy(db);
  if(!policy.enabled||!await clinicLiveIntakeReady(db))fail(503,'Emergency storage is not authorized. Use normal booking or call clinic.');
  if(b.cloudConsent!==true||b.consent!==true||b.urgency!=='routine'||b.surgeryId!==undefined||b.paymentMethod!==undefined||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.requestToken||''))fail(400,'Only consented routine unpaid bookings are eligible');
  const service=text(b.service,160,true);if(!['clinic appointment','routine checkup'].includes(service.toLowerCase()))fail(400,'Only a routine clinic appointment can use emergency storage');
  const preferredDate=date(b.preferredDate,true),preferredTime=text(b.preferredTime,40,true);
  if(!isFutureClinicAppointmentTime(preferredDate,preferredTime))fail(400,'Choose a future checkup time during clinic hours. '+CLINIC_HOURS_TEXT);
  const payload={consent:true,urgency:'routine',firstName:text(b.firstName,80,true),lastName:text(b.lastName,80,true),phone:phone(b.phone),email:email(b.email),preferredDate,preferredTime,service};
  const clinical={address:text(b.address,250),city:text(b.city,100),symptoms:text(b.symptoms,3000)};
  const env=process.env,queueKey=providerQueueKey(env);let d1;try{d1=d1OverflowProvider(env,fetch,'pending')}catch{}
  try{
   const result=await routeRoutineBooking({db,env,key:queueKey,payload,requestToken:b.requestToken,clinical,d1,admitPrimary:()=>rate(db,req,'book',10,900),admitSecondary:async()=>{
    if(!d1)fail(503,'Emergency admission is unavailable. Call the clinic.');
    const ip=(req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim().slice(0,100);
    const scope=createHmac('sha256',Buffer.from(queueKey,'hex')).update('overflow-admission-v1:'+ip).digest('hex');
    try{return await d1.admit(scope,Math.floor(Date.now()/900000))}catch{fail(503,'Emergency admission is unavailable. Call the clinic.')}
   },primaryCritical:async()=>{
    const raw=env.CLINIC_DATABASE_CAPACITY_BYTES||'',capacity=/^[1-9][0-9]{0,14}$/.test(raw)?Number(raw):0;
    return capacity>0&&Number.isSafeInteger(capacity)&&!!db.storageCapacityBytes&&await db.storageCapacityBytes()/capacity>=.95;
   },createDrive:()=>driveOverflowProvider(policy.connection,env,fetch,'pending'),notify:r=>notifyResilientBooking(db,r)});
   return reply({...result.data,...(result.statusCode===202&&result.data.requestId?{bookingId:issueBookingId(primaryId(result.data.requestId),true)}:result.data.id?{trackingCode:trackingCode(result.data.id),bookingId:issueBookingId(result.data.id)}:{})},result.statusCode);
  }catch(e){if(e instanceof HttpError)throw e;if(e?.code==='OVERFLOW_CONFLICT')fail(409,'Request identifier conflict. Contact clinic.');if([400,409,429,503].includes(e?.status))fail(e.status,e.message);throw e}
 }
 if(action==='offline-booking-key'&&method==='GET'){
  if(!await clinicLiveIntakeReady(db))fail(503,'Booking is unavailable');return reply(patientOfflinePublic());
 }
 if(action==='offline-book'&&method==='POST'){
  if(!await clinicLiveIntakeReady(db))fail(503,'Booking is unavailable');
  await rate(db,req,'offline-book',10,900);
  const decoded=openPatientOfflineEnvelope(b);b=decoded.payload;
  if(b.consent!==true||b.urgency!=='routine'||b.paymentMethod!==undefined)fail(400,'Only routine, unpaid appointment requests with consent can be queued offline');
  offlineToken=createHmac('sha256',key()).update('clinic-offline-request-v1:'+decoded.token).digest('hex');
  offlineFingerprint=createHmac('sha256',key()).update(JSON.stringify(decoded.payload)).digest('hex');
  action='book';
 }




 if(action==='staff-recovery-status'&&method==='GET'){
  return reply({available:Boolean(recoveryConfig()&&db.staffRecovery&&db.enrollStaffRecovery)});
 }
 if(action==='staff-recovery-enrollment-status'&&method==='GET'){
  const s=await staff(req,db,['admin','doctor']);
  return reply({available:Boolean(recoveryConfig()&&db.enrollStaffRecovery),verified:Boolean(db.staffRecovery&&await db.staffRecovery(s.role))});
 }
 if(action==='staff-email-test'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);
  await rate(db,req,'staff-email-test',3,900,s.role);
  const result=await sendVerifiedStaffAlert(db,s.role,'Clinic appointment alert test','This is a test of new appointment email alerts for your clinic account. No patient record has been created.','clinic-test-'+id());
  return reply({state:result.state,providerId:result.providerId||null});
 }
 if(action==='staff-recovery-enroll-start'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']),cfg=recoveryConfig();
  if(!cfg||!db.enrollStaffRecovery)fail(503,'Email recovery is not configured');
  await rate(db,req,'recovery-enroll-ip',5,900);await rate(db,req,'recovery-enroll-role',3,900,s.role);
  const current=await db.staffPassword(s.role);
  if(!passwordOK(b.currentPassword,current))fail(403,'Current password required');
  const to=recoveryAddress(b.email);
  const challengeId=await issueRecoveryEmail(db,cfg,s.role,'setup',to,current,seal({email:to}));
  return reply({challengeId});
 }
 if(action==='staff-recovery-enroll-finish'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);
  if(!recoveryConfig()||!db.enrollStaffRecovery)fail(503,'Email recovery is not configured');
  await rate(db,req,'recovery-enroll-finish-ip',10,900);await rate(db,req,'recovery-enroll-finish-role',5,900,s.role);
  const current=await db.staffPassword(s.role);
  if(!passwordOK(b.currentPassword,current))fail(403,'Current password required');
  if(typeof b.challengeId!=='string'||! /^[a-f0-9]{64}$/.test(b.challengeId)||typeof b.code!=='string'||! /^\d{6}$/.test(b.code))fail(400,'Invalid or expired code');
  const ok=await db.enrollStaffRecovery({role:s.role,challengeId:b.challengeId,otpHash:recoveryOtpHash(s.role,'setup',b.challengeId,b.code,current),expectedHash:current});
  if(!ok)fail(400,'Invalid or expired code');
  try{await audit(db,s.role,'staff_recovery_email_verified','staff')}catch{console.error('Recovery audit unavailable')}
  return reply({ok:true});
 }
 if(action==='staff-recovery-start'&&method==='POST'){
  const cfg=recoveryConfig();if(!cfg||!db.staffRecovery||!db.finishStaffChallenge)fail(503,'Email recovery is not configured. Contact the clinic owner.');
  key();await rate(db,req,'staff-recovery-start',5,900);
  const to=recoveryAddress(b.email),role=b.role;
  if(!['admin','doctor'].includes(role))fail(400,'Select staff role');
  const fake=()=>reply({challengeId:randomBytes(32).toString('hex')});
  const encrypted=await db.staffRecovery(role),current=await db.staffPassword(role);
  if(!encrypted||!current||unseal(encrypted).email!==to)return fake();
  await rate(db,req,'staff-recovery-account-start',3,900,role);
  const challengeId=await issueRecoveryEmail(db,cfg,role,'reset',to,current,encrypted);
  return reply({challengeId});
 }
 if(action==='staff-recovery-reset'&&method==='POST'){
  if(!recoveryConfig()||!db.staffRecovery||!db.finishStaffChallenge)fail(503,'Email recovery is not configured');
  key();await rate(db,req,'staff-recovery-reset',10,900);
  const role=b.role,linkMode=typeof b.token==='string'&&/^[a-f0-9]{64}$/.test(b.token);
  const proof=linkMode?b.token:b.code;
  if(!['admin','doctor'].includes(role)||typeof b.challengeId!=='string'||! /^[a-f0-9]{64}$/.test(b.challengeId)||(!linkMode&&(typeof proof!=='string'||! /^\d{6}$/.test(proof))))fail(400,'Invalid or expired code or link');
  const to=linkMode?null:recoveryAddress(b.email);
  await rate(db,req,'staff-recovery-account-reset',5,900,role);
  const encrypted=await db.staffRecovery(role),current=await db.staffPassword(role);
  if(!encrypted||!current||(!linkMode&&unseal(encrypted).email!==to))fail(400,'Invalid or expired code or link');
  if(typeof b.password!=='string'||b.password.length<8||b.password.length>128||b.password!==b.confirmPassword||b.password.toLowerCase().includes('password')||passwordOK(b.password,current))fail(400,'Choose and confirm a new unique password of at least 8 characters');
  const salt=randomBytes(16).toString('hex'),encoded=salt+':'+scryptSync(b.password,salt,64).toString('hex');
  const ok=await db.finishStaffChallenge({role,purpose:'reset',challengeId:b.challengeId,otpHash:recoveryOtpHash(role,'reset',b.challengeId,proof,current),passwordHash:encoded,expectedHash:current});
  if(!ok)fail(400,'Invalid or expired code');
  try{await audit(db,role,'staff_password_reset','staff')}catch{console.error('Staff recovery audit unavailable')}
  return reply({ok:true},200,{'Set-Cookie':cookie(req,'',0)});
 }
 if(action==='staff-mfa-status'&&method==='GET'){
  const session=await staff(req,db,['admin','doctor']),mfa=await db.get('audit',mfaRecordId(session.role));
  return reply({enabled:mfa?.enabled===true,recoveryCodesRemaining:mfa?.enabled?mfa.recoveryHashes.length:0});
 }
 if(action==='staff-mfa-start'&&method==='POST'){
  const session=await staff(req,db,['admin','doctor']);
  await rate(db,req,'staff-mfa-start',5,900,session.role);
  if(!passwordOK(b.password,await currentStaffPassword(db,session.role)))fail(403,'Current password required');
  const secret=newTotpSecret(),codes=newRecoveryCodes(),version=randomBytes(16).toString('hex'),enrollmentId=randomBytes(24).toString('hex');
  const expiresAt=new Date(Date.now()+600000).toISOString();
  await db.queueTransaction(async tx=>{
   const active=await tx.get('audit',mfaRecordId(session.role));
   if(active?.enabled)fail(409,'Two-factor authentication is already enabled. Disable it with your current factor before enrolling another device.');
   if(!mfaVersionMatches(session,active))fail(401,'Security settings changed. Sign in again.');
   const pending={id:mfaPendingId(session.role),action:'staff_mfa_pending_v1',role:session.role,version,sessionId:session.id,enrollmentId,createdAt:now(),expiresAt,state:'pending',secretEncrypted:seal({secret}),recoveryHashes:codes.map(code=>recoveryCodeHash(key(),session.role,version,code))};
   if(await tx.get('audit',pending.id))await tx.update('audit',pending.id,pending);else await tx.insert('audit',pending);
  });
  return reply({secret,recoveryCodes:codes,enrollmentId,expiresAt});
 }
 if(action==='staff-mfa-enable'&&method==='POST'){
  const session=await staff(req,db,['admin','doctor']);
  await rate(db,req,'staff-mfa-enable',8,900,session.role);
  if(b.savedRecoveryCodes!==true||!passwordOK(b.password,await currentStaffPassword(db,session.role)))fail(403,'Current password and recovery-code confirmation required');
  await db.queueTransaction(async tx=>{
   const active=await tx.get('audit',mfaRecordId(session.role)),pending=await tx.get('audit',mfaPendingId(session.role));
   if(active?.enabled||!mfaVersionMatches(session,active))fail(409,'Security settings changed. Sign in again.');
   if(!pending||pending.state!=='pending'||pending.sessionId!==session.id||pending.enrollmentId!==b.enrollmentId||!(Date.parse(pending.expiresAt)>Date.now()))fail(403,'Enrollment expired. Start again.');
   const counter=matchTotp(unseal(pending.secretEncrypted).secret,b.code,-1);
   if(counter===null)fail(403,'Invalid authenticator code. Try a fresh code.');
   const record={id:mfaRecordId(session.role),action:'staff_mfa_config_v1',role:session.role,version:pending.version,enabled:true,secretEncrypted:pending.secretEncrypted,recoveryHashes:pending.recoveryHashes,lastCounter:counter,createdAt:now()};
   if(active)await tx.update('audit',record.id,record);else await tx.insert('audit',record);
   if(!await tx.update('sessions',session.id,{mfaVersion:record.version}))fail(401,'Session expired');
   await tx.update('audit',pending.id,{state:'completed',secretEncrypted:'',recoveryHashes:[],enrollmentId:'',sessionId:''});
   await audit(tx,session.role,'staff_mfa_enabled','staff');
  });
  try{await sendVerifiedStaffAlert(db,session.role,'Clinic account security updated','Two-factor authentication was enabled for your clinic account. If you did not make this change, contact the clinic owner immediately.','mfa-enable-'+id())}catch{}
  return reply({enabled:true});
 }
 if(action==='staff-mfa-disable'&&method==='POST'){
  const session=await staff(req,db,['admin','doctor']);
  await rate(db,req,'staff-mfa-disable',5,900,session.role);
  if(b.confirm!==true||!passwordOK(b.password,await currentStaffPassword(db,session.role)))fail(403,'Current password and confirmation required');
  await db.queueTransaction(async tx=>{
   const active=await tx.get('audit',mfaRecordId(session.role));
   if(!active?.enabled||!mfaVersionMatches(session,active))fail(409,'Security settings changed. Sign in again.');
   if(!mfaProof(active,b.code))fail(403,'Current authenticator or recovery code required');
   const version=randomBytes(16).toString('hex');
   await tx.update('audit',active.id,{enabled:false,version,secretEncrypted:'',recoveryHashes:[],lastCounter:-1});
   if(!await tx.update('sessions',session.id,{mfaVersion:version}))fail(401,'Session expired');
   await audit(tx,session.role,'staff_mfa_disabled','staff');
  });
  try{await sendVerifiedStaffAlert(db,session.role,'Clinic account security updated','Two-factor authentication was disabled for your clinic account. If you did not make this change, contact the clinic owner immediately.','mfa-disable-'+id())}catch{}
  return reply({enabled:false});
 }
 if(action==='staff-invitation-activate'&&method==='POST'){
  await rate(db,req,'staff-invite',8,900);
  const role=b.role,to=requireStaffPhone(role,b.phone);
  if(!invitationAllowed(role,b.invitation))fail(401,'Invalid or expired invitation. Contact the clinic owner.');
  if(await db.get('audit',mfaRecordId(role)))fail(409,'This account has existing security settings. Sign in or contact the clinic owner.');
  await rate(db,req,'staff-invite-account',5,900,role);
  key();
  if(!db.activateStaffInvitation)fail(503,'Staff invitation setup unavailable');
  if(typeof b.password!=='string'||b.password.length<8||b.password.length>128||b.password!==b.confirmPassword||b.password.includes(to.slice(-10))||b.password.toLowerCase().includes('password'))fail(400,'Choose and confirm a unique password of at least 8 characters');
  const salt=randomBytes(16).toString('hex'),encoded=salt+':'+scryptSync(b.password,salt,64).toString('hex');
  const token=randomBytes(32).toString('hex');
  const session={id:hash(token),role,phoneBinding:staffPhoneBinding(role,to),passwordBinding:staffPasswordBinding(role,encoded),createdAt:now(),expiresAt:new Date(Date.now()+8*3600e3)};
  const ok=await db.activateStaffInvitation({role,passwordHash:encoded,inviteHash:hash(b.invitation),session,auditEvent:{id:id(),role,action:'staff_invitation_activated',target:'staff',createdAt:now()}});
  if(!ok)fail(409,'Invitation already used or account already exists. Sign in or contact the clinic owner.');
  return reply({role},201,{'Set-Cookie':cookie(req,token,28800)});
 }
 if(action==='login'&&method==='POST'){
  await rate(db,req,'login',8,900);
  let to;try{to=phone(b.phone)}catch{fail(401,'Invalid login')}
  const role=['admin','doctor'].find(r=>allowedStaffPhone(r)===to);
  if(!role||(b.role!==undefined&&b.role!==role))fail(401,'Invalid login');
  await rate(db,req,'login-account',12,900,role);
  const currentPasswordHash=await currentStaffPassword(db,role);if(!passwordOK(b.password,currentPasswordHash))fail(401,'Invalid login');key();
  const token=randomBytes(32).toString('hex');
  const result=await db.queueTransaction(async tx=>{
   const active=await tx.get('audit',mfaRecordId(role));
   if(active?.enabled){
    if(!b.code)return {required:true};
    const proof=mfaProof(active,b.code);if(!proof)fail(401,'Invalid or already-used security code');
    await tx.update('audit',active.id,proof,{version:active.version});
   }
   await tx.insert('sessions',{id:hash(token),role,phoneBinding:staffPhoneBinding(role,to),passwordBinding:staffPasswordBinding(role,currentPasswordHash),mfaVersion:active?.version||'',createdAt:now(),expiresAt:new Date(Date.now()+8*3600e3)});
   await audit(tx,role,'login','staff');
   return {required:false};
  });
  if(result.required)return reply({mfaRequired:true});
  return reply({role},200,{'Set-Cookie':cookie(req,token,28800)});
 }
 if(action==='logout'&&method==='POST'){const s=await staff(req,db,['admin','doctor']);await db.remove('sessions',s.id);return reply({ok:true},200,{'Set-Cookie':cookie(req,'',0)})}
 if(action==='session'&&method==='GET'){const s=await staff(req,db,['admin','doctor']);return reply({role:s.role})}
 if((action==='google-drive-monitoring'||action==='storage-drive-signal')&&method==='GET'){
  const signalOnly=action==='storage-drive-signal';
  const session=await staff(req,db,signalOnly?['admin','doctor']:['doctor']);
  if(!await storageRateGuard(()=>rate(db,req,action,6,60),action+':'+session.role))fail(429,'Too many storage checks; try again later');
  const checkedAt=now();
  if(!db.driveConnection)return reply({status:'unavailable',checkedAt});
  let connection;try{connection=await db.driveConnection()}catch{return reply({status:'unavailable',checkedAt})}
  if(!connection)return reply({status:'not_connected',checkedAt});
  const verifiedAt=new Date(connection.verified_at).toISOString();
  try{const metrics=await driveMonitoring(driveConfig(),connection);const capacityState=storageCapacity(metrics.usedBytes,metrics.capacityBytes).state;return reply(signalOnly?{status:'connected',checkedAt,capacityState,capacityBytes:metrics.capacityBytes,usedBytes:metrics.usedBytes,availableBytes:metrics.availableBytes}:{status:'connected',checkedAt,verifiedAt,...metrics,capacityState,backupsEnabled:false})}
  catch(e){const reason=['account_verification_required','account_mismatch','invalid_client','invalid_grant','access_denied','unauthorized_client','invalid_scope'].includes(e?.safeReason)?e.safeReason:'connection_check_failed';return reply(signalOnly?{status:'unavailable',checkedAt,capacityState:'unknown'}:{status:'unavailable',checkedAt,verifiedAt,reason,backupsEnabled:false})}
 }
 // The only production entry into the provider adapters is this explicit
 // doctor-only synthetic recovery check. It cannot accept patient payloads.
 if(action==='storage-recovery-test'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  if(b.confirm!=='TEST_SYNTHETIC_STORAGE_ONLY'||Object.keys(b).some(k=>k!=='confirm'))fail(400,'Confirm synthetic storage test only');
  if(process.env.VERCEL_ENV!=='production')fail(503,'Provider test is available only in production');
  if(!await storageRateGuard(()=>rate(db,req,'storage-recovery-test',2,900,session.role),'recovery-test:'+session.role))fail(429,'Try again later');
  let queueKey;try{queueKey=providerQueueKey()}catch{fail(503,'Overflow encryption configuration missing')}
  const [d1,drive]=await Promise.all([
   runProviderRecoveryCheck({name:'d1',key:queueKey,createProvider:async()=>d1OverflowProvider(process.env,fetch,'synthetic')}),
   runProviderRecoveryCheck({name:'drive',key:queueKey,createProvider:async()=>{const connection=await db.driveConnection?.();return driveOverflowProvider(connection,process.env,fetch,'synthetic')}})
  ]);
  return reply({d1,drive,checkedAt:now(),patientDataTransferred:false,automaticOverflowEnabled:false});
 }
 if(action==='storage-overflow-policy'&&(method==='GET'||method==='POST')){
  const session=await staff(req,db,['doctor']);
  if(method==='GET'){const policy=await readOverflowPolicy(db);return reply({configured:policy.configured,enabled:policy.enabled,changedAt:policy.changedAt||null})}
  if(process.env.VERCEL_ENV!=='production')fail(503,'Clinic overflow authorization is production-only');
  if(!['ENABLE_ROUTINE_ENCRYPTED_OVERFLOW','DISABLE_ROUTINE_ENCRYPTED_OVERFLOW'].includes(b.confirm)||Object.keys(b).some(k=>k!=='confirm'))fail(400,'Explicit overflow authorization required');
  await rate(db,req,'storage-overflow-policy',2,900,session.role);
  const connection=await db.driveConnection?.(),binding=overflowBinding(connection,process.env);
  if(!binding)fail(503,'Clinic-only Drive and D1 must be connected');
  const enabled=b.confirm==='ENABLE_ROUTINE_ENCRYPTED_OVERFLOW';
  if(enabled){
   if(!await clinicLiveIntakeReady(db))fail(503,'Clinic booking intake is not authorized');
   const queueKey=providerQueueKey();
   const [d1,drive]=await Promise.all([runProviderRecoveryCheck({name:'d1',key:queueKey,createProvider:async()=>d1OverflowProvider(process.env,fetch,'synthetic')}),runProviderRecoveryCheck({name:'drive',key:queueKey,createProvider:()=>driveOverflowProvider(connection,process.env,fetch,'synthetic')})]);
   if(d1.status!=='verified'||drive.status!=='verified')return reply({enabled:false,d1,drive,error:'Provider recovery was not verified; intake remains unchanged.'},503);
   if(overflowBinding(await db.driveConnection?.(),process.env)!==binding)fail(409,'Drive authorization changed. Retry.');
  }
  await recordOverflowPolicy(db,id(),enabled,binding);return reply({enabled,configured:true});
 }
 if(action==='storage-overflow-review'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  const policy=await readOverflowPolicy(db);if(!policy.configured)fail(503,'Clinical storage authorization not verified');
  await rate(db,req,'storage-overflow-review',5,300,session.role);
  const key=providerQueueKey(),provider=async(source)=>source==='d1'?d1OverflowProvider(process.env,fetch,'pending'):driveOverflowProvider(policy.connection,process.env,fetch,'pending');
  if(b.confirm==='VIEW_ROUTINE_OVERFLOW_REVIEW'&&Object.keys(b).length===1){
   const items=[];const unavailable=[];
   for(const source of ['d1','drive'])try{const p=await provider(source);for(const e of await p.listReview(5)){const r=restoreOverflow(e,key);items.push({source,requestId:e.requestId,name:r.firstName+' '+r.lastName,phone:r.phone,preferredDate:r.preferredDate,preferredTime:r.preferredTime})}}catch{unavailable.push(source)}
   return reply({items,unavailable});
  }
  if(b.confirm==='RETRY_ROUTINE_OVERFLOW_REVIEW'&&['d1','drive'].includes(b.source)&&/^[0-9a-f]{64}$/.test(b.requestId||'')&&Object.keys(b).length===3){
   const p=await provider(b.source);const e=await p.get(b.requestId);if(!e)fail(404,'Request not found');
   restoreOverflow(e,key);const retried=await p.retryReview(e,key);return reply({retried:!!retried});
  }
  fail(400,'Explicit review authorization required');
 }
 if(action==='storage-overflow-reconcile'&&method==='POST'){
  const session=await staff(req,db,['doctor']);
  if(b.confirm!=='RECONCILE_ROUTINE_REQUESTS_ONLY'||Object.keys(b).some(k=>k!=='confirm'))fail(400,'Confirm routine request import only');
  if(!await storageRateGuard(()=>rate(db,req,'storage-overflow-reconcile',3,300,session.role),'overflow-reconcile:'+session.role))fail(429,'Try again later');
  return reply(await runOverflowReconciliation());
 }
 // Independent medical-history archive. This is deliberately not automatic
 // failover and cannot run under the routine appointment consent policy.
 if(action.startsWith('medical-archive-')){
  const session=await staff(req,db,['doctor']);
  if(process.env.VERCEL_ENV!=='production'||!db.medicalArchiveMove||!db.medicalArchiveRestore||!db.medicalArchivePolicyWrite||!db.medicalArchivePatientClear)fail(503,'Medical archive workflow requires production PostgreSQL');
  if(!await storageRateGuard(()=>rate(db,req,action,12,300,session.role),'medical-archive:'+session.role+':'+action))fail(429,'Please retry later');
  const env=process.env,root=archiveRoot(env),connection=await db.driveConnection?.(),binding=medicalArchiveBinding(connection,env);
  const [policy]=await db.list('audit',{action:'medical_archive_policy_v1'},1);
  const enabled=!!binding&&policy?.enabled===true&&policy.binding===binding;
  const providers=()=>[{name:'d1',get:async(...args)=>medicalD1(env,fetch).get(...args)},{name:'drive',get:async(...args)=>(await medicalDrive(connection,env,fetch)).get(...args)}];
  const writeProviders=async()=>[medicalD1(env,fetch),await medicalDrive(connection,env,fetch)];
  const pwd=async()=>{if(!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password required')};
  const unchanged=async()=>medicalArchiveBinding(await db.driveConnection?.(),env)===binding;
  if(action==='medical-archive-policy'&&method==='GET')return reply({enabled,cutoff:archiveAgeCutoff(),configured:!!binding});
  if(action==='medical-archive-policy'&&method==='POST'){
   await pwd();
   if(!['AUTHORIZE_MEDICAL_ARCHIVE','PAUSE_MEDICAL_ARCHIVE'].includes(b.confirm)||Object.keys(b).sort().join(',')!=='confirm,password')fail(400,'Explicit medical archive authorization required');
   const activate=b.confirm==='AUTHORIZE_MEDICAL_ARCHIVE';
   if(activate&&!enabled){
    if(!binding)fail(503,'Verified clinic-only Drive and D1 required');
    const ps=await writeProviders();await ps[0].provision();
    const dummy=makeMedicalEnvelope({synthetic:true,id:id(),notice:'Synthetic archive recovery test; no patient data'},'synthetic',root);
    const restored=await writeMedicalCopies(ps,dummy,root);if(restored.synthetic!==true||!await unchanged())fail(409,'Archive recovery or destination changed');
   }
   if(activate&&enabled)return reply({enabled:true,cutoff:archiveAgeCutoff()});
   if(!await db.medicalArchivePolicyWrite({sessionId:session.id,connection,event:{id:id(),action:'medical_archive_policy_v1',role:'doctor',target:'medical_archive',enabled:activate,binding,createdAt:now()}}))fail(409,'Doctor session or archive destination changed');
   return reply({enabled:activate,cutoff:archiveAgeCutoff()});
  }
  if(action==='medical-archive-list'&&method==='GET'){
   const patientId=text(new URL(req.url).searchParams.get('patientId'),80,true);if(!await db.get('patients',patientId))fail(404,'Patient not found');
   const {items:rows,nextOffset}=await page(db,req,'audit',{action:MEDICAL_ARCHIVE_ACTION,patientId});
   return reply({items:rows.map(x=>({archiveId:x.archiveId,recordId:x.recordId,state:x.state,createdAt:x.createdAt,movedAt:x.movedAt??null})),nextOffset});
  }
  if(action==='medical-archive-prepare'&&method==='POST'){
   if(!enabled)fail(503,'Doctor must authorize medical archive destinations first');
   if(b.confirm!=='PREPARE_REVIEWED_OLD_VISIT'||Object.keys(b).sort().join(',')!=='confirm,patientId,recordId')fail(400,'Review and select one old archived visit');
   const patientId=text(b.patientId,80,true),recordId=text(b.recordId,80,true);
   const patient=await db.get('patients',patientId),row=await db.get('records',recordId);
   if(!patient||!row||row.patientId!==patientId)fail(404,'Visit not found');
   if(!eligibleMedicalVisit(row,unseal(row.details),patient))fail(409,'Only inactive visits older than two years by creation and visit date, without recent follow-up, surgery or holds, are eligible');
   if(!await db.medicalArchivePatientClear(patientId))fail(409,'Patient has an active, surgery or payment-linked appointment; review outside automated archive workflow');
   const envelope=makeMedicalEnvelope(row,'visit',root),indexId=medicalArchiveIndexId(envelope.archiveId);
   const old=await db.get('audit',indexId);
   if(old&&old.state==='moved')fail(409,'This visit is already moved');
   const restored=await writeMedicalCopies(await writeProviders(),envelope,root);
   if(restored.id!==recordId||restored.patientId!==patientId||!eligibleMedicalVisit(restored,unseal(restored.details),patient)||!await unchanged())fail(409,'Archive recovery or destination changed; source retained');
   await db.queueTransaction(async tx=>{
    const existing=await tx.get('audit',indexId);
    if(existing){
     if(existing.digest!==envelope.digest||existing.binding!==binding||existing.state==='moved')fail(409,'Archive state changed');
     await tx.update('audit',indexId,{state:'prepared',preparedAt:now()});
    }else await tx.insert('audit',{id:indexId,action:MEDICAL_ARCHIVE_ACTION,role:'doctor',archiveId:envelope.archiveId,patientId,recordId,digest:envelope.digest,binding,state:'prepared',createdAt:now()});
    await audit(tx,session.role,'medical_archive_prepared',indexId);
   });
   return reply({archiveId:envelope.archiveId,state:'prepared',verifiedCopies:2});
  }
  if(['medical-archive-move','medical-archive-view','medical-archive-restore'].includes(action)&&method==='POST'){
   const archiveId=text(b.archiveId,64,true);if(!/^[a-f0-9]{64}$/.test(archiveId))fail(400,'Invalid archive reference');
   const index=await db.get('audit',medicalArchiveIndexId(archiveId));
   if(!index||index.action!==MEDICAL_ARCHIVE_ACTION||index.archiveId!==archiveId)fail(404,'Archive not found');
   if(action==='medical-archive-move'){
    if(!enabled||index.binding!==binding||index.state!=='prepared')fail(409,'Archive is not prepared on the currently authorized storage');
    await pwd();
    if(b.confirm!=='MOVE_VERIFIED_OLD_VISIT'||Object.keys(b).sort().join(',')!=='archiveId,confirm,password')fail(400,'Confirm verified archive removal');
    const row=await verifyMedicalCopies(await writeProviders(),{archiveId,digest:index.digest,purpose:'visit'},root);
    const patient=await db.get('patients',index.patientId);
    if(row.id!==index.recordId||row.patientId!==index.patientId||!eligibleMedicalVisit(row,unseal(row.details),patient))fail(409,'Visit eligibility changed; source retained');
    const moved=await db.medicalArchiveMove({sessionId:session.id,row,patient,index,connection,policyId:policy.id,event:{id:id(),role:'doctor',action:'medical_archive_source_removed',target:index.id,createdAt:now()}});
    if(!moved)fail(409,'Source, patient, appointment/payment/surgery status, or authorization changed; source retained');
    return reply({state:'moved',retainedCopies:2});
   }
   if(index.state!=='moved')fail(409,'Visit has not been moved to archive');
   if(action==='medical-archive-view'){
    if(b.confirm!=='VIEW_ARCHIVED_VISIT'||Object.keys(b).sort().join(',')!=='archiveId,confirm')fail(400,'Confirm archived visit access');
   }else{await pwd();if(b.confirm!=='RESTORE_ARCHIVED_VISIT'||Object.keys(b).sort().join(',')!=='archiveId,confirm,password')fail(400,'Confirm restoration to Neon');}
   const row=await readOneMedicalCopy(providers(),index,root);
   if(row.id!==index.recordId||row.patientId!==index.patientId)fail(409,'Archive identity mismatch');
   const details=unseal(row.details); // verify clinical-record encryption as well as envelope.
   if(action==='medical-archive-view'){
    await audit(db,session.role,'medical_archive_viewed',index.id);
    return reply({visit:{visitDate:details.visitDate,diagnosis:details.diagnosis,treatment:details.treatment,medicines:details.medicines,notes:details.notes,followUp:details.followUp}});
   }
   const restored=await db.medicalArchiveRestore({sessionId:session.id,row,index,event:{id:id(),role:'doctor',action:'medical_archive_restored',target:index.id,createdAt:now()}});
   if(!restored)fail(409,'Restore conflict; archive copies retained');
   return reply({state:'restored'});
  }
  fail(404,'Unknown medical archive action');
 }
 // Doctor-only reclaim of old technical / authenticated synthetic items; no
 // clinical deletion. A fresh preview and durable authorization audit are required.
 if(action==='secondary-storage-maintenance'&&(method==='GET'||method==='POST')){
  const session=await staff(req,db,['doctor']);
  const source=method==='GET'?new URL(req.url).searchParams.get('source'):b.source;
  if(!['d1','drive'].includes(source))fail(400,'Select D1 or clinic Drive');
  if(method==='POST'&&(b.confirm!=='RECLAIM_SECONDARY_TECHNICAL_ONLY'||!maintenanceCutoffValid(b.cutoff)||!/^[a-f0-9]{64}$/.test(b.token||'')||Object.keys(b).sort().join(',')!=='confirm,cutoff,source,token'))fail(400,'A fresh cleanup preview and explicit confirmation are required');
  if(process.env.VERCEL_ENV!=='production')fail(503,'Secondary maintenance is production-only');
  if(!await storageRateGuard(()=>rate(db,req,'secondary-storage-maintenance',5,300,session.role),'secondary-maintenance:'+session.role+':'+method))fail(429,'Try again later');
  const env=process.env,key=providerQueueKey(env),connection=source==='drive'?await db.driveConnection?.():null;
  if(source==='drive'&&!connection)fail(503,'Connect the verified clinic account first');
  const binding=createHmac('sha256',Buffer.from(key,'hex')).update(JSON.stringify(['secondary-maintenance',source,source==='drive'?[connection.folder_id,connection.encrypted_refresh_token]:[env.CLOUDFLARE_ACCOUNT_ID,env.CLOUDFLARE_DATABASE_ID]])).digest('hex');
  const provider=source==='d1'?d1OverflowProvider(env,fetch,'synthetic'):await driveOverflowProvider(connection,env,fetch,'synthetic');
  let auditId=null;
  try{
   const result=await previewSecondaryCleanup({provider,key,source,binding,cutoff:method==='GET'?maintenanceCutoff():b.cutoff,token:method==='GET'?null:b.token,beforeDelete:async summary=>{
    if(source==='drive'){const latest=await db.driveConnection?.();if(latest?.folder_id!==connection.folder_id||latest?.encrypted_refresh_token!==connection.encrypted_refresh_token)fail(409,'Clinic Drive changed; preview again')}
    auditId=id();await db.insert('audit',{id:auditId,role:session.role,action:'secondary_technical_cleanup_authorized',target:source,count:summary.eligibleCount,createdAt:now()});
   }});
   if(method==='POST'&&auditId){
    await db.insert('audit',{id:id(),role:session.role,action:'secondary_technical_cleanup_completed',target:source,authorization:auditId,count:result.removed,createdAt:now()});
   }
   return reply(result);
  }catch(error){if(error?.status===409)fail(409,'Cleanup selection or clinic account changed; preview again');
   if(auditId)console.warn('Secondary technical cleanup needs recheck',{source});fail(503,'Cleanup could not be verified. Preview again; no clinical records are eligible.');
  }
 }
 // Capacity maintenance never deletes appointments, patients, medical history,
 // payment data, or audit records; it is separate from clinical archival.
 if(action==='database-maintenance'&&(method==='GET'||method==='POST')){
  const session=await staff(req,db,['doctor']);
  if(!db.maintenancePreview||!db.maintenanceReclaim)fail(503,'Database maintenance requires PostgreSQL');
  if(!await storageRateGuard(()=>rate(db,req,'database-maintenance',10,60),'maintenance:'+session.role+':'+method))fail(429,'Too many cleanup requests; try again later');
  if(method==='GET')return reply(await db.maintenancePreview());
  if(b.confirm!=='RECLAIM_EXPIRED_TECHNICAL_ONLY')fail(400,'Confirm expired technical entries only');
  if(!maintenanceCutoffValid(b.cutoff))fail(409,'Cleanup preview expired. Preview again before confirming.');
  return reply(await db.maintenanceReclaim(b.cutoff));
 }
 if(action==='database-storage'&&method==='GET'){
  const session=await staff(req,db,['admin','doctor']);if(!db.storageMetrics)fail(503,'Storage monitoring requires PostgreSQL');
  if(!await storageRateGuard(()=>rate(db,req,'database-storage',20,60),'storage:'+session.role))fail(429,'Too many storage checks; try again later');
  const metrics=await db.storageMetrics(),raw=process.env.CLINIC_DATABASE_CAPACITY_BYTES||'';
  let d1Storage={status:'unavailable',usedBytes:null,capacityBytes:null,availableBytes:null};
  try {
   const account=process.env.CLOUDFLARE_ACCOUNT_ID,database=process.env.CLOUDFLARE_DATABASE_ID,token=process.env.CLOUDFLARE_API_TOKEN;
   if(account&&database&&token){
    const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/d1/database/'+encodeURIComponent(database),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(response.ok){
     const payload=await response.json(),used=payload.result?.file_size;
     const rawCapacity=process.env.CLINIC_D1_CAPACITY_BYTES||'';
     const capacity=/^[1-9][0-9]{0,14}$/.test(rawCapacity)&&Number.isSafeInteger(Number(rawCapacity))?Number(rawCapacity):null;
     if(payload.success&&Number.isSafeInteger(used)&&used>=0)d1Storage={status:'connected',usedBytes:used,capacityBytes:capacity,availableBytes:capacity===null?null:Math.max(0,capacity-used)};
    }
   }
  }catch{/* D1 monitoring must not interrupt the existing clinic database dashboard. */}

  const d1Capacity=storageCapacity(d1Storage.usedBytes,d1Storage.capacityBytes);d1Storage.percent=d1Capacity.percent;d1Storage.capacityState=d1Capacity.state;
  d1Storage.counts=null;d1Storage.lastSync=null;d1Storage.syncEnabled=process.env.CLINIC_D1_SYNC_ENABLED==='1';
  if(d1Storage.status==='connected')try{
   const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID)+'/d1/database/'+encodeURIComponent(process.env.CLOUDFLARE_DATABASE_ID)+'/query',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({sql:"SELECT kind,COUNT(*) AS count,MAX(synced_at) AS last_sync FROM clinic_patient_replica GROUP BY kind"}),cache:'no-store',signal:AbortSignal.timeout(8000)});
   const payload=await response.json();
   if(response.ok&&payload.success&&payload.result?.[0]?.success){d1Storage.counts={patients:0,records:0};for(const row of payload.result[0].results){if(['patients','records'].includes(row.kind))d1Storage.counts[row.kind]=Number(row.count);if(row.last_sync&&(!d1Storage.lastSync||row.last_sync>d1Storage.lastSync))d1Storage.lastSync=row.last_sync;}}
  }catch{}
  let driveConnection='not_connected',driveVerifiedAt=null;
  if(db.driveConnection){try{const d=await db.driveConnection();if(d){driveConnection='authorization_saved';driveVerifiedAt=new Date(d.verified_at).toISOString()}}catch{driveConnection='unavailable'}}
  const capacity=/^[1-9][0-9]{0,14}$/.test(raw)&&Number.isSafeInteger(Number(raw))?Number(raw):null;
  const primaryCapacity=storageCapacity(metrics.usedBytes,capacity);const percent=primaryCapacity.percent;
  return reply({d1Storage,driveConnection,driveVerifiedAt,usedBytes:metrics.usedBytes,itemBytes:metrics.itemBytes,capacityBytes:capacity,availableBytes:capacity?Math.max(0,capacity-metrics.usedBytes):null,percent,status:primaryCapacity.state==='unknown'?'unconfigured':primaryCapacity.state,counts:Object.fromEntries(['patients','records','appointments','reviews','audit','sessions','rate'].map(k=>[k,metrics.counts[k]||0])),retentionYears:10,checkedAt:now()});
 }
 // Sandbox setup only: saved credentials never authorize live collection.
 // Doctor-only, explicit sandbox transaction. Never activates live payments.
 if(action==='gateway-jazzcash-sandbox-checkout'&&method==='POST'){
  const s=await staff(req,db,['doctor']);
  if(process.env.VERCEL_ENV!=='preview'||!db.gatewayPreviewLoad)fail(503,'Sandbox checkout unavailable');
  await rate(db,req,'gateway-jazzcash-sandbox-checkout',3,900);
  if(!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password required');
  if(b.confirmSandbox!==true)fail(400,'Confirm provider-issued sandbox payer details only');
  const phone=text(b.phone,11,true),cnic=text(b.cnic,6,true);
  if(!/^03[0-9]{9}$/.test(phone)||!/^\d{6}$/.test(cnic))fail(400,'Invalid sandbox payer details');
  const encrypted=await db.gatewayPreviewLoad('jazzcash');
  if(!encrypted)fail(400,'Save JazzCash sandbox credentials first');
  const cfg=unseal(encrypted);
  if(cfg.environment!=='sandbox'||!cfg.extra)fail(400,'Save sandbox merchant password and integrity salt first');
  let result;try{result=await testJazzCashSandboxPurchase({merchantId:cfg.merchantId,password:cfg.secret,integritySalt:cfg.extra,phone,cnic})}catch{fail(400,'Invalid sandbox configuration')}
  await audit(db,s.role,'jazzcash_sandbox_purchase_attempt',result.transactionId);
  return reply(result);
 }
 // Read-only sandbox status query; never marks an appointment paid or activates a gateway.
 if(action==='gateway-jazzcash-sandbox-inquiry'&&method==='POST'){
  const s=await staff(req,db,['doctor']);
  if(process.env.VERCEL_ENV!=='preview'||!db.gatewayPreviewLoad)fail(503,'Sandbox inquiry unavailable');
  await rate(db,req,'gateway-jazzcash-sandbox-inquiry',5,900);
  if(!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password required');
  if(b.confirmSandbox!==true)fail(400,'Confirm this is a sandbox transaction only');
  const transactionId=text(b.transactionId,19,true);
  if(!/^T[a-f0-9]{18}$/.test(transactionId))fail(400,'Enter a clinic sandbox transaction reference');
  const encrypted=await db.gatewayPreviewLoad('jazzcash');
  if(!encrypted)fail(400,'Save JazzCash sandbox credentials first');
  const cfg=unseal(encrypted);
  if(cfg.environment!=='sandbox'||!cfg.extra)fail(400,'Save sandbox merchant password and integrity salt first');
  let result;try{result=await inquireJazzCashSandbox({merchantId:cfg.merchantId,password:cfg.secret,integritySalt:cfg.extra,transactionId})}catch{fail(502,'Sandbox inquiry unavailable or unexpected provider response')}
  await audit(db,s.role,'jazzcash_sandbox_inquiry',transactionId);
  return reply({...result,transactionId});
 }

 // Doctor-only dashboard capabilities. Never reports sandbox as live readiness.
 if(action==='gateway-setup-status'&&method==='GET'){
  await staff(req,db,['doctor']);
  const preview=process.env.VERCEL_ENV==='preview';
  const production=process.env.VERCEL_ENV==='production';
  return reply({environment:preview?'preview':production?'production':'local',
   sandboxAvailable:preview&&Boolean(db.gatewayPreviewList&&db.gatewayPreviewLoad),
   liveSetupAvailable:liveGatewaySetupEnabled()&&Boolean(db.liveGatewayCredentials),
   verificationSupported:{jazzcash:liveVerificationSupported('jazzcash'),easypaisa:liveVerificationSupported('easypaisa')}
  });
 }
 // Doctor-only production credential entry; setup does not confer provider approval.
 if(action==='payment-emergency-stop'&&method==='GET'){
  await staff(req,db,['doctor','admin']);
  return reply({paused:!await paymentCollectionAllowed(db)});
 }
 if(action==='payment-emergency-stop'&&method==='POST'){
  const s=await staff(req,db,['doctor']);
  await rate(db,req,'payment-emergency-stop',5,900,'doctor');
  if(b.confirm!==true||!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password and confirmation required');
  await db.queueTransaction(async tx=>{
   if(!await tx.get('audit',paymentStopId))await tx.insert('audit',{id:paymentStopId,role:s.role,action:'payment_emergency_stop',target:'payment_collection',createdAt:now()});
  });
  return reply({paused:true});
 }
 if(action==='gateway-live-config'&&['GET','POST'].includes(method)){
  const session=await staff(req,db,['doctor']);
  const enabled=liveGatewaySetupEnabled()&&Boolean(db.liveGatewayCredentials);
  if(!enabled){if(method==='GET')return reply({enabled:false,providers:[]});fail(503,'Live merchant setup is not enabled')}
  await rate(db,req,'gateway-live-config',10,900);
  if(method==='GET')return reply({enabled:true,providers:await db.liveGatewayCredentials.list(),verificationSupported:{jazzcash:liveVerificationSupported('jazzcash'),easypaisa:liveVerificationSupported('easypaisa')}});
  if(!['jazzcash','easypaisa'].includes(b.provider))fail(400,'Unsupported provider');
  if(!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password required');
  if(b.action==='disable'){
   await db.liveGatewayCredentials.disable(b.provider);
   await audit(db,session.role,'gateway_live_disabled',b.provider);
   return reply({ok:true,state:'disabled'});
  }
  if(!await paymentCollectionAllowed(db))fail(503,'Payment setup is paused pending security review');
  if(b.action==='verify'){
   const result=await verifyStoredLiveGateway(b.provider,db.liveGatewayCredentials);
   await audit(db,session.role,'gateway_live_verification_attempt',b.provider);
   return reply({ok:true,verificationState:result.state});
  }
  if(b.action!=='save'||b.confirmLive!==true)fail(400,'Confirm provider-issued live credentials');
  const merchantId=text(b.merchantId,100,true),secret=text(b.secret,512,true);
  const username=b.provider==='easypaisa'?text(b.username,200,true):'';
  const accountNum=b.provider==='easypaisa'?text(b.accountNum,30,true):'';
  const extra=b.provider==='jazzcash'?text(b.extra,512,true):username;
  if(!/^[A-Za-z0-9_-]{1,100}$/.test(merchantId)||(b.provider==='easypaisa'&&(!/^\d{1,15}$/.test(merchantId)||username.includes(':')||!/^\d{1,30}$/.test(accountNum))))fail(400,'Invalid provider fields');
  const result=await db.liveGatewayCredentials.replace({provider:b.provider,merchantId,secret,extra,username,accountNum,environment:'live'});
  await audit(db,session.role,'gateway_live_credentials_saved',b.provider);
  const verification=await verifyStoredLiveGateway(b.provider,db.liveGatewayCredentials,{expectedRevision:result.credentialVersion});
  return reply({ok:true,...result,verificationState:verification.state});
 }
 if(action==='gateway-preview-config'&&['GET','POST'].includes(method)){
  const session=await staff(req,db,['doctor']);
  if(process.env.VERCEL_ENV!=='preview'||!db.gatewayPreviewList||!db.gatewayPreviewSave)fail(503,'Preview gateway storage unavailable');
  await rate(db,req,'gateway-preview-config',10,900);
  if(method==='GET')return reply({providers:await db.gatewayPreviewList()});
  if(!['jazzcash','easypaisa'].includes(b.provider))fail(400,'Unsupported provider');
  if(!db.staffPassword||!passwordOK(b.password,await db.staffPassword('doctor')))fail(403,'Current doctor password required');
  if(b.environment!=='sandbox'||b.confirmSandbox!==true)fail(400,'Only sandbox credentials may be stored');
  const merchantId=text(b.merchantId,160,true),secret=text(b.secret,512,true),extra=text(b.extra,512);
  await db.gatewayPreviewSave(b.provider,seal({merchantId,secret,extra,environment:'sandbox'}));
  await audit(db,session.role,'gateway_sandbox_configuration_saved',b.provider);
  return reply({ok:true,status:'saved_unverified'});
 }
 if(action==='gateway-sandbox-test'&&method==='POST'){
  const s=await staff(req,db,['doctor']);
  if(process.env.VERCEL_ENV!=='preview'&&process.env.NODE_ENV==='production')fail(503,'Sandbox connection test is available on the preview deployment only');
  await rate(db,req,'gateway-sandbox-test',5,900);
  let checkout;try{checkout=await createSandboxCheckout({publicKey:b.publicKey,secretKey:b.secretKey})}catch{fail(400,'Sandbox connection failed. Check your sandbox keys and try again.')}
  await audit(db,s.role,'safepay_sandbox_session_created','payment-gateway');
  return reply(checkout);
 }
 if(action==='payment-config'&&method==='GET'){const methods=[];if(!await clinicLiveIntakeReady(db)||!await paymentCollectionAllowed(db))return reply({available:false,methods,amount:routineFee,test:false});for(const method of paymentMethods){const config=paymentConfig(method);if(config&&/^[0-9a-f]{64}$/i.test(encryptionKeyValue())&&(config.test||await db.staffPassword?.('doctor')))methods.push(method)}return reply({available:methods.length>0,methods,amount:routineFee,test:process.env.VERCEL_ENV==='preview'})}
 if(action==='book'&&method==='POST'){if(!await clinicLiveIntakeReady(db))fail(503,'Online booking is not open yet. Please contact the clinic.');if(!offlineToken)await rate(db,req,'book',10,900);if(b.consent!==true)fail(400,'Consent required');if(b.urgency==='emergency')fail(400,'The clinic is not an emergency facility. Call Rescue 1122 or seek emergency hospital care.');const originalDate=date(b.preferredDate);const expired=Boolean(originalDate&&originalDate<today());if(expired&&!offlineToken)fail(400,'Preferred date cannot be in the past');const requestedTime=text(b.preferredTime,40);const invalidPreference=Boolean(originalDate||requestedTime)&&(!originalDate||!requestedTime||!isFutureClinicAppointmentTime(originalDate,requestedTime));if(invalidPreference&&!offlineToken)fail(400,'Choose a future checkup time during clinic hours. '+CLINIC_HOURS_TEXT);const needsConfirmation=expired||invalidPreference;const preferredDate=needsConfirmation?'':originalDate;if(b.paymentMethod!==undefined&&!paymentMethods.includes(b.paymentMethod))fail(400,'Invalid payment method');const online=paymentMethods.includes(b.paymentMethod);const config=online?paymentConfig(b.paymentMethod):null;if(online&&(!await paymentCollectionAllowed(db)||!config||(!config.test&&!await db.staffPassword?.('doctor'))))fail(503,'Online payment is unavailable. Contact the clinic.');if(online&&(b.urgency!=='routine'||!['clinic appointment','routine checkup'].includes(String(b.service||'').trim().toLowerCase())))fail(400,'Online payment is available only for routine clinic checkups');const surgery=b.surgeryId?findSurgery(b.surgeryId):findSurgery(b.service);if(b.surgeryId&&!surgery)fail(400,'Invalid surgery');if(surgery&&online)fail(400,'Surgical consultation requests do not accept routine checkup payments');const record={id:offlineToken?offlineToken.slice(0,8)+'-'+offlineToken.slice(8,12)+'-4'+offlineToken.slice(13,16)+'-8'+offlineToken.slice(17,20)+'-'+offlineToken.slice(20,32):id(),...(offlineToken?{bookingSource:'offline',offlineFingerprint,...(needsConfirmation?{offlineOriginalDate:originalDate,offlineScheduleNeedsConfirmation:true}:{})}:{}),...(surgery?{appointmentType:'surgery',surgeryId:surgery.id,estimatedMinPrice:surgery.minPrice,estimatedMaxPrice:surgery.maxPrice}:{}),firstName:text(b.firstName,80,true),lastName:text(b.lastName,80,true),phone:phone(b.phone),email:email(b.email),preferredDate,preferredTime:needsConfirmation?'':requestedTime,service:surgery?surgery.name:(text(b.service,160)||'Clinic appointment'),status:'pending',...(online?{paymentMethod:b.paymentMethod,paymentStatus:'awaiting_transfer',paymentAmount:routineFee,paymentTest:config.test,paymentAccountLast4:config.accountNumber.slice(-4)}:{}),patientId:'',createdAt:now(),clinical:seal({address:text(b.address,250),city:text(b.city,100),symptoms:text(b.symptoms,3000),urgency:text(b.urgency,50)})};let replay=null;try{await db.queueTransaction(async tx=>{if(offlineToken){const existing=await tx.get('appointments',record.id);if(existing){if(existing.offlineFingerprint!==offlineFingerprint)fail(409,'Offline request identifier conflict');replay=existing;return;}}if(online&&!await paymentCollectionAllowed(tx))fail(503,'Online payment is paused; choose pay at clinic');record.queueNumber=await tx.nextQueue();record.dayKey=record.phone+'|'+today();record.activeKey=null;await tx.insert('appointments',record)})}catch(e){if(duplicate(e))fail(409,'An appointment has already been requested using this phone number today. You can book again on the next day, or contact the clinic to change the existing appointment.');throw e}if(replay)return reply({id:replay.id,queueNumber:replay.queueNumber,status:'received',bookingId:issueBookingId(replay.id,true),dateNeedsConfirmation:!!(replay.offlineOriginalDate||replay.offlineScheduleNeedsConfirmation)});try{const [notification,staffEmailNotification]=await Promise.all([notifyStaff(record.queueNumber,surgery?'surgery_booking':'booking'),notifyStaffBookingEmail(db,record)]);await db.update('appointments',record.id,{notification,staffEmailNotification:staffEmailNotification.states,staffEmailReceipts:staffEmailNotification.receipts})}catch{console.error('Clinic notification status unavailable')}return reply({id:record.id,queueNumber:record.queueNumber,status:'pending',bookingId:issueBookingId(record.id,!!offlineToken),...(!offlineToken?{trackingCode:trackingCode(record.id)}:{}),...(offlineToken?{dateNeedsConfirmation:needsConfirmation}:{}),...(online?{payment:{...config,token:paymentToken(record.id)}}:{})},201)}
 if(action==='payment-submit'&&method==='POST'){
  await rate(db,req,'payment-submit',10,900);
  const appointmentId=text(b.id,80,true);
  if(!validPaymentToken(appointmentId,b.token))fail(403,'Invalid payment submission link');
  const reference=paymentReference(b.reference);
  const changedQueue=await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||!paymentMethods.includes(row.paymentMethod))fail(404,'Payment request not found');
   const refHash=createHmac('sha256',key()).update(row.paymentMethod+'-reference:'+reference).digest('hex');
   if(!['pending','approved'].includes(row.status))fail(409,'Appointment closed; contact the clinic before sending money');
   if(row.paymentStatus==='submitted'&&row.paymentRefHash===refHash)return;
   if(row.paymentStatus!=='awaiting_transfer')fail(409,'Payment reference already submitted; contact the clinic');
   if((await tx.list('appointments',{paymentRefHash:refHash},1)).length)fail(409,'This transaction reference has already been submitted; contact the clinic');
   await tx.update('appointments',appointmentId,{paymentStatus:'submitted',paymentRefHash:refHash,paymentRefEncrypted:seal({reference}),paymentSubmittedAt:now(),updatedAt:now()});
   await audit(tx,'patient',row.paymentMethod+'_reference_submitted',appointmentId);
   return row.queueNumber;
  });
  if(changedQueue!==undefined)await notifyPaymentStaff(db,appointmentId,changedQueue,'payment_submitted');
  return reply({ok:true,status:'submitted'});
 }
 if(action==='payment-verify'&&method==='POST'){
  const s=await staff(req,db,['doctor']);
  const appointmentId=text(b.id,80,true);
  if(b.confirmReceived!==true)fail(400,'Confirm the transfer in the clinic payment account first');
  const changedQueue=await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row||!paymentMethods.includes(row.paymentMethod))fail(404,'Payment request not found');
   if(!['pending','approved','completed'].includes(row.status)||row.paymentStatus!=='submitted'||row.paymentAmount!==routineFee)fail(409,'Payment cannot be verified in its current state');
   if(b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Appointment changed, refresh first');
   await tx.update('appointments',appointmentId,{paymentStatus:'verified',paymentVerifiedAt:now(),updatedAt:now()});
   await audit(tx,s.role,row.paymentMethod+'_payment_verified',appointmentId);
   return row.queueNumber;
  });
  if(changedQueue!==undefined)await notifyPaymentStaff(db,appointmentId,changedQueue,'payment_verified');
  return reply({ok:true});
 }
 // In-app notices expose only the signed-in recipient's payment status, never merchant or patient secrets.
 if(action==='payment-notifications'&&method==='GET'){
  const session=await staff(req,db,['doctor','admin']);
  if(session.role!=='doctor')return reply({notices:[]});
  await rate(db,req,'payment-notifications',60,60);
  const rows=await db.list('payment_notification',{role:session.role},100);
  const notices=rows.filter(r=>r.event==='payment_verified'&&Number.isSafeInteger(r.queueNumber)&&r.queueNumber>0).map(r=>({
   id:r.id,queueNumber:r.queueNumber,event:'payment_verified',createdAt:r.createdAt,
   delivery:['pending','sending','accepted','failed','unconfirmed'].includes(r.state)?r.state:'unconfirmed'
  }));
  return reply({notices});
 }
 if(action==='gateway-payment-review'&&method==='GET'){
  await staff(req,db,['doctor']);
  await rate(db,req,'gateway-payment-review',30,60);
  if(!db.liveGatewayLedger)return reply({available:false,items:[]});
  // Independent of current merchant enablement; historical funds remain reviewable.
  return reply({available:true,items:await db.liveGatewayLedger.listReview()});
 }
 if(action==='surgery-quote'&&method==='POST'){
  const s=await staff(req,db,['doctor']);const appointmentId=text(b.id,80,true);
  if(!Number.isSafeInteger(b.amount)||b.amount<0||b.amount>100000000)fail(400,'Enter a valid quotation in whole PKR');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);if(!row||row.appointmentType!=='surgery')fail(404,'Surgery request not found');
   if(!['approved','completed'].includes(row.status))fail(409,'Approve the surgical consultation first');
   if(b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Appointment changed, refresh first');
   if(!await tx.update('appointments',appointmentId,{finalSurgeryCost:b.amount,quoteUpdatedAt:now(),updatedAt:now()},{status:row.status}))fail(409,'Appointment changed, refresh first');
  });await audit(db,s.role,'surgery_quote',appointmentId);return reply({ok:true});
 }
 if(action==='appointments'&&method==='GET'){const s=await staff(req,db,['admin','doctor']);const url=new URL(req.url),filter={};const status=url.searchParams.get('status');if(['pending','approved','rejected','completed','cancelled'].includes(status))filter.status=status;const {items:rows,nextOffset}=await page(db,req,'appointments',filter);await audit(db,s.role,'list_appointments','appointments');return reply({appointments:rows.map(r=>appointment(r,s.role)),nextOffset})}
 // Staff removal from the active worklist. Never erase medical, audit or payment history.
 if(action==='appointment-archive'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);const appointmentId=text(b.id,80,true);
  if(typeof b.restore!=='boolean'||b.confirm!==true)fail(400,'Confirm the archive action');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);if(!row)fail(404,'Appointment not found');
   if(b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Appointment changed, refresh first');
   if(Boolean(row.archivedAt)===!b.restore)fail(409,'Appointment archive status changed, refresh first');
   const changedAt=now();const changes={updatedAt:changedAt,archivedAt:b.restore?null:changedAt};
   if(!b.restore&&['pending','approved'].includes(row.status)){
    changes.status=row.status==='pending'?'rejected':'cancelled';changes.slot='';changes.scheduledDate='';changes.scheduledTime='';changes.activeKey=null;
   }
   if(!await tx.update('appointments',appointmentId,changes,{status:row.status}))fail(409,'Appointment changed, refresh first');
   await audit(tx,s.role,b.restore?'restore_archived_appointment':'archive_appointment',appointmentId);
  });
  return reply({ok:true});
 }
 if(action==='approve'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']),appointmentId=text(b.id,80,true);
  const decision=b.status;
  let patientNotice;
  if(!['approved','rejected','cancelled','postponed'].includes(decision))fail(400,'Invalid status');
  await db.queueTransaction(async tx=>{
   const row=await tx.get('appointments',appointmentId);
   if(!row)fail(404,'Appointment not found');
   if(row.archivedAt||!['pending','approved'].includes(row.status))fail(409,'Appointment closed');
   if(b.expectedStatus!==undefined&&b.expectedStatus!==row.status)fail(409,'Appointment changed, refresh first');
   if(b.expectedUpdatedAt!==undefined&&b.expectedUpdatedAt!==(row.updatedAt||''))fail(409,'Appointment changed, refresh first');
   const changedAt=now(),status=decision==='postponed'?'approved':decision;
   let changes={status,appointmentDecision:decision,updatedAt:changedAt,videoJoinEncrypted:'',videoJoinBinding:'',...(row.patientChangeRequest?.state==='pending'?{patientChangeRequest:{...row.patientChangeRequest,state:'reviewed'}}:{})};
   if(status==='approved'){
    if(decision==='approved'&&row.status==='pending'){
     const [first]=await tx.list('appointments',{status:'pending'},1);
     if(first?.id!==row.id)fail(409,'Approve the earliest pending queue number first.');
    }
    const day=date(b.date,true),time=text(b.time,5,true);
    if(day<today()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||new Date(`${day}T${time}:00+05:00`).getTime()<=Date.now())fail(400,'Select a future date and time (Pakistan time)');
    if(!isClinicAppointmentTime(day,time))fail(400,'Select a checkup time during clinic hours. '+CLINIC_HOURS_TEXT);
    const slot=day+'T'+time;
    if(decision==='postponed'&&((row.slot&&slot<=row.slot)||(!row.slot&&row.preferredDate&&day<row.preferredDate)))fail(400,'Select a later appointment date or time');
    changes={...changes,scheduledDate:day,scheduledTime:time,slot};
    for(let offset=0;;offset+=250){
     const approved=await tx.list('appointments',{status:'approved'},250,offset);
     if(approved.some(a=>a.id!==row.id&&a.slot===slot))fail(409,'That time slot is already booked');
     if(decision==='approved'&&approved.some(a=>a.id!==row.id&&a.appointmentDecision!=='postponed'&&((a.queueNumber<row.queueNumber&&a.slot>=slot)||(a.queueNumber>row.queueNumber&&a.slot<=slot))))fail(409,'Select a time that preserves the first-come, first-served queue order.');
     if(approved.length<250)break;
    }
   }else{changes.slot='';changes.scheduledDate='';changes.scheduledTime='';changes.activeKey=null}
   // Booking data is self-reported. Never merge distinct people by shared phone or email.
   // Retain an existing linked patient, otherwise create one intake profile for this booking.
   if(!row.patientId){
    const clinical=unseal(row.clinical);
    const patientId=id();
    await tx.insert('patients',{id:patientId,createdAt:changedAt,details:seal({name:[row.firstName,row.lastName].filter(Boolean).join(' '),phone:row.phone,email:row.email||'',address:clinical.address||'',city:clinical.city||'',dob:'',notes:'',intakeSource:'online_booking',identityVerified:false})});
    changes.patientId=patientId;
    await audit(tx,s.role,'create_patient_from_booking',patientId);
   }
   const event={id:id(),notification:row.email?'pending':'no_email',decision,role:s.role,at:changedAt,previousStatus:row.status,previousDecision:row.appointmentDecision||row.status,previousDate:row.scheduledDate||row.preferredDate||'',previousTime:row.scheduledTime||row.preferredTime||'',date:changes.scheduledDate||'',time:changes.scheduledTime||''};
   changes.decisionHistory=[...(Array.isArray(row.decisionHistory)?row.decisionHistory:[]),event];
   try{if(!await tx.update('appointments',appointmentId,changes,{status:row.status}))fail(409,'Appointment changed, refresh first')}catch(e){if(duplicate(e))fail(409,'That time slot is already booked');throw e}
   await audit(tx,s.role,decision,appointmentId);
   patientNotice={to:row.email||'',event};
  });
  const notification=patientNotice?await notifyPatientDecision(db,appointmentId,patientNotice.to,patientNotice.event):'unconfirmed';
  return reply({ok:true,notification});
 }
 // Both staff roles may manage record visibility; only doctors may read clinical details.
 if(action==='patient-record-directory'&&method==='GET'){
  const s=await staff(req,db,['admin','doctor']);
  const {items:rows,nextOffset}=await page(db,req,'patients');
  await audit(db,s.role,'list_patient_record_directory','patients');
  return reply({patients:rows.map(r=>{const d=unseal(r.details);return {id:r.id,name:d.name,phone:d.phone,archivedAt:r.archivedAt||null}}),nextOffset});
 }
 if(action==='visit-record-directory'&&method==='GET'){
  const s=await staff(req,db,['admin','doctor']);const patientId=text(new URL(req.url).searchParams.get('patientId'),80,true);
  if(!await db.get('patients',patientId))fail(404,'Patient not found');
  const {items:rows,nextOffset}=await page(db,req,'records',{patientId});
  await audit(db,s.role,'list_visit_record_directory',patientId);
  return reply({records:rows.map(r=>({id:r.id,createdAt:r.createdAt,archivedAt:r.archivedAt||null})),nextOffset});
 }
 if(action==='patient-record-archive'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);const patientId=text(b.patientId,80,true);
  if(typeof b.restore!=='boolean'||b.confirm!==true||!['patient','visit'].includes(b.kind))fail(400,'Confirm the record action');
  await db.queueTransaction(async tx=>{
   const patient=await tx.get('patients',patientId);if(!patient)fail(404,'Patient not found');
   const kind=b.kind==='patient'?'patients':'records',recordId=b.kind==='patient'?patientId:text(b.id,80,true);
   const row=kind==='patients'?patient:await tx.get(kind,recordId);
   if(!row||(kind==='records'&&row.patientId!==patientId))fail(404,'Record not found');
   if((row.archivedAt||null)!==(b.expectedArchivedAt||null)||Boolean(row.archivedAt)===!b.restore)fail(409,'Record changed, refresh first');
   const changedAt=now();
   if(!await tx.update(kind,recordId,{archivedAt:b.restore?null:changedAt,archiveChangedAt:changedAt}))fail(409,'Record changed, refresh first');
   await audit(tx,s.role,(b.restore?'restore_':'archive_')+(kind==='patients'?'patient_history':'clinical_visit'),recordId);
  });
  return reply({ok:true});
 }
 if(action==='patients'&&method==='GET'){const s=await staff(req,db,['doctor']);const {items:rows,nextOffset}=await page(db,req,'patients');await audit(db,s.role,'list_patients','patients');return reply({patients:rows.map(({details,...r})=>({...r,...unseal(details)})),nextOffset})}
 if(action==='patient'&&method==='POST'){const s=await staff(req,db,['admin','doctor']);if(!await clinicLiveIntakeReady(db))fail(503,'New clinical records are not enabled yet');const p={id:id(),createdAt:now(),details:seal({name:text(b.name,160,true),phone:phone(b.phone),dob:date(b.dob),notes:s.role==='doctor'?text(b.notes,3000):''})};await db.insert('patients',p);await audit(db,s.role,'create_patient',p.id);return reply({id:p.id},201)}
 if(action==='patient-edit'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);const patientId=text(b.patientId,80,true);
  await db.queueTransaction(async tx=>{
   const p=await tx.get('patients',patientId);if(!p||p.archivedAt)fail(404,'Active patient not found');
   const details=unseal(p.details);
   if(details.name!==b.expectedName||details.phone!==b.expectedPhone)fail(409,'Patient changed, refresh first');
   if(!await tx.update('patients',patientId,{details:seal({...details,name:text(b.name,160,true),phone:phone(b.phone)})}))fail(409,'Patient changed, refresh first');
   await audit(tx,s.role,'edit_patient_identity',patientId);
  });return reply({ok:true});
 }
 if(action==='link'&&method==='POST'){const s=await staff(req,db,['doctor']);const a=text(b.appointmentId,80,true),p=text(b.patientId,80,true);if(!await db.get('patients',p)||!await db.get('appointments',a))fail(404,'Patient or appointment not found');const row=await db.get('appointments',a);if(row.patientId&&row.patientId!==p)fail(409,'Already linked to a different patient');if(!await db.update('appointments',a,{patientId:p},{patientId:row.patientId||''}))fail(404,'Appointment not found');await audit(db,s.role,'link_patient',a);return reply({ok:true})}

 // Keep offline medical access disabled until device and browser tests are complete.
 if(['offline-devices','offline-register','offline-renew','offline-revoke','offline-history-sync'].includes(action)){
  const session=await staff(req,db,['doctor']);
  if(process.env.CLINIC_OFFLINE_RECORDS_ENABLED!=='1'||!db.registerOfflineDevice||!db.syncOfflineHistory)fail(503,'Offline records are not enabled');
  const uuid=v=>{if(typeof v!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v))fail(400,'Invalid identifier');return v};
  const event=(action,target)=>({id:id(),role:'doctor',action,target,createdAt:now()});
  if(action==='offline-devices'&&method==='GET'){
   return reply({devices:await db.listOfflineDevices()});
  }
  if(action==='offline-register'&&method==='POST'){if(!await clinicLiveIntakeReady(db))fail(503,'New offline devices are not enabled yet');
   await rate(db,req,'offline-register',5,900);
   const stored=await db.staffPassword('doctor');
   if(!passwordOK(b.password,stored))fail(403,'Password confirmation failed');
   const deviceId=id(),deviceToken=randomBytes(32).toString('hex');
   const result=await db.registerOfflineDevice({sessionId:session.id,passwordHash:stored,deviceId,tokenHash:hash(deviceToken),label:text(b.label,80,true),auditEvent:event('offline_device_registered',deviceId)});
   if(!result)fail(403,'Sign in again');
   if(result.status==='limit')fail(409,'Maximum three active devices');
   return reply({device:result.device,deviceToken},201);
  }
  if(action==='offline-renew'&&method==='POST'){
   if(!db.renewOfflineDevice)fail(503,'Device renewal unavailable');
   await rate(db,req,'offline-renew',5,900);
   const stored=await db.staffPassword('doctor');
   if(!passwordOK(b.password,stored))fail(403,'Password confirmation failed');
   const deviceId=uuid(b.deviceId);
   if(typeof b.deviceToken!=='string'||!/^[a-f0-9]{64}$/.test(b.deviceToken))fail(403,'Device authorization required');
   const result=await db.renewOfflineDevice({sessionId:session.id,passwordHash:stored,deviceId,tokenHash:hash(b.deviceToken),auditEvent:event('offline_device_renewed',deviceId)});
   if(result.status==='limit')fail(409,'Maximum three active devices');
   if(result.status!=='renewed')fail(403,'Device cannot be renewed. Do not delete pending local records.');
   return reply({device:result.device});
  }
  if(action==='offline-revoke'&&method==='POST'){
   await rate(db,req,'offline-revoke',5,900);
   const stored=await db.staffPassword('doctor');
   if(!passwordOK(b.password,stored))fail(403,'Password confirmation failed');
   const deviceId=uuid(b.deviceId);
   if(!await db.revokeOfflineDevice({sessionId:session.id,passwordHash:stored,deviceId,auditEvent:event('offline_device_revoked',deviceId)}))fail(409,'Device unavailable or already revoked');
   return reply({ok:true});
  }
  if(action==='offline-history-sync'&&method==='POST'){if(!await clinicLiveIntakeReady(db))fail(503,'Clinical synchronization is not enabled yet; retain the encrypted local queue');
   await rate(db,req,'offline-history-sync',120,60);
   const deviceId=uuid(b.deviceId),recordId=uuid(b.recordId),patientId=uuid(b.patientId);
   if(typeof b.deviceToken!=='string'||!/^[a-f0-9]{64}$/.test(b.deviceToken))fail(403,'Device authorization required');
   const visitDate=date(b.visitDate,true);if(visitDate>today())fail(400,'Visit date cannot be in the future');
   const details={visitDate,diagnosis:text(b.diagnosis,3000,true),treatment:text(b.treatment,4000),medicines:text(b.medicines,4000),operation:text(b.operation,4000),operationDate:date(b.operationDate),followUp:date(b.followUp),notes:text(b.notes,4000)};
   const offlinePayloadHash=createHmac('sha256',key()).update(JSON.stringify(['offline-history-v1',deviceId,recordId,patientId,details])).digest('hex');
   const record={id:recordId,patientId,createdAt:now(),details:seal(details),offlineDeviceId:deviceId,offlinePayloadHash};
   const result=await db.syncOfflineHistory({sessionId:session.id,deviceId,deviceTokenHash:hash(b.deviceToken),record,auditEvent:event('offline_history_synced',recordId)});
   if(result.status==='unauthorized')fail(403,'Device or session authorization expired');
   if(result.status==='missing_patient')fail(404,'Patient not found; keep the local record');
   if(result.status==='conflict')fail(409,'Record conflict; keep the local record for review');
   if(!['saved','already_saved'].includes(result.status)||result.id!==recordId)fail(503,'Synchronization not confirmed');
   return reply({id:recordId,status:result.status},result.status==='saved'?201:200);
  }
  fail(405,'Method not allowed');
 }
 if(action==='history'&&method==='GET'){const s=await staff(req,db,['doctor']);const patientId=text(new URL(req.url).searchParams.get('patientId'),80,true);if(!await db.get('patients',patientId))fail(404,'Patient not found');const {items:rows,nextOffset}=await page(db,req,'records',{patientId});await audit(db,s.role,'read_history',patientId);return reply({records:rows.map(({details,...r})=>({...r,...unseal(details)})),nextOffset})}
 if(action==='history'&&method==='POST'){const s=await staff(req,db,['doctor']);if(!await clinicLiveIntakeReady(db))fail(503,'New clinical records are not enabled yet');const patientId=text(b.patientId,80,true);if(!await db.get('patients',patientId))fail(404,'Patient not found');const visitDate=date(b.visitDate,true);if(visitDate>today())fail(400,'Visit date cannot be in the future');const r={id:id(),patientId,createdAt:now(),details:seal({visitDate,diagnosis:text(b.diagnosis,3000,true),treatment:text(b.treatment,4000),medicines:text(b.medicines,4000),operation:text(b.operation,4000),operationDate:date(b.operationDate),followUp:date(b.followUp),notes:text(b.notes,4000)})};await db.insert('records',r);await audit(db,s.role,'add_history',r.id);return reply({id:r.id},201)}
 if(action==='complete'&&method==='POST'){const s=await staff(req,db,['doctor']);const a=text(b.id,80,true);await db.queueTransaction(async tx=>{if(!await tx.update('appointments',a,{status:'completed',activeKey:null,updatedAt:now()},{status:'approved'}))fail(409,'Only approved appointments can be completed')});await audit(db,s.role,'complete_appointment',a);return reply({ok:true})}
 if(action==='reviews'&&method==='GET'){const {items:rows,nextOffset}=await page(db,req,'reviews',{status:'approved'});return reply({reviews:rows.map(publicReview),nextOffset})}
 if(action==='reviews'&&method==='POST'){const fullIntake=await clinicLiveIntakeReady(db);if(!fullIntake&&!clinicReviewIntakeReady())fail(503,'Online review submission is not open yet. Please contact the clinic.');await rate(db,req,'review',6,900);if(b.consent!==true)fail(400,'Public review consent required');const name=text(b.name,120,true),comment=text(b.comment,2500,true),service=text(b.service,120,true);if(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\s().-]*){8,}/i.test(name+' '+comment+' '+service))fail(400,'Please remove private contact or identification details from public review');if(!Number.isInteger(b.rating)||b.rating<1||b.rating>5)fail(400,'Choose a rating from 1 to 5');const r={id:id(),name,comment,service,rating:b.rating,status:'approved',createdAt:now(),contact:seal({email:email(b.email),phone:b.phone?phone(b.phone):''},fullIntake?key():Buffer.from(process.env.CLINIC_REVIEW_ENCRYPTION_KEY,'hex')),...(!fullIntake?{contactKeyVersion:'review-v1'}:{})};await db.insert('reviews',r);return reply({review:publicReview(r)},201)}
 if(action==='review-moderation'&&method==='GET'){await staff(req,db,['admin','doctor']);const {items:rows,nextOffset}=await page(db,req,'reviews');return reply({reviews:rows.map(r=>({...publicReview(r),moderationReason:r.moderationReason||'',moderatedAt:r.moderatedAt||''})),nextOffset})}
 if(action==='review-moderation'&&method==='POST'){
  const s=await staff(req,db,['admin','doctor']);await rate(db,req,'review-moderation',20,60);
  const rid=text(b.id,80,true),reason=text(b.reason,40,true);
  if(!['approved','rejected'].includes(b.status)||!['approved','rejected','pending'].includes(b.expectedStatus)||b.status===b.expectedStatus)fail(400,'Invalid review status change');
  const allowed=b.status==='rejected'?['abusive_language','harassment','spam','privacy_violation']:(b.expectedStatus==='pending'?['moderation_approved']:['moderation_corrected']);
  if(!allowed.includes(reason))fail(400,'Choose a valid moderation reason');
  await db.queueTransaction(async tx=>{
   const r=await tx.get('reviews',rid);if(!r)fail(404,'Review not found');
   if(r.status!==b.expectedStatus)fail(409,'Review changed. Refresh and try again.');
   if(!await tx.update('reviews',rid,{status:b.status,moderationReason:reason,moderatedAt:now(),moderatedBy:s.role},{status:b.expectedStatus}))fail(409,'Review changed. Refresh and try again.');
   await audit(tx,s.role,'review_'+b.status+'_'+reason,rid);
  });
  return reply({ok:true})
 }
 if(action==='chat'&&method==='POST'){await rate(db,req,'chat',20,300);return reply(await answerClinicWithAI(text(b.message,1000,true),b.consent===true))}
 fail(404,'Unknown endpoint');
 }catch(e){if(e instanceof HttpError)return reply({error:e.message},e.status,e.status===429?{'Retry-After':'60'}:{});console.error('Clinic API failure',e?.code||e?.name||'unknown');return reply({error:'Clinic service unavailable. Please contact the clinic or try again.'},503)}}
