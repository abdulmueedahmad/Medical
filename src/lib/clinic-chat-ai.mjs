// Server-only AI intent routing for public clinic logistics.
// No patient records, diagnosis, payment secrets, raw model text, or model tools.
import {answerChat} from './clinic-chat.mjs';
const topics=Object.freeze({hours:'clinic hours',location:'clinic address',fees:'consultation fee',booking:'book appointment',contact:'clinic contact number',doctor:'who is doctor',services:'which operations'});
// Strict vocabulary: unknown words, numbers, names and clinical symptoms stay local.
import {publicClinicQuestion} from './clinic-chat-public.mjs';
const endpoint='https://ai-gateway.vercel.sh/v1/chat/completions';
export async function answerClinicWithAI(message,consent=false,{env=process.env,fetcher=fetch}={}){
 const local=answerChat(message);
 if(consent!==true||env.CLINIC_AI_ENABLED!=='1')return local;
 const question=publicClinicQuestion(message);
 const token=env.AI_GATEWAY_API_KEY||env.VERCEL_OIDC_TOKEN;
 if(!question||!token)return local;
 try{
  const result=await fetcher(endpoint,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4500),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({
   model:'openai/gpt-4.1-mini',temperature:0,max_tokens:12,stream:false,
   messages:[{role:'system',content:'Classify a public clinic logistics question. Return exactly one of: hours, location, fees, booking, contact, doctor, services, unknown. If ambiguous, multiple intents, clinical, private or outside scope, return unknown. Do not answer the question.'},{role:'user',content:question}]
  })});
  if(!result.ok)return local;
  const data=await result.json();
  const label=data?.choices?.[0]?.message?.content;
  if(typeof label!=='string'||!Object.hasOwn(topics,label.trim()))return local;
  // Preserve a recognized local answer. AI fills only previously unrecognized public intents.
  if(!/^(I can help with clinic details|Main clinic aur ENT ke bare)/.test(local.answer))return local;
  return {...answerChat(topics[label.trim()]),mode:'ai'};
 }catch{return local}
}
