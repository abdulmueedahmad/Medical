import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function newAuthenticatorSecret(){return randomBytes(20).toString('hex')}
export function base32(hex){const bytes=Buffer.from(hex,'hex');let value=0,bits=0,out='';for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out}
export function invitationAllowed(role,token,env=process.env,at=Date.now()){
 if(!['admin','doctor'].includes(role)||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return false;
 const [digest,expiry,...rest]=(env['CLINIC_'+role.toUpperCase()+'_INVITE']||'').split(':');
 if(rest.length||!/^[a-f0-9]{64}$/.test(digest||'')||!/^\d{13}$/.test(expiry||'')||Number(expiry)<=at)return false;
 return timingSafeEqual(Buffer.from(digest,'hex'),createHash('sha256').update(token).digest())
}
export function totpAt(secret,step){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));const digest=createHmac('sha1',Buffer.from(secret,'hex')).update(counter).digest();const offset=digest[digest.length-1]&15;return ((digest.readUInt32BE(offset)&0x7fffffff)%1000000).toString().padStart(6,'0')}
export function verifyTotp(secret,code,lastStep=-1,at=Date.now()){
 if(!/^[a-f0-9]{40}$/.test(secret||'')||typeof code!=='string'||!/^\d{6}$/.test(code))return null;
 const step=Math.floor(at/30000);
 for(const candidate of [step,step-1,step+1])if(candidate>=0&&candidate>lastStep&&timingSafeEqual(Buffer.from(totpAt(secret,candidate)),Buffer.from(code)))return candidate;
 return null;
}
