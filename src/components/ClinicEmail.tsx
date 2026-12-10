'use client';
import {useState} from 'react';
const address='drnhm920@gmail.com';
export default function ClinicEmail(){
 const [subject,setSubject]=useState('ENT Clinic Inquiry');
 const [message,setMessage]=useState('');
 const [status,setStatus]=useState('');
 const mailto='mailto:'+address+'?subject='+encodeURIComponent(subject.replace(/[\r\n]/g,' '))+'&body='+encodeURIComponent(message.replace(/\r?\n/g,'\r\n'));
 async function copy(value:string,label:string){
  try{await navigator.clipboard.writeText(value);setStatus(label+' copied.');}
  catch{setStatus('Select and copy the text manually.');}
 }
 return <section className="mx-auto my-8 w-[calc(100%-2rem)] max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm dark:border-slate-600 dark:bg-[#202020] dark:text-slate-100">
 <div><h1 className="text-2xl font-bold">Email Us</h1><p className="mt-2 text-sm">Write your inquiry here, then open your email application to send it to the clinic.</p></div>
 <label className="block text-sm font-medium">To<input readOnly value={address} onFocus={e=>e.currentTarget.select()} className="mt-1 block w-full rounded-lg border border-current bg-transparent p-3"/></label>
 <button type="button" onClick={()=>copy(address,'Email address')} className="rounded-lg border border-current px-4 py-2 text-sm font-semibold">Copy email address</button>
 <label className="block text-sm font-medium">Subject<input value={subject} maxLength={120} onChange={e=>setSubject(e.target.value)} className="mt-1 block w-full rounded-lg border border-current bg-transparent p-3"/></label>
 <label className="block text-sm font-medium">Message<textarea value={message} maxLength={1000} rows={5} onChange={e=>setMessage(e.target.value)} placeholder="Write a general inquiry" className="mt-1 block w-full rounded-lg border border-current bg-transparent p-3"/></label>
 <p className="text-xs">Please do not include private medical records, passwords or payment credentials.</p>
 <a href={mailto} onClick={()=>setStatus('If your email app opens, review the recipient and message, then press Send there.')} className="block rounded-xl bg-[#08736d] px-4 py-3 text-center font-semibold text-white">Open Email Composer</a>
 <button type="button" onClick={()=>copy(message,'Message')} className="w-full rounded-lg border border-current px-4 py-2 text-sm font-semibold">Copy message</button>
 {status&&<p role="status" className="text-sm">{status}</p>}
 <div className="rounded-xl border border-slate-300 p-3 text-sm"><strong>If Gmail opens the inbox instead:</strong><p className="mt-1">Tap Compose in Gmail and paste the clinic email address into To. Paste your message and send it. You can also use your device's regular email app.</p><p className="mt-2">Nothing is sent automatically from this page.</p></div>
 <a href="/patient/contact-us" className="inline-block text-sm underline">Back to Contact Us</a>
 </section>;
}
