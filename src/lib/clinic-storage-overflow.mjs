// Staging protocol only. Not registered as a production intake endpoint.
// Provider methods must implement durable, idempotent write/read by the opaque ID.
// No patient information may be written to a provider except this encrypted envelope.
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const hex=/^[0-9a-f]{64}$/;
const token=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const digest=value=>createHash('sha256').update(value).digest('hex');
function derive(key,label){
 if(typeof key!=='string'||!hex.test(key))throw Error('Overflow key missing');
 return createHmac('sha256',Buffer.from(key,'hex')).update('clinic-overflow-v1:'+label).digest();
}
function canonical(v){
 if(v===null||typeof v==='boolean'||typeof v==='string'||typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 if(v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype)return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 throw Error('Unsupported request');
}
// Only a validated, consented routine unpaid request may enter this queue.
// The API boundary must perform normal clinic validation, origin and independent
// rate limiting before calling this module. No card/payment or medical-history data.
export function prepareOverflow({requestToken,payload},key){
 if(!token.test(requestToken||'')||!payload||payload.consent!==true||payload.urgency!=='routine'||payload.paymentMethod!==undefined||payload.surgeryId!==undefined)throw Error('Not eligible for emergency queue');
 const allowed=new Set(['consent','urgency','firstName','lastName','phone','email','preferredDate','preferredTime','service']);
 if(Object.keys(payload).some(k=>!allowed.has(k)))throw Error('Only minimal contact and routine appointment fields are allowed');
 if(!['clinic appointment','routine checkup'].includes(String(payload.service||'').toLowerCase().trim()))throw Error('Not a routine clinic appointment');
 const values=canonical(payload);if(Buffer.byteLength(values)>2048)throw Error('Request too large');
 const requestId=createHmac('sha256',derive(key,'id')).update(requestToken).digest('hex');
 const fingerprint=createHmac('sha256',derive(key,'fingerprint')).update(values).digest('hex');
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',derive(key,'content'),iv);
 c.setAAD(Buffer.from(requestId+':'+fingerprint));
 const data=Buffer.concat([c.update(values),c.final()]);
 return {version:1,requestId,fingerprint,ciphertext:Buffer.concat([iv,c.getAuthTag(),data]).toString('base64url')};
}
function validEnvelope(e){return e?.version===1&&hex.test(e.requestId||'')&&hex.test(e.fingerprint||'')&&typeof e.ciphertext==='string'&&e.ciphertext.length<=3000&&e.ciphertext.length>=39&&/^[A-Za-z0-9_-]+$/.test(e.ciphertext)}
export function restoreOverflow(envelope,key){
 if(!validEnvelope(envelope))throw Error('Invalid queue envelope');
 const b=Buffer.from(envelope.ciphertext,'base64url'),d=createDecipheriv('aes-256-gcm',derive(key,'content'),b.subarray(0,12));
 d.setAAD(Buffer.from(envelope.requestId+':'+envelope.fingerprint));d.setAuthTag(b.subarray(12,28));
 const raw=Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8');
 const actual=createHmac('sha256',derive(key,'fingerprint')).update(raw).digest();
 if(!timingSafeEqual(actual,Buffer.from(envelope.fingerprint,'hex')))throw Error('Queue fingerprint mismatch');
 return JSON.parse(raw);
}
// The same request can exist on two stores after an ambiguous network response.
// Reconciliation must deduplicate by requestId, never allocate a queue number here.
// A successful readback of a valid authenticated envelope is required for receipt.
export async function queueOverflow(envelope,key,providers){
 restoreOverflow(envelope,key);
 for(const {name,store} of providers){
  if(!['d1','drive'].includes(name)||!store)continue;
  let existing;
  try{await store.putIfAbsent(envelope);existing=await store.get(envelope.requestId)}catch(error){
   // A conflict is not capacity exhaustion. Never overwrite or route a conflicting ID.
   if(error?.code==='OVERFLOW_CONFLICT')throw error;
   continue;
  }
  if(!existing)continue;
  if(existing.requestId!==envelope.requestId||existing.fingerprint!==envelope.fingerprint)throw Object.assign(Error('Queue identity conflict'),{code:'OVERFLOW_CONFLICT'});
  // Exact identity and authenticated payload match; randomized IVs can differ after replay.
  if(canonical(restoreOverflow(existing,key))!==canonical(restoreOverflow(envelope,key)))throw Error('Queue content mismatch');
  return {state:'queued_not_confirmed',requestId:envelope.requestId,storedOn:name};
 }
 return {state:'not_saved',requestId:envelope.requestId};
}

// Cleanup cannot be authorized with UI flags alone. A trusted server recovery
// workflow must read and authenticate the independent archive copies before
// deleting the exact version, and must re-check legal hold/retention at commit.
export function archiveEvidenceReady({source,sourceDigest,copies,restoreVerified,retentionEligible,legalHold,doctorApproved}){
 if(!['neon','d1','drive'].includes(source)||!hex.test(sourceDigest||'')||restoreVerified!==true||retentionEligible!==true||legalHold!==false||doctorApproved!==true||!Array.isArray(copies))return false;
 const independent=new Set(copies.filter(c=>c?.verified===true&&c.digest===sourceDigest&&typeof c.destination==='string'&&c.destination!==source&&['neon','d1','drive','external-clinic-archive'].includes(c.destination)).map(c=>c.destination));
 return independent.size>=2;
}
export const envelopeDigest=e=>digest(canonical(e));
