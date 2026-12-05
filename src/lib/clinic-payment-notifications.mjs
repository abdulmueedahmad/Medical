// Server-only notification outbox. Explicit invocation only.
// Acceptance is not delivery. Ambiguous requests are never automatically resent.
import {randomUUID,timingSafeEqual} from 'node:crypto';
export function whatsappPaymentTransport(env=process.env,fetcher=fetch){
 const {CLINIC_WHATSAPP_TOKEN:token,CLINIC_WHATSAPP_PHONE_ID:phoneId,CLINIC_WHATSAPP_API_VERSION:version,CLINIC_WHATSAPP_PAYMENT_VERIFIED_TEMPLATE:template}=env;
 const recipients={doctor:env.CLINIC_DOCTOR_LOGIN_PHONE,admin:env.CLINIC_ADMIN_LOGIN_PHONE};
 const language=env.CLINIC_WHATSAPP_LANGUAGE||'en_US';
 if(env.VERCEL_ENV!=='production'||env.CLINIC_WHATSAPP_ENABLED!=='1'||!token||!/^\d+$/.test(phoneId||'')||!/^v\d+\.\d+$/.test(version||'')||!/^[a-z0-9_]+$/.test(template||'')||!/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(language)||Object.values(recipients).some(v=>!/^\+923\d{9}$/.test(v||''))||recipients.doctor===recipients.admin)return null;
 return async ({role,event,queueNumber})=>{
  if(!Object.hasOwn(recipients,role)||event!=='payment_verified'||!Number.isSafeInteger(queueNumber)||queueNumber<1)return {state:'failed'};
  try{
   const r=await fetcher('https://graph.facebook.com/'+version+'/'+phoneId+'/messages',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:recipients[role].slice(1),type:'template',template:{name:template,language:{code:language},components:[{type:'body',parameters:[{type:'text',text:String(queueNumber)}]}]}})});
   if(!r.ok)return {state:r.status>=500?'unconfirmed':'failed'};
   const value=(await r.json())?.messages?.[0]?.id;
   return typeof value==='string'&&value.length>0&&value.length<=512?{state:'accepted',messageId:value}:{state:'unconfirmed'};
  }catch{return {state:'unconfirmed'}}
 };
}
export function paymentNotificationOutbox(sql){
 return {
  async dispatchOne(deliver){
   if(typeof deliver!=='function')return {state:'not_configured'};
   const claim=randomUUID(),claimedAt=new Date().toISOString();
   const item=await sql.begin(async tx=>{
    // A crashed worker may already have sent a message.
    await tx`UPDATE public.clinic_items SET doc=doc || ${tx.json({state:'unconfirmed',finishedAt:claimedAt})} WHERE kind='payment_notification' AND doc->>'state'='sending' AND (doc->>'claimedAt')::timestamptz < now()-interval '2 minutes'`;
    const [row]=await tx`SELECT id,doc FROM public.clinic_items WHERE kind='payment_notification' AND doc->>'state'='pending' ORDER BY doc->>'createdAt',id LIMIT 1 FOR UPDATE SKIP LOCKED`;
    if(!row)return null;
    await tx`UPDATE public.clinic_items SET doc=doc || ${tx.json({state:'sending',claim,claimedAt})} WHERE kind='payment_notification' AND id=${row.id}`;
    return row;
   });
   if(!item)return {state:'empty'};
   const {role,event,queueNumber}=item.doc;
   let result;
   try{result=await deliver({role,event,queueNumber})}catch{result={state:'unconfirmed'}}
   const messageId=typeof result?.messageId==='string'&&result.messageId.length>0&&result.messageId.length<=512?result.messageId:null;
   const state=result?.state==='accepted'&&messageId?'accepted':result?.state==='failed'?'failed':'unconfirmed';
   const changes={state,finishedAt:new Date().toISOString(),...(state==='accepted'?{messageId}:{})};
   const rows=await sql`UPDATE public.clinic_items SET doc=doc || ${sql.json(changes)} WHERE kind='payment_notification' AND id=${item.id} AND doc->>'state'='sending' AND doc->>'claim'=${claim} RETURNING id`;
   return {state:rows.length===1?state:'claim_lost'};
  }
 };
}

 // Scheduled reconciliation entrypoint. Off by default; no browser access or patient data.
/** @param {Request} request
 * @param {{env?: NodeJS.ProcessEnv, getStore?: () => Promise<any>, makeTransport?: typeof whatsappPaymentTransport}} [options]
 */
export async function runPaymentNotificationCron(request,{env=process.env,getStore,makeTransport=whatsappPaymentTransport}={}){
 const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 const secret=env.CRON_SECRET;
 const header=request.headers.get('authorization')||'';
 const expected=typeof secret==='string'&&secret.length>=32?'Bearer '+secret:'';
 if(!expected||Buffer.byteLength(header)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(header),Buffer.from(expected)))return response({error:'Unauthorized'},401);
 if(env.VERCEL_ENV!=='production'||env.CLINIC_PAYMENT_NOTIFICATION_CRON_ENABLED!=='1')return response({state:'disabled'});
 const deliver=makeTransport(env);
 if(typeof deliver!=='function')return response({state:'not_configured'});
 try{
  if(typeof getStore!=='function')return response({state:'unavailable'},503);
  const db=await getStore();
  if(!db.paymentNotificationOutbox)return response({state:'unavailable'},503);
  const counts={accepted:0,failed:0,unconfirmed:0,claim_lost:0};
  // Bounded execution; the scheduled caller can drain remaining records later.
  for(let i=0;i<4;i++){
   const result=await db.paymentNotificationOutbox.dispatchOne(deliver);
   if(result.state==='empty'||result.state==='not_configured')break;
   if(Object.hasOwn(counts,result.state))counts[result.state]++;
  }
  return response({state:'processed',counts});
 }catch{return response({state:'unavailable'},503)}
}
