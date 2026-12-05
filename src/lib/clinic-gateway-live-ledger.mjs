// Production order persistence only. No public routes, provider calls or activation.
// Invoke only from trusted server-side adapters. Never supply client-submitted evidence.
import {newGatewayOrder,matchGatewayEvidence} from './clinic-gateway-order.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const providerOK=v=>v==='jazzcash'||v==='easypaisa';
export function liveGatewayLedger(sql){
 return {
  async listReview(){
   return sql`SELECT order_id AS "orderId",appointment_id AS "appointmentId",provider,amount_minor AS "amountMinor",currency,paid_at AS "paidAt" FROM public.clinic_gateway_live_orders WHERE requires_review AND state='paid' ORDER BY paid_at DESC,order_id LIMIT 100`;
  },
  async reserve({appointmentId,provider,credentialVersion}){
   if(typeof appointmentId!=='string'||!providerOK(provider)||!uuid(credentialVersion))return {status:'rejected'};
   return sql.begin(async tx=>{
    const [a]=await tx`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${appointmentId} FOR UPDATE`;
    const d=a?.doc;
    if(!d||d.status!=='pending'||d.paymentStatus!=='awaiting_gateway'||d.paymentMethod!==provider||d.paymentAmount!==2000||!Number.isSafeInteger(d.queueNumber)||d.queueNumber<1)return {status:'rejected'};
    // Do not create a second order, even after an ambiguous provider timeout.
    const [prior]=await tx`SELECT order_id FROM public.clinic_gateway_live_orders WHERE appointment_id=${appointmentId}`;
    if(prior)return {status:'already_reserved',orderId:prior.order_id};
    if(d.gatewayOrderId)return {status:'rejected'};
    const [c]=await tx`SELECT merchant_id FROM public.clinic_gateway_live_credentials WHERE provider=${provider} AND credential_version=${credentialVersion} AND is_current AND state='active' FOR SHARE`;
    if(!c)return {status:'gateway_unavailable'};
    const o=newGatewayOrder({appointmentId,provider,merchantId:c.merchant_id,credentialVersion});
    await tx`INSERT INTO public.clinic_gateway_live_orders(order_id,appointment_id,provider,merchant_id,credential_version,amount_minor,currency,created_at) VALUES (${o.orderId},${o.appointmentId},${o.provider},${o.merchantId},${o.credentialVersion},${o.amountMinor},${o.currency},${new Date(o.createdAt)})`;
    await tx`UPDATE public.clinic_items SET doc=doc || ${tx.json({gatewayOrderId:o.orderId,updatedAt:new Date().toISOString()})} WHERE kind='appointments' AND id=${appointmentId}`;
    return {status:'reserved',order:o};
   });
  },
  async settle(orderId,evidence){
   if(!uuid(orderId))return {status:'rejected'};
   try{return await sql.begin(async tx=>{
    const [r]=await tx`SELECT * FROM public.clinic_gateway_live_orders WHERE order_id=${orderId} FOR UPDATE`;
    if(!r||evidence?.credentialVersion!==r.credential_version)return {status:'rejected'};
    const o={orderId:r.order_id,appointmentId:r.appointment_id,provider:r.provider,merchantId:r.merchant_id,credentialVersion:r.credential_version,amountMinor:r.amount_minor,currency:r.currency,createdAt:new Date(r.created_at).getTime(),state:'pending'};
    const match=matchGatewayEvidence(o,evidence);
    if(!match)return {status:'rejected'};
    if(r.state==='paid')return {status:r.transaction_fingerprint===match.transactionFingerprint?'already_paid':'rejected',requiresReview:r.requires_review};
    const [a]=await tx`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${r.appointment_id} FOR UPDATE`;
    const d=a?.doc;
    const valid=Boolean(d&&d.status==='pending'&&d.paymentStatus==='awaiting_gateway'&&d.paymentMethod===r.provider&&d.gatewayOrderId===orderId&&d.paymentAmount===r.amount_minor/100&&Number.isSafeInteger(d.queueNumber)&&d.queueNumber>0);
    // A real payment received after cancellation is still recorded; never reopen the appointment.
    // The requires_review flag must be surfaced by a future staff reconciliation UI.
    await tx`UPDATE public.clinic_gateway_live_orders SET state='paid',paid_at=${new Date(match.paidAt)},transaction_fingerprint=${match.transactionFingerprint},requires_review=${!valid} WHERE order_id=${orderId}`;
    if(valid){
     const changes={paymentStatus:'verified',paymentVerifiedAt:new Date(match.paidAt).toISOString(),gatewayTransactionFingerprint:match.transactionFingerprint,updatedAt:new Date().toISOString()};
     await tx`UPDATE public.clinic_items SET doc=doc || ${tx.json(changes)} WHERE kind='appointments' AND id=${r.appointment_id}`;
     for(const role of ['doctor','admin']){
      const id='gateway-live-paid:'+orderId+':'+role;
      const notice={id,role,event:'payment_verified',queueNumber:d.queueNumber,orderId,state:'pending',createdAt:new Date().toISOString()};
      await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('payment_notification',${id},${tx.json(notice)})`;
     }
    }
    return {status:'paid',requiresReview:!valid,appointmentId:r.appointment_id};
   })}catch(e){if(e?.code==='23505')return {status:'duplicate'};throw e}
  }
 };
}
