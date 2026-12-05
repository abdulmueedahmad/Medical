'use client';
import {useEffect,useState} from 'react';
const providers=[
 {name:'JazzCash',url:'https://www.jazzcash.com.pk/accept-payments/payment-gateway',note:'Apply for the online payment gateway merchant account, complete provider verification, and request production integration credentials.'},
 {name:'Easypaisa',url:'https://merchantportal.easypaisa.com.pk/',note:'Register for Online Payments. Complete business and settlement account verification in the official merchant portal.'},
];
function WalletSandboxSetup(){
 const [saved,setSaved]=useState<{provider:string;updatedAt:string}[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function refresh(){const r=await fetch('/api/clinic/gateway-preview-config',{cache:'no-store'});if(r.ok){const d=await r.json();setSaved(d.providers||[])}}
 useEffect(()=>{void refresh().catch(()=>{})},[]);
 return <form className="border rounded-xl p-4 space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget;const d=new FormData(form);setBusy(true);setMessage('');try{const r=await fetch('/api/clinic/gateway-preview-config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:d.get('provider'),merchantId:d.get('merchantId'),secret:d.get('secret'),extra:d.get('extra'),password:d.get('password'),environment:'sandbox',confirmSandbox:d.get('confirmSandbox')==='on'})});const result=await r.json();if(!r.ok)throw Error(result.error||'Unable to save');setMessage('Sandbox credentials encrypted and saved. Not verified or active.');await refresh()}catch(err){setMessage(err instanceof Error?err.message:'Unable to save')}finally{form.reset();setBusy(false)}}}>
 <h3 className="font-bold">JazzCash / Easypaisa sandbox setup</h3><p className="text-sm text-gray-600">Save or replace sandbox credentials without redeploying. This is storage only, not payment activation. Never enter production keys here.</p>
 {saved.map(p=><p key={p.provider} className="text-sm">{p.provider}: Saved · unverified</p>)}
 <label className="block">Provider<select name="provider" className="block border rounded p-2"><option value="jazzcash">JazzCash</option><option value="easypaisa">Easypaisa</option></select></label>
 <label className="block">Sandbox merchant / store ID<input name="merchantId" required maxLength={160} autoComplete="off" className="block w-full border rounded p-2"/></label>
 <label className="block">Sandbox API secret<input name="secret" required type="password" maxLength={512} autoComplete="new-password" className="block w-full border rounded p-2"/></label>
 <label className="block">Additional sandbox credential (if issued)<input name="extra" type="password" maxLength={512} autoComplete="new-password" className="block w-full border rounded p-2"/></label>
 <label className="block">Current doctor password<input name="password" required type="password" autoComplete="current-password" className="block w-full border rounded p-2"/></label>
 <label className="flex gap-2"><input required type="checkbox" name="confirmSandbox"/>I am using sandbox credentials only.</label>
 <button disabled={busy} className="bg-blue-700 text-white rounded px-4 py-2 disabled:opacity-50">{busy?'Saving…':'Save sandbox configuration'}</button>{message&&<p role="status">{message}</p>}</form>;
}
function JazzCashSandboxCheckout(){
 const [busy,setBusy]=useState(false),[result,setResult]=useState('');
 return <form className="border rounded-xl p-4 space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget;const d=new FormData(form);setBusy(true);setResult('');try{const r=await fetch('/api/clinic/gateway-jazzcash-sandbox-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:d.get('phone'),cnic:d.get('cnic'),password:d.get('password'),confirmSandbox:d.get('confirmSandbox')==='on'})});const v=await r.json();if(!r.ok)throw Error(v.error||'Sandbox checkout failed');setResult('Sandbox result: '+v.status+' · reference '+v.transactionId+'. No live payment activated. If unknown, check inquiry before retrying.')}catch(err){setResult(err instanceof Error?err.message:'Sandbox unavailable')}finally{form.reset();setBusy(false)}}}>
 <h3 className="font-bold">JazzCash sandbox checkout</h3><p className="text-sm text-gray-600">First save JazzCash sandbox merchant ID, merchant password as API secret, and integrity salt as additional credential. Use only test payer values issued by JazzCash. This initiates a test transaction, not a live payment or merchant activation.</p>
 <label className="block">Sandbox mobile number<input name="phone" required pattern="03[0-9]{9}" maxLength={11} autoComplete="off" className="block border rounded p-2 w-full"/></label>
 <label className="block">Sandbox CNIC last six digits<input name="cnic" required pattern="[0-9]{6}" maxLength={6} type="password" autoComplete="off" className="block border rounded p-2 w-full"/></label>
 <label className="block">Current doctor password<input name="password" required type="password" autoComplete="current-password" className="block border rounded p-2 w-full"/></label>
 <label className="flex gap-2"><input type="checkbox" required name="confirmSandbox"/>I confirm these are JazzCash-issued sandbox test values only.</label>
 <button disabled={busy} className="bg-blue-700 text-white rounded px-4 py-2 disabled:opacity-50">{busy?'Testing…':'Run sandbox checkout'}</button>{result&&<p role="status" className="text-sm">{result}</p>}
 </form>;
}
function JazzCashSandboxInquiry(){
 const [busy,setBusy]=useState(false),[result,setResult]=useState('');
 return <form className="border rounded-xl p-4 space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget;const d=new FormData(form);setBusy(true);setResult('');try{const r=await fetch('/api/clinic/gateway-jazzcash-sandbox-inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transactionId:d.get('transactionId'),password:d.get('password'),confirmSandbox:d.get('confirmSandbox')==='on'})});const v=await r.json();if(!r.ok)throw Error(v.error||'Sandbox inquiry failed');setResult('Sandbox status: '+v.status+' · reference '+v.transactionId+'. Not proof of payment or live activation.')}catch(err){setResult(err instanceof Error?err.message:'Sandbox inquiry unavailable')}finally{form.reset();setBusy(false)}}}>
 <h3 className="font-bold">JazzCash sandbox status inquiry</h3><p className="text-sm text-gray-600">Check the reference from a clinic sandbox checkout before considering another test. This is read-only and cannot approve any appointment or payment.</p>
 <label className="block">Sandbox transaction reference<input name="transactionId" required pattern="T[a-f0-9]{18}" maxLength={19} autoComplete="off" className="block border rounded p-2 w-full"/></label>
 <label className="block">Current doctor password<input name="password" required type="password" autoComplete="current-password" className="block border rounded p-2 w-full"/></label>
 <label className="flex gap-2"><input type="checkbox" required name="confirmSandbox"/>I confirm this is a sandbox transaction only.</label>
 <button disabled={busy} className="bg-blue-700 text-white rounded px-4 py-2 disabled:opacity-50">{busy?'Checking…':'Check sandbox transaction'}</button>{result&&<p role="status" className="text-sm">{result}</p>}
 </form>;
}
export default function PaymentGatewayManagement(){
 return <section className="bg-white rounded-xl border p-5 space-y-5">
 <div><h2 className="text-2xl font-bold">Payment gateway management</h2><p className="mt-2 text-gray-600">Doctor-only setup. Complete identity and business verification on the provider's official website. No identity documents, wallet PINs or OTPs are collected by the clinic.</p></div>
 <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">Automatic online payments: not active. Merchant setup and provider verification are required. Existing manual transfer verification is unchanged. Sandbox credentials cannot activate live payments.</p>
 <div className="grid gap-4 sm:grid-cols-2">{providers.map(p=><article key={p.name} className="border rounded-xl p-4 space-y-3"><h3 className="font-bold text-lg">{p.name}</h3><p className="text-sm text-gray-700">{p.note}</p><a className="inline-block underline text-blue-700 font-semibold" href={p.url} target="_blank" rel="noopener noreferrer">Open official merchant portal</a><p className="text-xs text-gray-600">Approval and rejection status: check provider portal.</p></article>)}</div>
 <WalletSandboxSetup/>
 <JazzCashSandboxCheckout/>
 <JazzCashSandboxInquiry/>
 </section>;
}
