// JazzCash v3.9 documented HMAC format, ASCII-only inputs.
// Offline validation helper. No network calls or payment state mutations.
import {createHmac,timingSafeEqual} from 'node:crypto';
const ascii=value=>typeof value==='string'&&/^[\x20-\x7e]+$/.test(value)&&!value.includes('&');
export function jazzCashHash(fields,secret){
 if(!ascii(secret))throw Error('Invalid shared secret');
 const names=Object.keys(fields).filter(k=>/^pp/i.test(k)&&k.toLowerCase()!=='pp_securehash').sort();
 const values=names.filter(k=>fields[k]!=='').map(k=>{if(!ascii(fields[k]))throw Error('Invalid payment field');return fields[k]});
 if(!values.length)throw Error('Missing payment fields');
 return createHmac('sha256',secret).update([secret,...values].join('&'),'utf8').digest('hex');
}
export function inspectJazzCashResponse(fields,expected,secret){
 // A matching signed response is only a prerequisite, not final settlement proof.
 try{
  if(!fields||!expected||!/^[a-f0-9]{64}$/i.test(fields.pp_SecureHash||''))return false;
  if(Object.keys(fields).some(k=>k.toLowerCase()==='pp_securehash'&&k!=='pp_SecureHash'))return false;
  if(!timingSafeEqual(Buffer.from(fields.pp_SecureHash,'hex'),Buffer.from(jazzCashHash(fields,secret),'hex')))return false;
  if(!ascii(expected.merchantId)||!ascii(expected.transactionId)||!ascii(expected.billReference)||!/^\d+$/.test(expected.amountMinor||''))return false;
  return fields.pp_MerchantID===expected.merchantId&&fields.pp_TxnRefNo===expected.transactionId&&fields.pp_BillReference===expected.billReference&&fields.pp_Amount===expected.amountMinor&&fields.pp_TxnCurrency==='PKR'&&fields.pp_ResponseCode==='000';
 }catch{return false}
}
