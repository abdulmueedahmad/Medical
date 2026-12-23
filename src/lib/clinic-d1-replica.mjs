import {createCipheriv,randomBytes,createHash} from 'node:crypto';

// Explicit production opt-in. Never replicate real records from previews.
export async function replicatePatientDocument(kind,doc,env=process.env){
 if(env.VERCEL_ENV!=='production'||env.CLINIC_D1_SYNC_ENABLED!=='1')return {status:'disabled'};
 if(!['patients','records'].includes(kind)||typeof doc?.id!=='string')throw Error('Invalid replica document');
 const key=env.CLINIC_D1_REPLICA_KEY;
 if(!/^[a-f0-9]{64}$/i.test(key||''))throw Error('Replica encryption configuration missing');
 const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_DATABASE_ID:database,CLOUDFLARE_API_TOKEN:token}=env;
 if(!account||!database||!token)throw Error('Replica configuration missing');
 const raw=JSON.stringify(doc),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);
 cipher.setAAD(Buffer.from(JSON.stringify([kind,doc.id])));
 const encrypted=Buffer.concat([cipher.update(raw),cipher.final()]);
 const ciphertext=[iv,cipher.getAuthTag(),encrypted].map(b=>b.toString('base64')).join('.');
 const version=createHash('sha256').update(ciphertext).digest('hex');
 const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/d1/database/'+encodeURIComponent(database)+'/query',{
 method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(10000),
 body:JSON.stringify({sql:'INSERT INTO clinic_patient_replica(kind,id,ciphertext,snapshot_version,synced_at) VALUES(?,?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET ciphertext=excluded.ciphertext,snapshot_version=excluded.snapshot_version,synced_at=excluded.synced_at',params:[kind,doc.id,ciphertext,version,new Date().toISOString()]})
 });
 if(!response.ok)throw Error('Replica write failed');
 const result=await response.json();
 if(!result.success||!result.result?.[0]?.success)throw Error('Replica write failed');
 return {status:'synced'};
}
