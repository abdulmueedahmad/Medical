// Browser-only cryptographic primitives for an opt-in doctor offline vault.
// Not connected to patient data yet. Device authorization, revocation, idle locking,
// IndexedDB transactions and authenticated sync must be implemented and tested first.
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const ITERATIONS=600000,VERSION=1;
function cryptoApi(){if(!globalThis.isSecureContext||!globalThis.crypto?.subtle)throw Error('Secure browser context required');return globalThis.crypto}
function hex(bytes){return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
function bytes(value,length){if(typeof value!=='string'||value.length!==length*2||!/^[a-f0-9]+$/.test(value))throw Error('Invalid vault metadata');return Uint8Array.from(value.match(/../g),b=>parseInt(b,16))}
function context(deviceId,recordId){if(typeof deviceId!=='string'||!/^[a-f0-9-]{36}$/.test(deviceId)||typeof recordId!=='string'||!/^[a-f0-9-]{36}$/.test(recordId))throw Error('Invalid record context');return encoder.encode(JSON.stringify(['clinic-doctor-vault',VERSION,deviceId,recordId]))}
export function newVaultSalt(){return hex(cryptoApi().getRandomValues(new Uint8Array(32)))}
export async function deriveVaultKey(passphrase,salt){
 if(typeof passphrase!=='string'||passphrase.length<16||passphrase.length>256)throw Error('Use a strong separate offline passphrase of at least 16 characters');
 const subtle=cryptoApi().subtle;
 const material=await subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt,32),iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptVaultRecord(key,deviceId,recordId,value){
 const crypto=cryptoApi(),iv=crypto.getRandomValues(new Uint8Array(12));
 const data=encoder.encode(JSON.stringify(value));
 if(data.length>1048576)throw Error('Offline record exceeds size limit');
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context(deviceId,recordId),tagLength:128},key,data);
 return {version:VERSION,iv:hex(iv),ciphertext:hex(new Uint8Array(ciphertext))};
}
export async function decryptVaultRecord(key,deviceId,recordId,envelope){
 if(envelope?.version!==VERSION||typeof envelope.ciphertext!=='string'||envelope.ciphertext.length<32||envelope.ciphertext.length>2097184||envelope.ciphertext.length%2)throw Error('Invalid encrypted record');
 const plaintext=await cryptoApi().subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv,12),additionalData:context(deviceId,recordId),tagLength:128},key,bytes(envelope.ciphertext,envelope.ciphertext.length/2));
 return JSON.parse(decoder.decode(plaintext));
}
// The derived key is non-extractable. Keep it in memory only; discard references on lock/logout.
// Encryption is not a substitute for full-disk encryption, browser hardening, and access controls.
