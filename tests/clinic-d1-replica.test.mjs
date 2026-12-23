import test from 'node:test';
import assert from 'node:assert/strict';
import {createDecipheriv} from 'node:crypto';
import {replicatePatientDocument} from '../src/lib/clinic-d1-replica.mjs';
test('replication is disabled outside opted-in production',async()=>{
 assert.deepEqual(await replicatePatientDocument('patients',{id:'synthetic'},{VERCEL_ENV:'preview',CLINIC_D1_SYNC_ENABLED:'1'}),{status:'disabled'});
});
test('replica encrypts complete synthetic document and authenticates identity',async t=>{
 const key='ab'.repeat(32),doc={id:'synthetic',name:'Test Only'};
 const env={VERCEL_ENV:'production',CLINIC_D1_SYNC_ENABLED:'1',CLINIC_D1_REPLICA_KEY:key,CLOUDFLARE_ACCOUNT_ID:'test',CLOUDFLARE_DATABASE_ID:'test',CLOUDFLARE_API_TOKEN:'test'};
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
 const {params}=JSON.parse(opts.body);
 assert.equal(params[0],'patients');assert.equal(params[1],doc.id);
 assert.ok(!params[2].includes(doc.name));
 const [iv,tag,data]=params[2].split('.').map(x=>Buffer.from(x,'base64'));
 const d=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);
 d.setAAD(Buffer.from(JSON.stringify(['patients',doc.id])));d.setAuthTag(tag);
 assert.deepEqual(JSON.parse(Buffer.concat([d.update(data),d.final()]).toString()),doc);
 return new Response(JSON.stringify({success:true,result:[{success:true}]}));
 });
 assert.deepEqual(await replicatePatientDocument('patients',doc,env),{status:'synced'});
});
