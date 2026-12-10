'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {answerChat,cleanClinicAnswer} from '@/lib/clinic-chat.mjs';
import {publicClinicQuestion} from '@/lib/clinic-chat-public.mjs';
export default function ClinicChat(){const path=usePathname();const [open,setOpen]=useState(false),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[useAI,setUseAI]=useState(false),[messages,setMessages]=useState<{who:string;message:string}[]>([{who:'Assistant',message:'Hello! Ask about the clinic, appointments or general ENT information.'}]);
const log=useRef<HTMLDivElement>(null);
useEffect(()=>{if(open&&log.current)log.current.scrollTop=log.current.scrollHeight},[messages,open]);
if(/^\/(staff|admin|doctor|install|contact-email)(\/|$)/.test(path))return null;
async function send(e:React.FormEvent){e.preventDefault();const q=input.trim();if(!q||busy)return;setInput('');setBusy(true);setMessages(m=>[...m.slice(-38),{who:'You',message:q}]);try{
 let d=answerChat(q);
 const publicQuestion=publicClinicQuestion(q);
 if(useAI&&publicQuestion){
  try{const response=await fetch('/api/clinic/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:publicQuestion,consent:true}),cache:'no-store',signal:AbortSignal.timeout(6500)});
   if(response.ok){const result=await response.json();if(typeof result.answer==='string')d=result;}
  }catch{/* Local FAQ remains available even if the server or AI is unavailable. */}
 }
 setMessages(m=>[...m,{who:'Assistant',message:cleanClinicAnswer(d.answer)}]);
 }catch{setMessages(m=>[...m,{who:'Assistant',message:'Please call 0335 6372826 for assistance.'}]);}finally{setBusy(false)}}
return <aside className="clinic-chat fixed z-50"><button onClick={()=>setOpen(!open)} aria-expanded={open} className="rounded-full shadow-lg bg-blue-600 text-white font-semibold px-5 py-3">{open?'Close assistant':'Clinic Assistant'}</button>{open&&<section className="clinic-chat-panel absolute bottom-16 right-0 w-[min(380px,calc(100vw-40px))] rounded-2xl border bg-white text-gray-900 shadow-2xl overflow-hidden"><div className="bg-blue-600 text-white p-4 font-semibold">Clinic Assistant</div><div ref={log} role="log" aria-live="polite" className="clinic-chat-log h-60 overflow-y-auto p-4 space-y-3">{messages.map((m,i)=><div key={i} className={'rounded-xl p-3 text-sm '+(m.who==='You'?'bg-blue-100':'bg-gray-100')}><strong>{m.who}</strong><p className="whitespace-pre-wrap break-words">{m.message}</p></div>)}</div><form onSubmit={send} className="p-3 space-y-2"><input value={input} onChange={e=>setInput(e.target.value)} maxLength={1000} required placeholder="Ask a general question" className="w-full rounded-lg border p-3"/><label className="flex gap-2 text-xs text-gray-700"><input type="checkbox" checked={useAI} onChange={e=>setUseAI(e.target.checked)} disabled={busy}/>Use optional AI for general clinic questions. Approved public words may be processed by an external AI provider.</label><p className="text-xs text-gray-600">Do not enter personal details or medical records. Educational only; not diagnosis or emergency care.</p><button disabled={busy} className="bg-blue-600 text-white rounded-lg px-4 py-2">{busy?'Thinking…':'Send'}</button> <a className="text-blue-700 text-sm underline" href="/patient/book-appointment">Book appointment</a></form></section>}</aside>}
