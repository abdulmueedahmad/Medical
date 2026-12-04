import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,randomUUID} from 'node:crypto';
// Simulate a secure browser using Node WebCrypto, with synthetic records only.
Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true});
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true});
const {newVaultSalt,deriveVaultKey,encryptVaultRecord,decryptVaultRecord}=await import('../src/lib/clinic-offline-crypto.mjs');
test('vault encrypts, verifies integrity and rejects other keys or record contexts',async()=>{
 const salt=newVaultSalt(),device=randomUUID(),record=randomUUID();
 assert.match(salt,/^[a-f0-9]{64}$/);
 const pass='synthetic-test-only-passphrase';
 const key=await deriveVaultKey(pass,salt);
 assert.equal(key.extractable,false);
 const sample={diagnosis:'SYNTHETIC_PRIVATE_RECORD',notes:'No real patient data'};
 const a=await encryptVaultRecord(key,device,record,sample);
 const b=await encryptVaultRecord(key,device,record,sample);
 assert.notEqual(a.iv,b.iv);assert.notEqual(a.ciphertext,b.ciphertext);
 assert.ok(!JSON.stringify(a).includes(sample.diagnosis));
 assert.deepEqual(await decryptVaultRecord(key,device,record,a),sample);
 await assert.rejects(decryptVaultRecord(key,randomUUID(),record,a));
 await assert.rejects(decryptVaultRecord(key,device,randomUUID(),a));
 const wrong=await deriveVaultKey('different-synthetic-passphrase',salt);
 await assert.rejects(decryptVaultRecord(wrong,device,record,a));
 const altered={...a,ciphertext:(a.ciphertext[0]==='0'?'1':'0')+a.ciphertext.slice(1)};
 await assert.rejects(decryptVaultRecord(key,device,record,altered));
 await assert.rejects(decryptVaultRecord(key,device,record,{...a,version:99}));
 await assert.rejects(deriveVaultKey('short',salt));
 await assert.rejects(deriveVaultKey(pass,'bad-salt'));
});
