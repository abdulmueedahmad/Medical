// Preview-only ledger. Only invoke settlement from a trusted, independently verified
// provider adapter. Never expose these operations to arbitrary HTTP request bodies.
import {newGatewayOrder,matchGatewayEvidence} from './clinic-gateway-order.mjs';
export function previewGatewayLedger(sql){
 return {
  async create(input){
   const o=newGatewayOrder(input);
   await sql`INSERT INTO public.clinic_gateway_preview_orders(order_id,appointment_id,provider,merchant_id,credential_version,amount_minor,currency,created_at,state) VALUES (${o.orderId},${o.appointmentId},${o.provider},${o.merchantId},${o.credentialVersion},${o.amountMinor},${o.currency},${new Date(o.createdAt)},'pending')`;
   return o;
  },
  async consume(orderId,evidence){
   if(typeof orderId!=='string'||!/^[0-9a-f-]{36}$/i.test(orderId))return {status:'rejected'};
   try{return await sql.begin(async tx=>{
    const [r]=await tx`SELECT * FROM public.clinic_gateway_preview_orders WHERE order_id=${orderId} FOR UPDATE`;
    if(!r)return {status:'rejected'};
    const order={orderId:r.order_id,appointmentId:r.appointment_id,provider:r.provider,merchantId:r.merchant_id,credentialVersion:r.credential_version,amountMinor:r.amount_minor,currency:r.currency,createdAt:new Date(r.created_at).getTime(),state:'pending'};
    const match=matchGatewayEvidence(order,evidence);
    if(!match)return {status:'rejected'};
    if(r.state==='paid')return {status:r.transaction_fingerprint===match.transactionFingerprint?'already_paid':'rejected'};
    if(r.state!=='pending')return {status:'rejected'};
    await tx`UPDATE public.clinic_gateway_preview_orders SET state='paid',paid_at=${new Date(match.paidAt)},transaction_fingerprint=${match.transactionFingerprint} WHERE order_id=${orderId} AND state='pending'`;
    return {status:'paid',appointmentId:match.appointmentId};
   })}catch(e){if(e?.code==='23505')return {status:'duplicate'};throw e}
  }
 };
}
