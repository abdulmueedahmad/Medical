// Only explicitly reviewed production adapters may be registered here.
 // A public sandbox guide or a successful test payment is not merchant capability evidence.
import {verifyGatewayRevision} from './clinic-gateway-order.mjs';
const productionVerificationAdapters=Object.freeze({});
export async function verifyStoredLiveGateway(provider,store,{env=process.env,adapters=productionVerificationAdapters,expectedRevision}={}){
 const current=await store.loadCurrent(provider,env);
 if(expectedRevision&&current?.credentialVersion!==expectedRevision)return {state:'configuration_changed'};
 return verifyGatewayRevision(provider,{load:async()=>current,adapters,saveIfCurrent:value=>store.saveVerificationIfCurrent(value)});
}
export function liveVerificationSupported(provider){
 return Object.hasOwn(productionVerificationAdapters,provider)&&typeof productionVerificationAdapters[provider]==='function';
}
