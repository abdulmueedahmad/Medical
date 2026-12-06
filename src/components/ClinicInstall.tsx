'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
type InstallEvent=Event & {prompt:()=>Promise<unknown>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
type InstallWindow=Window & {__clinicInstallEvent?:InstallEvent|null};
type Platform='android'|'apple'|'desktop'|'other';
const guides=[
 {id:'android',title:'Android & Samsung',text:'Open in Google Chrome or Samsung Internet. In Chrome, tap the three-dot menu, then Install app or Add to Home screen, and confirm. In Samsung Internet, use the menu, then Add page to or the install icon, and choose Home screen or Install.'},
 {id:'apple',title:'iPhone & iPad',text:'Open in Safari. Tap Share (on some iPads, View More), then Add to Home Screen. If Open as Web App is shown, turn it on, then tap Add.'},
 {id:'desktop',title:'Windows & Mac',text:'In Chrome or Edge, use the install icon in the address bar or the browser menu. On supported Mac versions, Safari offers File > Add to Dock.'}
] as const;
export default function ClinicInstall(){
 const path=usePathname(),deferred=useRef<InstallEvent|null>(null);
 const [ready,setReady]=useState(false),[installed,setInstalled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[platform,setPlatform]=useState<Platform>('other'),[embedded,setEmbedded]=useState(false);
 useEffect(()=>{
  const w=window as InstallWindow,ua=navigator.userAgent;
  setPlatform(/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'apple':/Android/i.test(ua)?'android':/Windows|Macintosh|Linux/i.test(ua)?'desktop':'other');
  setEmbedded(/FBAN|FBAV|Instagram|WhatsApp|; wv\)|WebView|ChatGPT/i.test(ua));
  const display=window.matchMedia('(display-mode: standalone)');
  const sync=()=>setInstalled(display.matches||Boolean((navigator as Navigator & {standalone?:boolean}).standalone));
  sync();
  const available=(event:Event)=>{const e=event as InstallEvent;if(typeof e.prompt!=='function')return;e.preventDefault();w.__clinicInstallEvent=e;deferred.current=e;setReady(true);};
  if(w.__clinicInstallEvent&&typeof w.__clinicInstallEvent.prompt==='function'){deferred.current=w.__clinicInstallEvent;setReady(true);}
  const done=()=>{w.__clinicInstallEvent=null;deferred.current=null;setReady(false);setInstalled(true);setMessage('App installed successfully.');};
  window.addEventListener('beforeinstallprompt',available);
  window.addEventListener('appinstalled',done);
  display.addEventListener?.('change',sync);
  return ()=>{window.removeEventListener('beforeinstallprompt',available);window.removeEventListener('appinstalled',done);display.removeEventListener?.('change',sync);};
 },[]);
 async function install(){
  const w=window as InstallWindow,event=deferred.current||w.__clinicInstallEvent;
  if(!event){setMessage('Use the installation steps for your device below.');return;}
  w.__clinicInstallEvent=null;deferred.current=null;setReady(false);setBusy(true);
  try{await event.prompt();const choice=await event.userChoice;setMessage(choice.outcome==='accepted'?'Installation accepted. Check your Home Screen or app drawer.':'Installation cancelled. You can try from the browser menu.');}
  catch{setMessage('Use your browser menu to install the app.');}
  finally{setBusy(false);}
 }
 async function copyLink(){
  try{await navigator.clipboard.writeText('https://www.drsharifentclinic.com/install');setMessage('Link copied. Paste it into Chrome, Samsung Internet or Safari.');}
  catch{setMessage('Copy the installation link displayed below, then open it in your regular browser.');}
 }
 if(/^\/(staff|admin|doctor)(\/|$)/.test(path))return null;
 if(path!=='/install')return installed?null:<div className="bg-[#edf6fa] px-4 py-2 text-center text-sm"><a href="/install" className="font-semibold text-[#123d59] underline">Install ENT Clinic App</a></div>;
 const ordered=[...guides].sort((a,b)=>Number(b.id===platform)-Number(a.id===platform));
 return <section className="mx-auto my-8 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-900 shadow-sm dark:border-slate-600 dark:bg-[#202020] dark:text-slate-100">
 {/* eslint-disable-next-line @next/next/no-img-element */}
 <img src="/clinic-brand-icon-v2-192.png" onError={e=>{if(!e.currentTarget.src.endsWith('/assets/logo.jpg'))e.currentTarget.src='/assets/logo.jpg';}} alt="Dr Sharif Shahid ENT Clinic official logo" width={112} height={112} className="mx-auto rounded-xl"/>
 <h1 className="mt-4 text-2xl font-bold">Install ENT Clinic</h1>
 <p className="mt-2 text-sm">For Android, Samsung, iPhone, iPad and supported computers.</p>
 {installed?<p className="mt-4 font-semibold">You are using the installed app.</p>:ready?<button type="button" disabled={busy} onClick={install} className="mt-5 w-full rounded-xl bg-[#08736d] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy?'Opening install prompt…':'Install App'}</button>:<p className="mt-4 rounded-lg bg-[#edf6fa] p-3 text-sm text-[#123d59]">Use your device's installation instructions below. {embedded?'Open this link in your regular browser first.':''}</p>}
 {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
 <div className="mt-5 space-y-3 text-left text-sm">{ordered.map(g=><details key={g.id} open={g.id===platform||platform==='other'} className="rounded-xl border border-slate-300 p-3"><summary className="cursor-pointer font-semibold">{g.title}</summary><p className="mt-2 leading-relaxed">{g.text}</p></details>)}</div>
 <button type="button" onClick={copyLink} className="mt-4 w-full rounded-lg border border-current px-3 py-2 font-semibold">Copy installation link</button>
 <input readOnly aria-label="Installation link" value="https://www.drsharifentclinic.com/install" onFocus={e=>e.currentTarget.select()} className="mt-2 w-full rounded border bg-transparent p-2 text-xs"/>
 <p className="mt-4 text-xs">If opened inside a messaging or social app, use its menu to open in your regular browser. If already installed, a second installation may be unavailable. Never clear app storage or uninstall while offline clinic records remain unsynced.</p>
 <a href="/" className="mt-5 inline-block underline">Continue to website</a></section>;
}
