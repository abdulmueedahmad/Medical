// Sandbox transaction inquiry. Does not change booking state or authorize live payments.
// API contract: JazzCash v3.9 API References, Transaction Status Inquiry.
// The Retrieve endpoint must be confirmed with the merchant's integration pack before production.
import {jazzCashHash} from './clinic-jazzcash-signature.mjs';
const endpoint='https://sandbox.jazzcash.com.pk/ApplicationAPI/API/Payment/DoTransaction/Retrieve';
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
export function buildJazzCashInquiry({merchantId,password,integritySalt,transactionId}){
 if(!identifier(merchantId)||!identifier(transactionId)||typeof password!=='string'||!password||password.length>256||typeof integritySalt!=='string'||!integritySalt||integritySalt.length>256)throw Error('Invalid sandbox inquiry configuration');
 const request={pp_TxnRefNo:transactionId,pp_MerchantID:merchantId,pp_Password:password,pp_Version:'1.1'};
 return {...request,pp_SecureHash:jazzCashHash(request,integritySalt)};
}
export async function inquireJazzCashSandbox(config,fetcher=fetch){
 const body=buildJazzCashInquiry(config);
 const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Sandbox inquiry unavailable');
 const data=await response.json();
 if(!data||typeof data.status!=='string'||data.status.length>80)throw Error('Unexpected sandbox inquiry response');
 // Do not expose provider messages, raw responses, credentials, or assume a final payment.
 return {status:data.status.replace(/[^A-Za-z0-9 _-]/g,'').slice(0,80),settlementDatePresent:typeof data.settlementDate==='string'&&data.settlementDate.length>0,verifiedPayment:false,sandbox:true};
}
