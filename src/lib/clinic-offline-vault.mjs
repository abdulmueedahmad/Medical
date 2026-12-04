// Offline doctor vault controller. Not enabled in the UI until integration tests pass.
// Only encrypted device credentials and non-secret vault metadata are persisted.
// Clinical records stay in the encrypted IndexedDB queue; no automatic plaintext caching.
import {newVaultSalt,deriveVaultKey,encryptVaultRecord,decryptVaultRecord} from './clinic-offline-crypto.mjs';
import {queueEncryptedRecord,listEncryptedRecords,acknowledgeEncryptedRecord} from './clinic-offline-store.mjs';
const META='clinic-doctor-vault-meta-v1',IDLE=5*60*1000,AUTH_RECORD='00000000-0000-4000-8000-000000000000';
const DIRECTORY_META='clinic-doctor-directory-v1',DIRECTORY_RECORD='00000000-0000-4000-8000-000000000001';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
function readMeta(){const raw=localStorage.getItem(META);if(!raw)return null;const m=JSON.parse(raw);if(!uuid(m.deviceId)||!Number.isFinite(Date.parse(m.expiresAt))||!m.envelope)throw Error('Invalid vault configuration');return m}
async function api(action,data,signal){
 const r=await fetch('/api/clinic/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Clinic request failed');return d;
}
export function createOfflineVault({onLock=()=>{},onStatus=()=>{}}={}){
 let key=null,token=null,meta=null,epoch=0,timer=null,controller=null,syncing=false,closed=false,deadline=0;
 function lock(){epoch++;clearTimeout(timer);controller?.abort();controller=null;key=null;token=null;meta=null;deadline=0;onLock()}
 function active(){if(closed||!key||!token||!meta)throw Error('Offline vault locked');if(Date.now()>=deadline||Date.now()>=Date.parse(meta.expiresAt)){lock();throw Error('Offline authorization expired or vault locked')}return {key,token,meta,epoch}}
 function touch(){if(!key)return;const now=Date.now();if((deadline&&now>=deadline)||now>=Date.parse(meta.expiresAt)){lock();return}deadline=Math.min(now+IDLE,Date.parse(meta.expiresAt));clearTimeout(timer);timer=setTimeout(lock,Math.max(0,deadline-Date.now()))}
 function check(e){if(closed||e!==epoch)throw Error('Offline vault locked during operation')}
 async function sync(){
  if(syncing||!navigator.onLine||!key)return;
  const a=active();syncing=true;controller=new AbortController();
  try{
   const rows=await listEncryptedRecords(a.meta.deviceId);let count=0;
   for(const row of rows){
    check(a.epoch);active();
    const details=await decryptVaultRecord(a.key,a.meta.deviceId,row.recordId,row);
    check(a.epoch);active();
    const result=await api('offline-history-sync',{...details,deviceId:a.meta.deviceId,deviceToken:a.token,recordId:row.recordId},controller.signal);
    check(a.epoch);
    if(result.id!==row.recordId||!['saved','already_saved'].includes(result.status))throw Error('Server did not confirm the record');
    await acknowledgeEncryptedRecord(a.meta.deviceId,row.recordId,row);count++;
   }
   onStatus({status:'synced',count});
  }catch{onStatus({status:'pending',message:'Synchronization interrupted. Unsynchronized records remain encrypted on this device.'})}
  finally{syncing=false;controller=null}
 }
 const reconnect=()=>{sync().catch(()=>{})};
 const hidden=()=>{if(document.visibilityState==='hidden')lock()};
 window.addEventListener('online',reconnect);window.addEventListener('pagehide',lock);document.addEventListener('visibilitychange',hidden);
 return {
  hasVault:()=>Boolean(readMeta()),
  async enroll({password,passphrase,label}){
   if(closed||readMeta())throw Error('A vault already exists. Do not overwrite pending records.');
   if(!navigator.onLine)throw Error('Connect to the internet to authorize this device');
   if(document.visibilityState!=='visible')throw Error('Open the clinic tab to continue');
   const generation=epoch,salt=newVaultSalt(),nextKey=await deriveVaultKey(passphrase,salt);
   check(generation);
   const result=await api('offline-register',{password,label});
   check(generation);
   const deviceId=result.device?.device_id,expiresAt=result.device?.expires_at,deviceToken=result.deviceToken;
   if(!uuid(deviceId)||!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.now()||typeof deviceToken!=='string'||!/^[a-f0-9]{64}$/.test(deviceToken))throw Error('Invalid device authorization');
   const envelope=await encryptVaultRecord(nextKey,deviceId,AUTH_RECORD,{deviceToken,expiresAt});
   check(generation);
   if(readMeta())throw Error('Another tab already created a vault');
   const nextMeta={deviceId,expiresAt,salt,envelope};localStorage.setItem(META,JSON.stringify(nextMeta));
   meta=nextMeta;key=nextKey;token=deviceToken;touch();
  },
  // Renew online with the original passphrase and current doctor password.
  // Keep the same key, salt, token and device ID so pending visits remain decryptable.
  async renew({passphrase,password}){
   if(closed||!navigator.onLine||document.visibilityState!=='visible')throw Error('Open the clinic tab and reconnect to renew');
   lock();const generation=epoch;
   const m=readMeta();if(!m)throw Error('No offline vault on this device');
   const original=JSON.stringify(m);
   const nextKey=await deriveVaultKey(passphrase,m.salt);
   const secret=await decryptVaultRecord(nextKey,m.deviceId,AUTH_RECORD,m.envelope);
   if(secret.expiresAt!==m.expiresAt||typeof secret.deviceToken!=='string'||!/^[a-f0-9]{64}$/.test(secret.deviceToken))throw Error('Invalid device authorization');
   check(generation);
   const result=await api('offline-renew',{deviceId:m.deviceId,deviceToken:secret.deviceToken,password});
   check(generation);
   const expiresAt=result.device?.expires_at;
   if(result.device?.device_id!==m.deviceId||!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.now())throw Error('Renewal not confirmed');
   const envelope=await encryptVaultRecord(nextKey,m.deviceId,AUTH_RECORD,{deviceToken:secret.deviceToken,expiresAt});
   check(generation);
   if(JSON.stringify(readMeta())!==original)throw Error('Vault changed in another tab; reopen and retry');
   const updated={...m,expiresAt,envelope};
   localStorage.setItem(META,JSON.stringify(updated));
   meta=updated;key=nextKey;token=secret.deviceToken;touch();reconnect();
  },
  async unlock(passphrase){
   if(closed)throw Error('Vault closed');lock();const generation=epoch;
   const m=readMeta();if(!m)throw Error('No offline vault on this device');
   if(Date.parse(m.expiresAt)<=Date.now())throw Error('Device authorization expired. Contact the clinic owner; do not clear pending data.');
   const nextKey=await deriveVaultKey(passphrase,m.salt);
   const secret=await decryptVaultRecord(nextKey,m.deviceId,AUTH_RECORD,m.envelope);
   if(secret.expiresAt!==m.expiresAt||typeof secret.deviceToken!=='string'||!/^[a-f0-9]{64}$/.test(secret.deviceToken))throw Error('Invalid device authorization');
   check(generation);meta=m;key=nextKey;token=secret.deviceToken;touch();if(navigator.onLine)reconnect();
  },
  async queueHistory(details){
   const a=active();touch();
   if(!uuid(details?.patientId)||typeof details.diagnosis!=='string'||!details.diagnosis.trim())throw Error('A verified patient ID and diagnosis are required');
   // Whitelist fields; never store form state or credentials.
   const data={patientId:details.patientId};for(const name of ['visitDate','diagnosis','treatment','medicines','operation','operationDate','followUp','notes']){const v=details[name]??'';if(typeof v!=='string'||v.length>(name==='diagnosis'?3000:4000))throw Error('Invalid record field');data[name]=v}
   if(!/^\d{4}-\d{2}-\d{2}$/.test(data.visitDate))throw Error('Visit date required');
   const recordId=crypto.randomUUID(),envelope=await encryptVaultRecord(a.key,a.meta.deviceId,recordId,data);
   check(a.epoch);active();await queueEncryptedRecord(a.meta.deviceId,recordId,envelope);
   if(a.epoch===epoch){onStatus({status:'queued',id:recordId});if(navigator.onLine)reconnect()}return recordId;
  },
  // Save only a deliberately selected, identity-verified patient directory subset.
  // Store this separately from the visit queue so it can never be submitted as a visit.
  async savePatientDirectory(patients){
   const a=active();if(!navigator.onLine)throw Error('Online patient verification required');
   if(!Array.isArray(patients)||patients.length>100)throw Error('Choose up to 100 verified patients');
   const seen=new Set(),directory=patients.map(p=>{
    if(!uuid(p?.id)||seen.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>160||typeof p.phone!=='string'||p.phone.length>30)throw Error('Invalid patient directory');
    seen.add(p.id);return {id:p.id,name:p.name,phone:p.phone};
   });
   const response=await fetch('/api/clinic/session',{credentials:'same-origin',cache:'no-store'});
   if(!response.ok||(await response.json()).role!=='doctor')throw Error('Doctor sign-in required');
   check(a.epoch);active();
   const envelope=await encryptVaultRecord(a.key,a.meta.deviceId,DIRECTORY_RECORD,{directory,savedAt:new Date().toISOString()});
   check(a.epoch);active();
   localStorage.setItem(DIRECTORY_META,JSON.stringify({deviceId:a.meta.deviceId,envelope}));
  },
  async readPatientDirectory(){
   const a=active(),raw=localStorage.getItem(DIRECTORY_META);
   if(!raw)return [];
   const snapshot=JSON.parse(raw);
   if(snapshot.deviceId!==a.meta.deviceId)throw Error('Directory belongs to a different device');
   const decoded=await decryptVaultRecord(a.key,a.meta.deviceId,DIRECTORY_RECORD,snapshot.envelope);
   check(a.epoch);active();
   if(!Array.isArray(decoded.directory)||decoded.directory.length>100)throw Error('Invalid offline directory');
   return decoded.directory;
  },
  async pendingCount(){const a=active();const rows=await listEncryptedRecords(a.meta.deviceId);check(a.epoch);return rows.length},
  touch,lock,sync,
  close(){closed=true;lock();window.removeEventListener('online',reconnect);window.removeEventListener('pagehide',lock);document.removeEventListener('visibilitychange',hidden)}
 };
}
