// JazzCash sandbox REST mobile-wallet purchase adapter.
// Source: JazzCash v4.2 API References, REST based Mobile Account API.
// Only provider-issued sandbox payer data is allowed in the doctor-only test flow.
// Never collect a PIN/OTP, return secrets to the browser, or automatically retry a purchase.
import {randomBytes} from 'node:crypto';
import {jazzCashHash,inspectJazzCashResponse} from './clinic-jazzcash-signature.mjs';
const endpoint='https://sandbox.jazzcash.com.pk/ApplicationAPI/API/2.0/Purchase/DoMWalletTransaction';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
function pkt(ms){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return p.year+p.month+p.day+p.hour+p.minute+p.second}
export function buildJazzCashSandboxPurchase({merchantId,password,integritySalt,phone,cnic,transactionId,billReference,now=Date.now()}){
 if(!token(merchantId)||!token(transactionId)||!token(billReference)||typeof password!=='string'||!password||password.length>256||typeof integritySalt!=='string'||!integritySalt||integritySalt.length>256||!/^03[0-9]{9}$/.test(phone||'')||!/^\d{6}$/.test(cnic||'')||!Number.isSafeInteger(now))throw Error('Invalid sandbox purchase configuration');
 const fields={pp_Language:'EN',pp_MerchantID:merchantId,pp_SubMerchantID:'',pp_Password:password,pp_TxnRefNo:transactionId,pp_MobileNumber:phone,pp_CNIC:cnic,pp_Amount:'200000',pp_DiscountedAmount:'',pp_TxnCurrency:'PKR',pp_TxnDateTime:pkt(now),pp_BillReference:billReference,pp_Description:'Clinic sandbox test',pp_Version:'1.1',pp_TxnType:'MPAY',pp_TxnExpiryDateTime:pkt(now+15*60*1000)};
 return {...fields,pp_SecureHash:jazzCashHash(fields,integritySalt)};
}
export async function testJazzCashSandboxPurchase(config,fetcher=fetch){
 const transactionId='T'+randomBytes(9).toString('hex'),billReference='B'+randomBytes(9).toString('hex');
 const fields=buildJazzCashSandboxPurchase({...config,transactionId,billReference});
 let r,d;try{r=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(fields),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)return {sandbox:true,status:'provider_error',transactionId};d=await r.json()}catch{return {sandbox:true,status:'unknown_do_not_retry',transactionId}}
 const valid=inspectJazzCashResponse(d,{merchantId:config.merchantId,transactionId,billReference,amountMinor:'200000'},config.integritySalt);
 return {sandbox:true,status:valid?'signed_success_needs_inquiry':'not_verified',transactionId};
}

// Read-only sandbox inquiry request builder, per JazzCash integration guide v4.2 §12.11.
// The guide's legacy HTTP endpoint must never receive credentials.
// The HTTPS endpoint and response semantics must be confirmed by the merchant provider
// before calling it. This helper deliberately performs no network request or activation.
export function buildJazzCashSandboxInquiry({merchantId,password,integritySalt,transactionId}){
 if(!token(merchantId)||!token(transactionId)||typeof password!=='string'||!password||password.length>256||typeof integritySalt!=='string'||!integritySalt||integritySalt.length>256)throw Error('Invalid sandbox inquiry configuration');
 const fields={pp_TxnRefNo:transactionId,pp_MerchantID:merchantId,pp_Password:password,pp_Version:'1.1'};
 return {...fields,pp_SecureHash:jazzCashHash(fields,integritySalt)};
}
