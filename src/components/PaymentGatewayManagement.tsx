'use client';
import {useEffect,useState} from 'react';
const providers=[
 {name:'JazzCash',url:'https://www.jazzcash.com.pk/accept-payments/payment-gateway',note:'Apply for the online payment gateway merchant account, complete provider verification, and request production integration credentials.'},
 {name:'Easypaisa',url:'https://merchantportal.easypaisa.com.pk/',note:'Register for Online Payments. Complete business and settlement account verification in the official merchant portal.'},
 {name:'Safepay',url:'https://getsafepay.com.pk/signup',note:'Create a sandbox account first. Submit your KYC and merchant agreement for production approval. Request the payment methods you need.'},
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
export default function PaymentGatewayManagement(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[checkout,setCheckout]=useState('');
 return <section className="bg-white rounded-xl border p-5 space-y-5">
 <div><h2 className="text-2xl font-bold">Payment gateway management</h2><p className="mt-2 text-gray-600">Doctor-only setup. Complete identity and business verification on the provider's official website. No identity documents, wallet PINs or OTPs are collected by the clinic.</p></div>
 <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">Setup preview: automatic live payments are not enabled. Existing manual transfer verification is unchanged. A sandbox test is not proof of merchant approval.</p>
 <div className="grid gap-4 sm:grid-cols-3">{providers.map(p=><article key={p.name} className="border rounded-xl p-4 space-y-3"><h3 className="font-bold text-lg">{p.name}</h3><p className="text-sm text-gray-700">{p.note}</p><a className="inline-block underline text-blue-700 font-semibold" href={p.url} target="_blank" rel="noopener noreferrer">Open official merchant portal</a><p className="text-xs text-gray-600">Approval and rejection status: check provider portal.</p></article>)}</div>
 <WalletSandboxSetup/>
 <form className="border rounded-xl p-4 space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget;const data=new FormData(form);setBusy(true);setMessage('');setCheckout('');try{const r=await fetch('/api/clinic/gateway-sandbox-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({publicKey:String(data.get('publicKey')||''),secretKey:String(data.get('secretKey')||'')})});const result=await r.json();if(!r.ok)throw Error(result.error||'Connection test failed');const url=new URL(result.checkoutUrl);if(url.origin!=='https://sandbox.api.getsafepay.com'||url.pathname!=='/checkout/pay'||result.sandbox!==true)throw Error('Unexpected test link');setCheckout(url.toString());setMessage('Sandbox connection accepted. Open the test checkout to continue. No live money is involved.');}catch(e){setMessage(e instanceof Error?e.message:'Connection test failed')}finally{form.reset();setBusy(false)}}}>
 <h3 className="font-bold">Safepay sandbox connection test</h3><p className="text-sm text-gray-600">Use sandbox keys only. They are sent to Safepay over the server connection and are not saved. This does not enable live payments.</p>
 <label className="block text-sm font-medium">Sandbox public API key<input required name="publicKey" autoComplete="off" maxLength={80} className="mt-1 w-full border rounded-lg p-2"/></label>
 <label className="block text-sm font-medium">Sandbox secret key<input required name="secretKey" type="password" autoComplete="new-password" maxLength={256} className="mt-1 w-full border rounded-lg p-2"/></label>
 <button disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-white disabled:opacity-50">{busy?'Testing sandbox…':'Test sandbox connection'}</button>
 {message&&<p role="status" className="text-sm">{message}</p>}{checkout&&<a className="block underline text-blue-700" href={checkout} target="_blank" rel="noopener noreferrer">Open sandbox checkout (PKR 2,000 test only)</a>}
 </form></section>;
}
