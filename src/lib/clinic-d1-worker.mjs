import {replicatePatientDocument} from './clinic-d1-replica.mjs';

export async function runReplicaQueue(env=process.env){
 if(env.VERCEL_ENV!=='production'||env.CLINIC_D1_SYNC_ENABLED!=='1')return {status:'disabled'};
 if(!env.DATABASE_URL)throw Error('Primary database configuration missing');
 const {default:postgres}=await import('postgres');
 const sql=postgres(env.DATABASE_URL,{ssl:'require',max:1,connect_timeout:10,prepare:false});
 let synced=0,failed=0;
 try{
 for(let i=0;i<10;i++){
 const outcome=await sql.begin(async tx=>{
 const [job]=await tx`SELECT kind,id,revision,attempts FROM public.clinic_d1_outbox WHERE next_attempt_at<=now() ORDER BY next_attempt_at,kind,id LIMIT 1 FOR UPDATE SKIP LOCKED`;
 if(!job)return 'empty';
 const [row]=await tx`SELECT doc FROM public.clinic_items WHERE kind=${job.kind} AND id=${job.id}`;
 try{
 if(!row)throw Error('Source document missing');
 const result=await replicatePatientDocument(job.kind,row.doc,env);
 if(result.status!=='synced')throw Error('Replica disabled');
 }catch{
 const delay=Math.min(3600,30*2**Math.min(Number(job.attempts),7));
 await tx`UPDATE public.clinic_d1_outbox SET attempts=attempts+1,next_attempt_at=now()+(${delay} * interval '1 second') WHERE kind=${job.kind} AND id=${job.id}`;
 return 'failed';
 }
 await tx`DELETE FROM public.clinic_d1_outbox WHERE kind=${job.kind} AND id=${job.id} AND revision=${job.revision}`;
 return 'synced';
 });
 if(outcome==='empty')break;
 if(outcome==='synced')synced++;else failed++;
 }
 return {status:'processed',synced,failed};
 }finally{await sql.end({timeout:2})}
}
