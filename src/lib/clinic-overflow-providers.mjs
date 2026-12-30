// Actual D1 and Google Drive transport adapters. Currently reachable only via
// a doctor-authorized synthetic recovery check, not public patient intake.
import {createHmac,randomUUID} from 'node:crypto';
import {config as driveConfig,refresh,authorizedDriveEmail,unprotectToken,verifyDriveAccount,chooseFolder} from './clinic-google-drive.mjs';
import {prepareOverflow,restoreOverflow,queueOverflow,envelopeDigest} from './clinic-storage-overflow.mjs';
const hex=/^[0-9a-f]{64}$/;
const fileId=/^[-_a-zA-Z0-9]{10,200}$/;
const conflict=()=>Object.assign(Error('Overflow identity conflict'),{code:'OVERFLOW_CONFLICT'});
const unavailable=(stage,code)=>Object.assign(Error(stage),{stage,code});
const safePurpose=p=>{if(!['synthetic','pending'].includes(p))throw Error('Invalid queue purpose');return p};
export function providerQueueKey(env=process.env){
 // Use the same active clinic root selected by staff authentication and Drive
 // authorization. Separate domain derivation means the overflow key is never
 // the raw clinical encryption key. Do not silently switch to the D1 replica
 // secret: changing that unrelated setting would make queued ciphertext unreadable.
 const root=env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??'';
 if(!/^[a-f0-9]{64}$/i.test(root))throw unavailable('encryption_configuration','missing_key');
 return createHmac('sha256',Buffer.from(root,'hex')).update('clinic-emergency-overflow-key-v2').digest('hex');
}
function validate(e){if(e?.version!==1||!hex.test(e.requestId||'')||!hex.test(e.fingerprint||'')||typeof e.ciphertext!=='string'||e.ciphertext.length>3000||!/^[-_a-zA-Z0-9]+$/.test(e.ciphertext))throw Error('Invalid encrypted envelope');return e}
export const D1_QUEUE_SCHEMA="CREATE TABLE IF NOT EXISTS clinic_storage_overflow_v1 (request_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, ciphertext TEXT NOT NULL, purpose TEXT NOT NULL CHECK(purpose IN ('synthetic','pending')), created_at TEXT NOT NULL)";
export function d1OverflowProvider(env=process.env,request=fetch,purpose='pending'){
 safePurpose(purpose);
 const {CLOUDFLARE_ACCOUNT_ID:a,CLOUDFLARE_DATABASE_ID:d,CLOUDFLARE_API_TOKEN:t}=env;
 if(!a||!d||!t)throw unavailable('d1_configuration','missing_credentials');
 const url='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(a)+'/d1/database/'+encodeURIComponent(d)+'/query';
 async function query(sql,params=[]){
  const r=await request(url,{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({sql,params}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  const b=await r.json().catch(()=>null);
  if(!r.ok||!b?.success||!b.result?.[0]?.success)throw unavailable('d1_request','provider_rejected');
  return b.result[0].results||[];
 }
 const unpack=r=>validate({version:1,requestId:r.request_id,fingerprint:r.fingerprint,ciphertext:r.ciphertext});
 return {
  async provision(){if(purpose!=='synthetic')throw Error('Provisioning requires doctor test');await query(D1_QUEUE_SCHEMA)},
  async putIfAbsent(e){validate(e);await query('INSERT INTO clinic_storage_overflow_v1(request_id,fingerprint,ciphertext,purpose,created_at) VALUES(?,?,?,?,?) ON CONFLICT(request_id) DO NOTHING',[e.requestId,e.fingerprint,e.ciphertext,purpose,new Date().toISOString()]);},
  async get(id){if(!hex.test(id))throw Error('Invalid request ID');const rows=await query('SELECT request_id,fingerprint,ciphertext,purpose FROM clinic_storage_overflow_v1 WHERE request_id=?',[id]);if(!rows.length)return null;if(rows.length!==1||rows[0].purpose!==purpose)throw conflict();return unpack(rows[0]);},
  async cleanSynthetic(e){if(purpose!=='synthetic')throw Error('No clinical deletion');validate(e);const rows=await query("DELETE FROM clinic_storage_overflow_v1 WHERE request_id=? AND fingerprint=? AND ciphertext=? AND purpose='synthetic' RETURNING request_id",[e.requestId,e.fingerprint,e.ciphertext]);if(rows.length!==1||rows[0].request_id!==e.requestId)throw unavailable('d1_cleanup','not_verified');if(await this.get(e.requestId))throw unavailable('d1_cleanup','not_verified');return true}
 };
}
export async function driveOverflowProvider(connection,env=process.env,request=fetch,purpose='pending'){
 safePurpose(purpose);
 if(!connection||!fileId.test(connection.folder_id||''))throw unavailable('drive_configuration','no_clinic_folder');
 const c=driveConfig(env),expected=authorizedDriveEmail(c,connection.encrypted_refresh_token);
 if(!expected)throw unavailable('drive_configuration','unverified_account');
 const t=await refresh(c,unprotectToken(c,connection.encrypted_refresh_token),request);
 await verifyDriveAccount(t.access_token,expected,request);
 await chooseFolder({...c,folderId:connection.folder_id},t.access_token,false,request);
 const folder=connection.folder_id,base='https://www.googleapis.com/drive/v3',upload='https://www.googleapis.com/upload/drive/v3/files';
 const marker='clinic-overflow-v1';
 const known=new Map();
 const props=id=>({clinicRecordType:marker,clinicRequestId:id,clinicPurpose:purpose});
 async function api(url,opts={}){
  const r=await request(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+t.access_token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw unavailable('drive_request','provider_rejected');return r;
 }
 function metadataOK(f,id){return fileId.test(f?.id||'')&&f.mimeType==='application/octet-stream'&&f.trashed===false&&Array.isArray(f.parents)&&f.parents.length===1&&f.parents[0]===folder&&Object.entries(props(id)).every(([k,v])=>f.appProperties?.[k]===v)}
 async function inspect(fid,id){
  if(!fileId.test(fid))throw Error('Invalid Drive ID');
  const fields='id,mimeType,trashed,parents,appProperties,size';
  const meta=await (await api(base+'/files/'+encodeURIComponent(fid)+'?fields='+encodeURIComponent(fields))).json();
  if(!metadataOK(meta,id)||!/^\d{1,4}$/.test(String(meta.size??''))||Number(meta.size)>4500)throw conflict();
  const r=await api(base+'/files/'+encodeURIComponent(fid)+'?alt=media');
  const txt=await r.text();if(txt.length>4500)throw conflict();
  const e=validate(JSON.parse(txt));if(e.requestId!==id)throw conflict();return e;
 }
 async function find(id){
  if(!hex.test(id))throw Error('Invalid request ID');
  // No personal contents, names or other folders. Only this app's exact queue
  // marker and request ID in the previously authorized clinic folder.
  const q="'"+folder+"' in parents and trashed = false and "+Object.entries(props(id)).map(([k,v])=>"appProperties has { key='"+k+"' and value='"+v+"' }").join(' and ');
  const params=new URLSearchParams({q,spaces:'drive',fields:'nextPageToken,files(id,mimeType,trashed,parents,appProperties,size)',pageSize:'20'});
  const data=await (await api(base+'/files?'+params)).json();
  if(data.nextPageToken||!Array.isArray(data.files))throw conflict();
  if(data.files.some(f=>!metadataOK(f,id)))throw conflict();
  return data.files.map(f=>f.id);
 }
 return {
  async putIfAbsent(e){
   validate(e);const previous=await this.get(e.requestId);if(previous){if(previous.fingerprint!==e.fingerprint)throw conflict();return}
   const meta={name:'clinic-overflow-'+e.requestId+'.enc',parents:[folder],mimeType:'application/octet-stream',appProperties:props(e.requestId)};
   const boundary='clinic_'+randomUUID().replaceAll('-','');
   const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/octet-stream\r\n\r\n'+JSON.stringify(e)+'\r\n--'+boundary+'--\r\n';
   const result=await (await api(upload+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
   if(!fileId.test(result.id||''))throw unavailable('drive_upload','not_verified');known.set(e.requestId,result.id);
  },
  async get(id){
   const ids=new Set(await find(id));if(known.has(id))ids.add(known.get(id));
   let first=null;for(const fid of ids){const e=await inspect(fid,id);if(first&&first.fingerprint!==e.fingerprint)throw conflict();if(!first)first=e;}
   return first;
  },
  async cleanSynthetic(e){
   if(purpose!=='synthetic')throw Error('No clinical deletion');validate(e);
   // Exact file created by THIS test only. Never bulk-delete, never touch old files.
   const fid=known.get(e.requestId);if(!fid)throw unavailable('drive_cleanup','not_verified');
   const actual=await inspect(fid,e.requestId);if(envelopeDigest(actual)!==envelopeDigest(e))throw conflict();
   const r=await api(base+'/files/'+encodeURIComponent(fid)+'?fields=id,trashed',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});
   if((await r.json()).trashed!==true)throw unavailable('drive_cleanup','not_verified');
   return true;
  }
 };
}
export async function runProviderRecoveryCheck({name,createProvider,key}){
 let provider,record,created=false,restored=false,cleaned=false,stage='connection';
 try{
  provider=await createProvider();
  if(provider.provision){stage='provision';await provider.provision()}
  const payload={consent:true,urgency:'routine',firstName:'SYNTHETIC ONLY',lastName:'STORAGE TEST',phone:'+920000000000',email:'synthetic@example.invalid',preferredDate:'2030-01-01',preferredTime:'16:00',service:'Clinic appointment'};
  record=prepareOverflow({requestToken:randomUUID(),payload},key);
  stage='encrypted_write_read';const receipt=await queueOverflow(record,key,[{name,store:provider}]);
  created=receipt.state==='queued_not_confirmed';if(!created)throw Error('No verified receipt');
  const recovered=restoreOverflow(await provider.get(record.requestId),key);
  if(recovered.firstName!==payload.firstName||recovered.email!==payload.email)throw Error('Recovery mismatch');restored=true;
  stage='cleanup';cleaned=await provider.cleanSynthetic(record);
  if(!cleaned)throw Error('Cleanup not verified');
  return {status:'verified',created,restored,cleaned};
 }catch{return {status:'not_verified',stage,created,restored,cleaned};}
}
