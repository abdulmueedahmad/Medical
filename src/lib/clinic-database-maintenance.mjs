// Safe capacity housekeeping. Never select or delete clinical, payment, audit,
// or patient rows. Only expired sessions and rate-limit buckets are eligible.
import {randomUUID} from 'node:crypto';

export const MAINTENANCE_BATCH_LIMIT=250;
const graceMs=24*60*60*1000;
const previewMs=15*60*1000;
const iso=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const expiryPattern='^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}Z$';
const isIso=v=>typeof v==='string'&&iso.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
export const maintenanceCutoff=(now=Date.now())=>new Date(now-graceMs).toISOString();
export function maintenanceCutoffValid(cutoff,now=Date.now()){
 return isIso(cutoff)&&Date.parse(cutoff)<=now-graceMs&&Date.parse(cutoff)>=now-graceMs-previewMs;
}
export function eligibleTechnicalEntry(row,cutoff){
 if(!row||!isIso(cutoff)||!isIso(row.expires_at)||row.expires_at>=cutoff||typeof row.id!=='string')return false;
 return row.kind==='sessions'?/^[a-f0-9]{64}$/.test(row.id):row.kind==='rate'&&/^[a-f0-9]{64}-\d{1,5}$/.test(row.id);
}
function summary(rows,cutoff,more=false){
 return {cutoff,expiredSessions:rows.filter(r=>r.kind==='sessions').length,expiredRateEntries:rows.filter(r=>r.kind==='rate').length,eligibleCount:rows.length,estimatedBytes:rows.reduce((total,r)=>total+(Number.isSafeInteger(Number(r.bytes))&&Number(r.bytes)>=0?Number(r.bytes):0),0),batchLimit:MAINTENANCE_BATCH_LIMIT,moreCandidates:more};
}
export async function previewTechnicalMaintenance(sql,now=Date.now()){
 const cutoff=maintenanceCutoff(now);
 const rows=await sql`SELECT kind,id,doc->>'expiresAt' AS expires_at,pg_column_size(doc) AS bytes FROM public.clinic_items WHERE kind IN ('sessions','rate') AND jsonb_typeof(doc->'expiresAt')='string' AND doc->>'expiresAt' ~ ${expiryPattern} AND doc->>'expiresAt'<${cutoff} ORDER BY doc->>'expiresAt',kind,id LIMIT ${MAINTENANCE_BATCH_LIMIT+1}`;
 const selected=rows.filter(r=>eligibleTechnicalEntry(r,cutoff)).slice(0,MAINTENANCE_BATCH_LIMIT);
 return summary(selected,cutoff,rows.length>MAINTENANCE_BATCH_LIMIT);
}
export async function reclaimTechnicalMaintenance(sql,cutoff,now=Date.now()){
 if(!maintenanceCutoffValid(cutoff,now))throw Error('Maintenance preview expired');
 return sql.begin(async tx=>{
  // Recheck eligibility under row locks. The caller cannot provide IDs/kinds.
  const rows=await tx`SELECT kind,id,doc->>'expiresAt' AS expires_at,pg_column_size(doc) AS bytes FROM public.clinic_items WHERE kind IN ('sessions','rate') AND jsonb_typeof(doc->'expiresAt')='string' AND doc->>'expiresAt' ~ ${expiryPattern} AND doc->>'expiresAt'<${cutoff} ORDER BY doc->>'expiresAt',kind,id LIMIT ${MAINTENANCE_BATCH_LIMIT+1} FOR UPDATE SKIP LOCKED`;
  const selected=rows.filter(r=>eligibleTechnicalEntry(r,cutoff)).slice(0,MAINTENANCE_BATCH_LIMIT);
  const result=summary(selected,cutoff,rows.length>MAINTENANCE_BATCH_LIMIT);
  if(!selected.length)return {...result,removed:0};
  const keys=selected.map(({kind,id,expires_at})=>({kind,id,expires_at}));
  const removed=await tx`DELETE FROM public.clinic_items AS c USING jsonb_to_recordset(${tx.json(keys)}::jsonb) AS x(kind text,id text,expires_at text) WHERE c.kind IN ('sessions','rate') AND c.kind=x.kind AND c.id=x.id AND c.doc->>'expiresAt'=x.expires_at AND c.doc->>'expiresAt'<${cutoff} RETURNING c.kind`;
  if(removed.length!==keys.length||removed.some(r=>!['sessions','rate'].includes(r.kind)))throw Error('Maintenance rows changed; transaction aborted');
  const audit={id:randomUUID(),role:'doctor',action:'expired_technical_maintenance',target:'database',count:removed.length,sessions:result.expiredSessions,rateEntries:result.expiredRateEntries,createdAt:new Date(now).toISOString()};
  await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${audit.id},${tx.json(audit)})`;
  return {...result,removed:removed.length};
 });
}
