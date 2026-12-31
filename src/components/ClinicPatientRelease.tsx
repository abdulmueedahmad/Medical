'use client';
import {useState,useEffect,useRef} from 'react';
type Release={id:string;createdAt:string;expiresAt:string;state:string};
const field='w-full rounded-lg border border-gray-300 bg-white px-3 py-2';
async function call(action:string,data?:object){const r=await fetch('/api/clinic/'+action,{cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to complete request');return d}
export default function ClinicPatientRelease({patientId}:{patientId:string}){
 const [items,setItems]=useState<Release[]>([]),[summary,setSummary]=useState(''),[medicines,setMedicines]=useState(''),[followUp,setFollowUp]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(false),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[open,setOpen]=useState(false);
 const lock=useRef(false);
 async function reload(){const d=await call('patient-portal-releases?patientId='+encodeURIComponent(patientId));setItems(d.items)}
 useEffect(()=>{if(open)reload().catch(e=>setError(e.message))},[open,patientId]);
 async function run(revokeId?:string){
  if(lock.current||!password||(!revokeId&&(!summary.trim()||!confirm)))return;
  lock.current=true;setBusy(true);setError('');setMessage('');setCode('');
  try{const d=await call(revokeId?'patient-portal-revoke':'patient-portal-release',revokeId?{id:revokeId,password}:{patientId,password,summary,medicines,followUp,confirm:'IDENTITY_VERIFIED_AND_CONTENT_APPROVED'});if(revokeId)setMessage('Access revoked.');else{setCode(d.code);setMessage('Access created for seven days. Give the code privately to the verified patient.');setSummary('');setMedicines('');setFollowUp('');setConfirm(false)}await reload()}catch(e){setError(e instanceof Error?e.message:'Request failed')}finally{setPassword('');setBusy(false);lock.current=false}
 }
 return <details className="rounded-xl border bg-white" open={open} onToggle={e=>{setOpen(e.currentTarget.open);if(!e.currentTarget.open){setCode('');setPassword('')}}}><summary className="cursor-pointer p-4 font-semibold text-teal-900">Private patient access · doctor only</summary><div className="space-y-3 border-t p-4"><p className="text-sm">Verify the patient's identity in person or through a trusted clinic process, then enter only the visit information or prescription instructions you have reviewed and intend to release. No entire medical history is shared. Access expires after seven days and can be revoked.</p>
 <label className="block">Approved visit summary<textarea className={field} value={summary} onChange={e=>setSummary(e.target.value)} maxLength={3000} rows={4}/></label>
 <label className="block">Reviewed medicines / instructions (optional)<textarea className={field} value={medicines} onChange={e=>setMedicines(e.target.value)} maxLength={2000} rows={3}/></label>
 <label className="block">Follow-up (optional)<textarea className={field} value={followUp} onChange={e=>setFollowUp(e.target.value)} maxLength={1000} rows={2}/></label>
 <label className="flex items-start gap-2"><input type="checkbox" className="mt-1 size-5" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/><span>I have verified this patient's identity and approve exactly the information entered for private release.</span></label>
 <label className="block">Current doctor password<input className={field} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
 <button type="button" disabled={busy||!confirm||!summary.trim()||!password} onClick={()=>void run()} className="rounded-lg bg-teal-800 px-4 py-3 text-white font-semibold disabled:opacity-50">Issue private access code</button>
 {message&&<p role="status" className="rounded bg-green-50 p-3 text-green-900">{message}</p>}{error&&<p role="alert" className="rounded bg-red-50 p-3 text-red-900">{error}</p>}
 {code&&<div className="rounded-lg border bg-slate-50 p-3 space-y-2"><p className="font-semibold">Private code (shown once)</p><p className="break-all font-mono text-sm select-all">{code}</p><p className="text-sm">Patient opens /patient-portal and chooses Doctor-approved information. Never share the code publicly or in a group chat.</p><button type="button" onClick={()=>setCode('')} className="underline">Hide code</button></div>}
 <h3 className="font-semibold">Recent access grants</h3>{items.length===0?<p className="text-sm">No grants to display.</p>:items.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><span>{new Date(item.createdAt).toLocaleDateString('en-PK',{timeZone:'Asia/Karachi'})} · {item.state}</span>{item.state==='active'&&<button type="button" disabled={busy||!password} className="rounded border px-3 py-2 text-red-800 disabled:opacity-50" onClick={()=>{if(window.confirm('Revoke this access code now? The source clinical record will remain unchanged.'))void run(item.id)}}>Revoke access</button>}</div>)}
 </div></details>
}
