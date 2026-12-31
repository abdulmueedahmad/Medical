// Medical portal email proof. An independently issued private Booking ID or
// in-person portal ID is required as well as mailbox possession. No PHI in mail.
import {createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
export const EMAIL_RELEASE_MODE='email_otp_v1';
export const EMAIL_RELEASE_MS=90*86400000;
export const OTP_MS=10*60*1000;
export const OTP_ATTEMPTS=5;
export const normalizePortalEmail=value=>{
 const v=typeof value==='string'?value.trim().toLowerCase():'';
 return v.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)?v:'';
};
const mac=(key,...parts)=>createHmac('sha256',key).update(JSON.stringify(parts)).digest('hex');
export const contactBinding=(key,patient,email)=>mac(key,'clinic-portal-email-v1',patient,email);
export const contactId=(key,patient)=>mac(key,'clinic-portal-contact-id-v1',patient);
export const otpId=(key,patient)=>mac(key,'clinic-portal-otp-id-v1',patient);
export const otpHash=(key,patient,version,credential,challenge,code)=>mac(key,'clinic-portal-otp-v1',patient,version,credential,challenge,code);
export const makeCode=()=>String(randomInt(0,1000000)).padStart(6,'0');
export const nonce=()=>randomBytes(24).toString('hex');
export const safeEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const tokenTag=(key,patient,version)=>Buffer.from(mac(key,'clinic-patient-portal-id-v1',patient,version),'hex').subarray(0,16);
export function issuePatientPortalId(key,patient,version){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(patient))return '';
 return 'PT1-'+Buffer.concat([Buffer.from(patient.replaceAll('-',''),'hex'),tokenTag(key,patient,version)]).toString('base64url');
}
export function decodePatientPortalId(token){
 if(typeof token!=='string'||!/^PT1-[A-Za-z0-9_-]{43}$/.test(token))return null;
 const encoded=token.slice(4),b=Buffer.from(encoded,'base64url');if(b.length!==32||b.toString('base64url')!==encoded)return null;
 const h=b.subarray(0,16).toString('hex');return {patient:h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20),tag:b.subarray(16)};
}
export function matchesPatientPortalId(key,decoded,version){
 return !!decoded&&typeof version==='string'&&timingSafeEqual(decoded.tag,tokenTag(key,decoded.patient,version));
}
export function activeEmailRelease(row,version,at=Date.now()){
 return row?.mode===EMAIL_RELEASE_MODE&&row.contactVersion===version&&row.state==='active'&&Date.parse(row.expiresAt)>at&&!!row.releasedDetails;
}
