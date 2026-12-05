import {randomUUID} from 'node:crypto';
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
  async consume(orderId,evidence,{settleAppointment=false}={}){
   if(typeof orderId!=='string'||!/^[0-9a-f-]{36}$/i.test(orderId))return {status:'rejected'};
   try{return await sql.begin(async tx=>{
    const [r]=await tx`SELECT * FROM public.clinic_gateway_preview_orders WHERE order_id=${orderId} FOR UPDATE`;
    if(!r)return {status:'rejected'};
    const order={orderId:r.order_id,appointmentId:r.appointment_id,provider:r.provider,merchantId:r.merchant_id,credentialVersion:r.credential_version,amountMinor:r.amount_minor,currency:r.currency,createdAt:new Date(r.created_at).getTime(),state:'pending'};
    const match=matchGatewayEvidence(order,evidence);
    if(!match)return {status:'rejected'};
    if(r.state==='paid')return {status:r.transaction_fingerprint===match.transactionFingerprint?'already_paid':'rejected'};
    if(r.state!=='pending')return {status:'rejected'};
    // Only trusted server code may request settlement of a preview appointment.
    // The legacy sandbox ledger-only flow remains unchanged.
    if(settleAppointment){
     const [appointment]=await tx`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${r.appointment_id} FOR UPDATE`;
     const d=appointment?.doc;
     if(!d||d.status!=='pending'||d.paymentStatus!=='awaiting_gateway'||d.paymentMethod!==r.provider||d.gatewayOrderId!==orderId||d.paymentAmount!==r.amount_minor/100)return {status:'rejected'};
     const paidAt=new Date(match.paidAt).toISOString();
     const changes={paymentStatus:'verified',paymentVerifiedAt:paidAt,updatedAt:new Date().toISOString(),gatewayTransactionFingerprint:match.transactionFingerprint};
     await tx`UPDATE public.clinic_items SET doc=doc || ${tx.json(changes)} WHERE kind='appointments' AND id=${r.appointment_id}`;
     for(const role of ['doctor','admin']){
      const notificationId='gateway-paid:'+orderId+':'+role;
      const notification={id:notificationId,role,event:'payment_verified',queueNumber:d.queueNumber,orderId,state:'pending',createdAt:new Date().toISOString()};
      await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('payment_notification',${notificationId},${tx.json(notification)})`;
     }
    }

    await tx`UPDATE public.clinic_gateway_preview_orders SET state='paid',paid_at=${new Date(match.paidAt)},transaction_fingerprint=${match.transactionFingerprint} WHERE order_id=${orderId} AND state='pending'`;
    return {status:'paid',appointmentId:match.appointmentId};
   })}catch(e){if(e?.code==='23505')return {status:'duplicate'};throw e}
  }
 };
}

 // Synthetic preview only. 'active' is a rehearsal status, never live readiness.
export function previewGatewayRevisions(sql){
 return {
  async replace({provider,merchantId,encryptedCredentials}){
   const revision=randomUUID();
   await sql`INSERT INTO public.clinic_gateway_preview_revisions(provider,merchant_id,credential_version,encrypted_credentials) VALUES (${provider},${merchantId},${revision},${encryptedCredentials}) ON CONFLICT(provider) DO UPDATE SET merchant_id=EXCLUDED.merchant_id,credential_version=EXCLUDED.credential_version,encrypted_credentials=EXCLUDED.encrypted_credentials,state='pending_verification',updated_at=now()`;
   return revision;
  },
  async status(provider){
   const [r]=await sql`SELECT provider,merchant_id AS "merchantId",credential_version AS "credentialVersion",disabled,state FROM public.clinic_gateway_preview_revisions WHERE provider=${provider}`;
   return r??null;
  },
  async saveIfCurrent({provider,merchantId,credentialVersion,state}){
   if(!['active','pending_verification','verification_failed'].includes(state))return false;
   const rows=await sql`UPDATE public.clinic_gateway_preview_revisions SET state=${state},updated_at=now() WHERE provider=${provider} AND merchant_id=${merchantId} AND credential_version=${credentialVersion} AND NOT disabled RETURNING provider`;
   return rows.length===1;
  }
 };
}
