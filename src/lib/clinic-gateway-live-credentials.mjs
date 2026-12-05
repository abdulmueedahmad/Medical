// Production merchant credentials: separate encryption key, write-only dashboard,
// revision history for future reconciliation. This does not enable checkout.
import {createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto';
const validProvider=p=>p==='jazzcash'||p==='easypaisa';
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v);
const validSecret=v=>typeof v==='string'&&v.length>0&&v.length<=512;
export function liveGatewaySetupEnabled(env=process.env){
 return env.VERCEL_ENV==='production'&&env.CLINIC_LIVE_GATEWAY_SETUP_ENABLED==='1'&&/^[0-9a-f]{64}$/i.test(env.CLINIC_PAYMENT_ENCRYPTION_KEY||'');
}
function encryptionKey(env){
 if(!/^[0-9a-f]{64}$/i.test(env.CLINIC_PAYMENT_ENCRYPTION_KEY||''))throw Error('Payment encryption unavailable');
 return Buffer.from(env.CLINIC_PAYMENT_ENCRYPTION_KEY,'hex');
}
const aad=(provider,revision,merchantId)=>Buffer.from(JSON.stringify([provider,revision,merchantId]));
export function sealGatewayCredentials(config,revision,env=process.env){
 if(!validProvider(config.provider)||!identifier(config.merchantId)||!validSecret(config.secret)||!validSecret(config.extra)||!identifier(revision)||config.environment!=='live')throw Error('Invalid gateway configuration');
 if(config.provider==='easypaisa'&&(!/^\d{1,15}$/.test(config.merchantId)||!validSecret(config.username)||config.username.includes(':')||!/^\d{1,30}$/.test(config.accountNum||'')))throw Error('Invalid Easypaisa configuration');
 const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encryptionKey(env),nonce);
 cipher.setAAD(aad(config.provider,revision,config.merchantId));
 const plain=JSON.stringify({secret:config.secret,extra:config.extra,...(config.provider==='easypaisa'?{username:config.username,accountNum:config.accountNum}:{})});
 const ciphertext=Buffer.concat([cipher.update(plain,'utf8'),cipher.final()]);
 return [nonce,cipher.getAuthTag(),ciphertext].map(b=>b.toString('base64url')).join('.');
}
export function openGatewayCredentials(row,env=process.env){
 const [nonce,tag,ciphertext]=row.encryptedCredentials.split('.').map(v=>Buffer.from(v,'base64url'));
 const decipher=createDecipheriv('aes-256-gcm',encryptionKey(env),nonce);
 decipher.setAAD(aad(row.provider,row.credentialVersion,row.merchantId));
 decipher.setAuthTag(tag);
 return JSON.parse(Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString('utf8'));
}
export function liveGatewayCredentials(sql){
 return {
  async list(){
   return sql`SELECT provider,credential_version AS "credentialVersion",state,created_at AS "createdAt" FROM public.clinic_gateway_live_credentials WHERE is_current ORDER BY provider`;
  },
  async replace(config,env=process.env){
   const revision=randomUUID(),encrypted=sealGatewayCredentials(config,revision,env);
   await sql.begin(async tx=>{
    // Serialize rotation per provider; preserve historical encrypted versions.
    await tx`SELECT pg_advisory_xact_lock(hashtext(${'clinic-live-gateway:'+config.provider})::bigint)`;
    await tx`UPDATE public.clinic_gateway_live_credentials SET is_current=false WHERE provider=${config.provider} AND is_current`;
    await tx`INSERT INTO public.clinic_gateway_live_credentials(provider,credential_version,merchant_id,encrypted_credentials) VALUES (${config.provider},${revision},${config.merchantId},${encrypted})`;
   });
   return {provider:config.provider,credentialVersion:revision,state:'pending_verification'};
  },
  // Never expose this method through a browser-facing list endpoint.
  async loadCurrent(provider,env=process.env){
   if(!validProvider(provider))throw Error('Unsupported gateway');
   const [row]=await sql`SELECT provider,merchant_id AS "merchantId",credential_version AS "credentialVersion",encrypted_credentials AS "encryptedCredentials",state FROM public.clinic_gateway_live_credentials WHERE provider=${provider} AND is_current`;
   if(!row)return null;
   const config={provider:row.provider,merchantId:row.merchantId,credentialVersion:row.credentialVersion,environment:'live',disabled:row.state==='disabled'};
   return config.disabled?config:{...config,...openGatewayCredentials(row,env)};
  },
  async saveVerificationIfCurrent({provider,merchantId,credentialVersion,state}){
   if(!validProvider(provider)||!identifier(merchantId)||!identifier(credentialVersion)||!['active','verification_failed','pending_verification'].includes(state))return false;
   const rows=await sql`UPDATE public.clinic_gateway_live_credentials SET state=${state} WHERE provider=${provider} AND merchant_id=${merchantId} AND credential_version=${credentialVersion} AND is_current AND state<>'disabled' RETURNING credential_version`;
   return rows.length===1;
  },
  async disable(provider){
   if(!validProvider(provider))throw Error('Unsupported gateway');
   return sql.begin(async tx=>{
    await tx`SELECT pg_advisory_xact_lock(hashtext(${'clinic-live-gateway:'+provider})::bigint)`;
    const rows=await tx`UPDATE public.clinic_gateway_live_credentials SET state='disabled' WHERE provider=${provider} AND is_current RETURNING credential_version`;
    return rows.length>0;
   });
  }
 };
}
