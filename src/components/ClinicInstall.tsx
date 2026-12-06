'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
type InstallEvent=Event & {prompt:()=>Promise<unknown>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
export default function ClinicInstall(){
 const path=usePathname();
 const deferred=useRef<InstallEvent|null>(null);
 const [ready,setReady]=useState(false),[installed,setInstalled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||Boolean((navigator as Navigator & {standalone?:boolean}).standalone);
  setInstalled(standalone());
  const available=(event:Event)=>{const e=event as InstallEvent;if(typeof e.prompt!=='function')return;deferred.current=e;setReady(true);};
  const done=()=>{deferred.current=null;setReady(false);setInstalled(true);setMessage('App installed successfully.');};
  window.addEventListener('beforeinstallprompt',available);
  window.addEventListener('appinstalled',done);
  return ()=>{window.removeEventListener('beforeinstallprompt',available);window.removeEventListener('appinstalled',done);};
 },[]);
 async function install(){
  const event=deferred.current;
  if(!event){setMessage('Open this page in Chrome or Samsung Internet. Use the browser menu and choose Install app. If already installed, open the existing app.');return;}
  deferred.current=null;setReady(false);setBusy(true);
  try{await event.prompt();const choice=await event.userChoice;setMessage(choice.outcome==='accepted'?'Installation accepted. Check your app drawer for ENT Clinic.':'Installation cancelled. You can use the browser menu to try again.');}
  catch{setMessage('Install prompt unavailable. Use your browser menu to install the app.');}
  finally{setBusy(false);}
 }
 if(/^\/(staff|admin|doctor)(\/|$)/.test(path))return null;
 if(path!=='/install')return installed?null:<div className="bg-[#edf6fa] px-4 py-2 text-center text-sm"><a href="/install" className="font-semibold text-[#123d59] underline">Install ENT Clinic App</a></div>;
 return <section className="mx-auto my-8 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-sm">
 {/* eslint-disable-next-line @next/next/no-img-element */}
 <img src="/clinic-brand-icon-v2-192.png" alt="Dr Sharif Shahid ENT Clinic official logo" width={112} height={112} className="mx-auto rounded-xl"/>
 <h1 className="mt-4 text-2xl font-bold">Install ENT Clinic</h1>
 <p className="mt-2 text-sm text-slate-600">Open the clinic from your phone's app drawer, without the browser address bar.</p>
 {installed?<p className="mt-4 font-semibold text-green-800">You are using the installed app.</p>:<button type="button" disabled={busy} onClick={install} className="mt-5 w-full rounded-xl bg-[#08736d] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy?'Opening install prompt…':ready?'Install App':'Install App / Instructions'}</button>}
 {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
 <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm"><p><strong>Android:</strong> Open in Google Chrome or Samsung Internet, then choose Install app from the browser menu if the prompt does not appear.</p><p><strong>iPhone:</strong> Open in Safari, tap Share, then Add to Home Screen.</p><p>If ENT Clinic is already installed, the browser may not offer a second installation. The old icon may take time to refresh. Do not uninstall or clear storage if there are unsynced offline clinic records.</p></div>
 <a href="/" className="mt-5 inline-block text-[#08736d] underline">Continue to website</a></section>;
}
