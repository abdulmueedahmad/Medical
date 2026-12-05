// Shared gateway order invariants, independent of transport and provider.
// The caller must obtain evidence from a trusted server-to-server provider adapter.
// Never pass a browser redirect, user input or unverified callback as evidence.
import {randomUUID,createHash} from 'node:crypto';
const providers=new Set(['jazzcash','easypaisa']);
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v);
const digest=parts=>createHash('sha256').update(JSON.stringify(parts)).digest('hex');
export function newGatewayOrder({appointmentId,provider,merchantId,credentialVersion,now=Date.now()}){
 if(!identifier(appointmentId)||!providers.has(provider)||!identifier(merchantId)||!identifier(credentialVersion)||!Number.isSafeInteger(now)||now<0)throw Error('Invalid payment order');
 return Object.freeze({orderId:randomUUID(),appointmentId,provider,merchantId,credentialVersion,amountMinor:200000,currency:'PKR',createdAt:now,state:'pending'});
}
export function matchGatewayEvidence(order,evidence){
 if(!order||!evidence||order.state!=='pending'||!providers.has(order.provider)||order.amountMinor!==200000||order.currency!=='PKR')return null;
 if(evidence.finalState!=='paid'||evidence.provider!==order.provider||evidence.merchantId!==order.merchantId||evidence.orderId!==order.orderId||evidence.appointmentId!==order.appointmentId||evidence.amountMinor!==order.amountMinor||evidence.currency!==order.currency||!identifier(evidence.providerTransactionId)||!Number.isSafeInteger(evidence.paidAt)||evidence.paidAt<order.createdAt)return null;
 return Object.freeze({orderId:order.orderId,appointmentId:order.appointmentId,provider:order.provider,transactionFingerprint:digest([order.provider,order.merchantId,evidence.providerTransactionId]),amountMinor:order.amountMinor,currency:order.currency,paidAt:evidence.paidAt});
}
// Persist and consume the fingerprint in the same database transaction as any future
// appointment payment update. This module does not authorize or change live payments.

// Readiness policy only: verification evidence must come from a trusted, server-side
// merchant verification adapter and be persisted against the exact credential revision.
// Never pass client-submitted verification flags to this function.
// Each provider is evaluated separately; neither booking nor staff access depends on it.
export function gatewayActivationState(config,evidence,adapterReady=false){
 if(!config||!providers.has(config.provider)||!identifier(config.merchantId)||!identifier(config.credentialVersion))return 'unconfigured';
 if(config.disabled===true)return 'disabled';
 if(config.environment!=='live')return 'sandbox_only';
 if(adapterReady!==true)return 'integration_unavailable';
 if(!evidence||evidence.environment!=='live'||evidence.provider!==config.provider||evidence.merchantId!==config.merchantId||evidence.credentialVersion!==config.credentialVersion)return 'pending_verification';
 if(evidence.status==='revoked'||evidence.status==='invalid_credentials')return 'verification_failed';
 if(evidence.status!=='verified'||evidence.onlinePaymentsAllowed!==true)return 'pending_verification';
 return 'active';
}

// Server-side verification orchestration. Adapters must be explicitly registered by
// the application, never chosen from a URL or callback supplied by the browser.
// The store's compare-and-set must reject a stale revision or a disabled gateway.
export async function verifyGatewayRevision(provider,{load,adapters,saveIfCurrent}){
 if(!providers.has(provider))throw Error('Unsupported gateway');
 const snapshot=await load(provider);
 if(!snapshot||snapshot.provider!==provider||!identifier(snapshot.merchantId)||!identifier(snapshot.credentialVersion))return {state:'unconfigured'};
 if(snapshot.disabled===true)return {state:'disabled'};
 if(snapshot.environment!=='live')return {state:'sandbox_only'};
 const verify=Object.hasOwn(adapters??{},provider)?adapters[provider]:null;
 // A missing adapter or failed connection must not leave an older active status usable.
 const unavailable=async reason=>{
  const saved=await saveIfCurrent({provider,merchantId:snapshot.merchantId,credentialVersion:snapshot.credentialVersion,state:'pending_verification'});
  return {state:saved===true?reason:'configuration_changed'};
 };
 if(typeof verify!=='function')return unavailable('integration_unavailable');
 let evidence;
 try{evidence=await verify(snapshot)}catch{return unavailable('verification_unavailable')}
 const state=gatewayActivationState(snapshot,evidence,true);
 if(!['active','verification_failed','pending_verification'].includes(state))return {state};
 // Store only normalized non-secret status; no provider response or credentials.
 const saved=await saveIfCurrent({provider,merchantId:snapshot.merchantId,credentialVersion:snapshot.credentialVersion,state});
 return {state:saved===true?state:'configuration_changed'};
}
