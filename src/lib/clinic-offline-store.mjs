// Local encrypted envelope storage for the doctor vault. No plaintext patient fields,
// passphrases, session tokens or encryption keys may enter IndexedDB.
// This module is intentionally not enabled in the staff interface until device authorization and sync tests pass.
const NAME='clinic-doctor-vault-v1',STORE='encrypted-records',MAX_RECORDS=500;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
function validate(deviceId,recordId,envelope){
 if(!uuid(deviceId)||!uuid(recordId))throw Error('Invalid vault identifier');
 if(envelope?.version!==1||typeof envelope.iv!=='string'||!/^[0-9a-f]{24}$/.test(envelope.iv)||typeof envelope.ciphertext!=='string'||envelope.ciphertext.length<32||envelope.ciphertext.length>2097184||envelope.ciphertext.length%2||!/^[0-9a-f]+$/.test(envelope.ciphertext))throw Error('Invalid encrypted envelope');
 return {deviceId,recordId,version:1,iv:envelope.iv,ciphertext:envelope.ciphertext};
}
function request(r){return new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error||Error('Vault request failed'))})}
async function openVault(){
 if(!globalThis.isSecureContext||!globalThis.indexedDB)throw Error('Secure browser storage unavailable');
 const r=indexedDB.open(NAME,1);
 return new Promise((ok,bad)=>{
 r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains(STORE)){const s=db.createObjectStore(STORE,{keyPath:['deviceId','recordId']});s.createIndex('device','deviceId')}};
 r.onerror=()=>bad(r.error||Error('Unable to open vault'));
 r.onblocked=()=>bad(Error('Close other clinic tabs and retry'));
 r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();ok(db)};
 });
}
async function transaction(mode,fn){
 const db=await openVault();
 try{
 const tx=db.transaction(STORE,mode),s=tx.objectStore(STORE);
 const completion=new Promise((ok,bad)=>{tx.oncomplete=()=>ok();tx.onabort=()=>bad(tx.error||Error('Vault transaction aborted'));tx.onerror=()=>bad(tx.error||Error('Vault transaction failed'))});
 completion.catch(()=>{});
 try{const result=await fn(s);await completion;return result}catch(e){try{tx.abort()}catch{}await completion.catch(()=>{});throw e}
 }finally{db.close()}
}
// Append-only: never overwrite a queued record. Retry must use its original UUID.
export async function queueEncryptedRecord(deviceId,recordId,envelope){
 const row=validate(deviceId,recordId,envelope);
 return transaction('readwrite',async s=>{
 const existing=await request(s.get([deviceId,recordId]));
 if(existing){if(existing.iv===row.iv&&existing.ciphertext===row.ciphertext)return false;throw Error('Offline record identifier already exists')}
 if(await request(s.count())>=MAX_RECORDS)throw Error('Offline vault full. Reconnect and synchronize before adding more records.');
 await request(s.add(row));return true;
 });
}
export async function listEncryptedRecords(deviceId){
 if(!uuid(deviceId))throw Error('Invalid device identifier');
 return transaction('readonly',async s=>(await request(s.index('device').getAll(IDBKeyRange.only(deviceId),MAX_RECORDS))).map(r=>validate(r.deviceId,r.recordId,r)));
}
// Call only after a successful authenticated server response acknowledging the exact record UUID.
// Compare the stored envelope to prevent a stale acknowledgement deleting different data.
export async function acknowledgeEncryptedRecord(deviceId,recordId,envelope){
 const expected=validate(deviceId,recordId,envelope);
 return transaction('readwrite',async s=>{
 const row=await request(s.get([deviceId,recordId]));
 if(!row||row.iv!==expected.iv||row.ciphertext!==expected.ciphertext)return false;
 await request(s.delete([deviceId,recordId]));return true;
 });
}
