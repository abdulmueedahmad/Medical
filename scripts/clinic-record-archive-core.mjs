// Clinic-custodian archive, outside the web application. No patient data is logged.
import {createCipheriv,createDecipheriv,randomBytes,randomUUID,createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
const MAX=100, AAD=Buffer.from('clinic-record-archive-v1');
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
export function keyFromHex(s){if(!/^[a-f0-9]{64}$/i.test(s||''))throw Error('Invalid encryption key');return Buffer.from(s,'hex')}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export function cutoffDate(now=new Date(),years=5){if(!Number.isInteger(years)||years<5||years>100)throw Error('Retention must be at least five years');const d=new Date(now);d.setUTCFullYear(d.getUTCFullYear()-years);if(now.getUTCMonth()===1&&now.getUTCDate()===29&&d.getUTCMonth()===2)d.setUTCDate(0);return d.toISOString().slice(0,10)}
function clinical(r,key){
 if(typeof r.details!=='string')throw Error('Invalid encrypted record');
 const parts=r.details.split('.').map(x=>Buffer.from(x,'base64'));if(parts.length!==3||parts[0].length!==12||parts[1].length!==16)throw Error('Invalid encrypted record');
 const d=createDecipheriv('aes-256-gcm',key,parts[0]);d.setAuthTag(parts[1]);return JSON.parse(Buffer.concat([d.update(parts[2]),d.final()]).toString('utf8'));
}
export function eligible(r,key,cutoff){
 if(!r||!uuid(r.id)||!uuid(r.patientId)||r.offlineDeviceId!==undefined||r.offlinePayloadHash!==undefined||r.legalHold||r.archivalHold||typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt)))return false;
 const created=new Date(r.createdAt).toISOString().slice(0,10);if(created>=cutoff)return false;
 try{const d=clinical(r,key);if(!validDate(d.visitDate)||d.visitDate>=cutoff)return false;for(const k of ['operationDate','followUp'])if(d[k]&&(!validDate(d[k])||d[k]>=cutoff))return false;return true}catch{return false}
}
export function manifest(scope,rows,cutoff){if(typeof scope!=='string'||!scope||!validDate(cutoff)||!Array.isArray(rows)||rows.length<1||rows.length>MAX||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>!uuid(r.id)||!uuid(r.patientId)))throw Error('Invalid archive batch');return {version:1,id:randomUUID(),scope,cutoff,createdAt:new Date().toISOString(),rows}}
export function encryptArchive(m,key){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(AAD);const ciphertext=Buffer.concat([c.update(JSON.stringify(m),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),ciphertext])}
export function decryptArchive(buf,key,scope){if(!Buffer.isBuffer(buf)||buf.length<29||buf.length>8*1024*1024)throw Error('Invalid archive size');const d=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));d.setAAD(AAD);d.setAuthTag(buf.subarray(12,28));const m=JSON.parse(Buffer.concat([d.update(buf.subarray(28)),d.final()]).toString('utf8'));if(m.version!==1||!uuid(m.id)||m.scope!==scope||!validDate(m.cutoff)||!Number.isFinite(Date.parse(m.createdAt))||!Array.isArray(m.rows)||m.rows.length<1||m.rows.length>MAX||new Set(m.rows.map(r=>r.id)).size!==m.rows.length||m.rows.some(r=>!uuid(r.id)||!uuid(r.patientId)||typeof r.details!=='string'||r.offlineDeviceId!==undefined||r.offlinePayloadHash!==undefined))throw Error('Invalid archive manifest or database scope');return m}
export const digest=buf=>createHash('sha256').update(buf).digest('hex');
export async function removeArchived(sql,m,key,cutoff,checksum){
 if(!m.rows.every(r=>eligible(r,key,cutoff)))throw Error('Record no longer eligible');
 return sql.begin(async tx=>{
  const lock=await tx`SELECT pg_advisory_xact_lock(84302916)`;
  const prior=await tx`SELECT id FROM public.clinic_items WHERE kind='audit' AND id=${'archive-remove-'+m.id}`;if(prior.length)throw Error('Archive already used for removal');
  for(const row of [...m.rows].sort((a,b)=>a.id.localeCompare(b.id))){
   const [current]=await tx`SELECT doc FROM public.clinic_items WHERE kind='records' AND id=${row.id} FOR UPDATE`;
   if(!current||!isDeepStrictEqual(current.doc,row)||!eligible(current.doc,key,cutoff))throw Error('Record changed, missing or protected; nothing removed');
  }
  for(const row of m.rows)await tx`DELETE FROM public.clinic_items WHERE kind='records' AND id=${row.id}`;
  const audit={id:'archive-remove-'+m.id,role:'custodian',action:'archive_remove',target:m.id,checksum,count:m.rows.length,createdAt:new Date().toISOString()};
  await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${audit.id},${tx.json(audit)})`;return m.rows.length;
 });
}
export async function restoreArchived(sql,m,checksum){
 return sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(84302916)`;
  const [removed]=await tx`SELECT doc FROM public.clinic_items WHERE kind='audit' AND id=${'archive-remove-'+m.id}`;
  if(!removed||removed.doc.checksum!==checksum||removed.doc.count!==m.rows.length)throw Error('No matching verified removal audit');
  const prior=await tx`SELECT id FROM public.clinic_items WHERE kind='audit' AND id=${'archive-restore-'+m.id}`;if(prior.length)throw Error('Archive already restored');
  for(const row of [...m.rows].sort((a,b)=>a.id.localeCompare(b.id))){
   const [patient]=await tx`SELECT id FROM public.clinic_items WHERE kind='patients' AND id=${row.patientId} FOR SHARE`;if(!patient)throw Error('Patient missing; restore aborted');
   const inserted=await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('records',${row.id},${tx.json(row)}) ON CONFLICT(kind,id) DO NOTHING RETURNING id`;if(inserted.length!==1)throw Error('Record already exists; restore aborted');
  }
  const audit={id:'archive-restore-'+m.id,role:'custodian',action:'archive_restore',target:m.id,checksum,count:m.rows.length,createdAt:new Date().toISOString()};
  await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${audit.id},${tx.json(audit)})`;return m.rows.length;
 });
}
