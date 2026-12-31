// RFC 6238 interoperable, 30-second TOTP, cryptographic random secrets.
// No network provider, QR service, browser storage or SMS required.
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const mfaRecordId=role=>'staff-mfa-v1:'+role;
export const mfaPendingId=role=>'staff-mfa-enrollment-v1:'+role;
export function encodeBase32(bytes){
 let value=0,bits=0,out='';
 for(const n of bytes){value=(value<<8)|n;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}value&=(1<<bits)-1;}
 if(bits)out+=alphabet[(value<<(5-bits))&31];return out;
}
export function decodeBase32(secret){
 if(typeof secret!=='string'||!/^[A-Z2-7]{32}$/.test(secret))throw Error('Invalid MFA secret');
 let bits=0,value=0;const out=[];
 for(const c of secret){value=(value<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}value&=(1<<bits)-1;}
 return Buffer.from(out);
}
export const newTotpSecret=()=>encodeBase32(randomBytes(20));
export function totpAt(secret,counter){
 if(!Number.isSafeInteger(counter)||counter<0)throw Error('Invalid time step');
 const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));
 const digest=createHmac('sha1',decodeBase32(secret)).update(msg).digest(),offset=digest.at(-1)&15;
 return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');
}
export function matchTotp(secret,code,lastCounter=-1,at=Date.now()){
 if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
 const counter=Math.floor(at/30000);
 // Allow one adjacent step for a small clock skew, never accept an already used step.
 for(const n of [counter,counter-1,counter+1]){
  if(n>=0&&n>lastCounter&&timingSafeEqual(Buffer.from(totpAt(secret,n)),Buffer.from(code)))return n;
 }
 return null;
}
export const newRecoveryCodes=()=>Array.from({length:8},()=>randomBytes(16).toString('hex').match(/.{4}/g).join('-'));
export function normalizedRecoveryCode(raw){
 if(typeof raw!=='string'||raw.length>48)return null;
 const code=raw.toLowerCase().replaceAll('-','').trim();
 return /^[0-9a-f]{32}$/.test(code)?code:null;
}
export function recoveryCodeHash(secretKey,role,version,code){
 const normalized=normalizedRecoveryCode(code);
 if(!normalized)return null;
 return createHmac('sha256',secretKey).update(JSON.stringify(['clinic-mfa-recovery-v1',role,version,normalized])).digest('hex');
}
export function matchRecoveryCode(secretKey,role,version,code,stored){
 const candidate=recoveryCodeHash(secretKey,role,version,code);
 if(!candidate||!Array.isArray(stored))return -1;
 return stored.findIndex(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)&&timingSafeEqual(Buffer.from(candidate,'hex'),Buffer.from(h,'hex')));
}
