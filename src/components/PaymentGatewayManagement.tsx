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
function LiveMerchantSetup(){
 const [enabled,setEnabled]=useState(false),[provider,setProvider]=useState('jazzcash'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [saved,setSaved]=useState<{provider:string;state:string;credentialVersion:string}[]>([]);
 async function refresh(){const r=await fetch('/api/clinic/gateway-live-config',{cache:'no-store'});if(r.ok){const data=await r.json();setEnabled(data.enabled===true);setSaved(data.providers||[])}}
 useEffect(()=>{void refresh().catch(()=>{})},[]);
 if(!enabled)return null;
 return <form className="border rounded-xl p-4 space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;const f=e.currentTarget;const data=new FormData(f);const submitter=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;const action=submitter?.value==='disable'?'disable':submitter?.value==='verify'?'verify':'save';setBusy(true);setMessage('');try{const r=await fetch('/api/clinic/gateway-live-config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,provider,merchantId:data.get('merchantId'),secret:data.get('secret'),extra:data.get('extra'),username:data.get('username'),accountNum:data.get('accountNum'),password:data.get('password'),confirmLive:data.get('confirmLive')==='on'})});const v=await r.json();if(!r.ok)throw Error(v.error||'Unable to update gateway');setMessage(action==='disable'?'Gateway disabled.':v.verificationState==='active'?'Provider credentials verified. Checkout availability is checked separately.':v.verificationState==='integration_unavailable'?'Provider verification integration is unavailable. Online payments are not activated.':v.verificationState==='configuration_changed'?'Configuration changed. Refresh and verify again.':v.verificationState==='verification_failed'?'Provider verification failed. Check your merchant credentials.':'Provider verification pending. Online payments are not activated.');await refresh()}catch(err){setMessage(err instanceof Error?err.message:'Unable to update gateway')}finally{f.reset();setBusy(false)}}}>
 <h3 className="font-bold">Live merchant setup</h3><p className="text-sm text-gray-600">Use credentials issued for the clinic's approved merchant account, not a personal wallet PIN or OTP. Saving keys does not activate online payments until the provider integration verifies them. Both providers can be configured independently. Availability requires verified production integration for the selected provider.</p>
 {saved.map(p=><p key={p.provider} className="text-sm">{p.provider}: {p.state.replaceAll('_',' ')}</p>)}
 <label className="block">Provider<select value={provider} onChange={e=>setProvider(e.target.value)} className="block border rounded p-2"><option value="jazzcash">JazzCash</option><option value="easypaisa">Easypaisa</option></select></label>
 <label className="block">{provider==='jazzcash'?'Merchant ID':'Store ID'}<input name="merchantId" maxLength={100} autoComplete="off" className="block border rounded p-2 w-full"/></label>
 {provider==='easypaisa'&&<><label className="block">API username<input name="username" autoComplete="off" maxLength={200} className="block border rounded p-2 w-full"/></label><label className="block">Merchant account number<input name="accountNum" autoComplete="off" maxLength={30} className="block border rounded p-2 w-full"/></label></>}
 <label className="block">Provider API password / secret<input name="secret" type="password" autoComplete="new-password" maxLength={512} className="block border rounded p-2 w-full"/></label>
 {provider==='jazzcash'&&<label className="block">Integrity salt<input name="extra" type="password" autoComplete="new-password" maxLength={512} className="block border rounded p-2 w-full"/></label>}
 <label className="block">Current doctor password<input required name="password" type="password" autoComplete="current-password" className="block border rounded p-2 w-full"/></label>
 <label className="flex gap-2"><input name="confirmLive" type="checkbox"/>I confirm these are provider-issued live merchant API credentials.</label>
 <div className="flex gap-2 flex-wrap"><button value="save" disabled={busy} className="bg-blue-700 text-white rounded px-4 py-2">Save live configuration</button><button value="verify" disabled={busy} className="border rounded px-4 py-2">Verify saved configuration</button><button value="disable" disabled={busy} className="border rounded px-4 py-2">Disable selected gateway</button></div>
 {message&&<p role="status">{message}</p>}
 </form>;
}
function EmergencyPaymentStop(){
 const [paused,setPaused]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;fetch('/api/clinic/payment-emergency-stop',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(active)setPaused(d.paused===true)}).catch(()=>{if(active)setMessage('Safety status unavailable. Do not accept new online payments.')});return()=>{active=false}},[]);
 return <section className="border border-red-300 rounded-xl p-4 space-y-3"><h3 className="font-bold">Emergency payment protection</h3><p role="status" className="text-sm">{paused===null?'Safety status unknown':paused?'New payment collection paused':'Payment collection safety gate open — provider readiness is separate'}</p><p className="text-sm">Stop new online payment requests during a suspected incident. Existing payments must still be reconciled in the provider portal. Ordinary appointments are unaffected by this switch. Restart requires a verified owner-controlled recovery; no automatic restart.</p>
 <form className="space-y-2" onSubmit={async e=>{e.preventDefault();if(busy)return;const f=e.currentTarget;const d=new FormData(f);setBusy(true);setMessage('');try{const r=await fetch('/api/clinic/payment-emergency-stop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:d.get('password'),confirm:d.get('confirm')==='on'})});const v=await r.json();if(!r.ok||v.paused!==true)throw Error(v.error||'Unable to confirm stop');setPaused(true);setMessage('Emergency stop recorded. Check provider portal for existing payments.')}catch(e){setMessage(e instanceof Error?e.message:'Stop unavailable; contact owner and payment provider.')}finally{f.reset();setBusy(false)}}}><label className="block text-sm">Current doctor password<input name="password" type="password" autoComplete="current-password" required className="block w-full border rounded p-2"/></label><label className="flex gap-2 text-sm"><input type="checkbox" name="confirm" required/>Confirm emergency stop</label><button disabled={busy} className="rounded bg-red-700 text-white px-4 py-2 disabled:opacity-50">Pause new online payments</button></form>{message&&<p role="status" className="text-sm">{message}</p>}</section>;
}
export default function PaymentGatewayManagement(){
 const [capabilities,setCapabilities]=useState<{environment:string;sandboxAvailable:boolean;liveSetupAvailable:boolean;verificationSupported:{jazzcash:boolean;easypaisa:boolean}}|null>(null);
 const [statusError,setStatusError]=useState(false);
 const [copyStatus,setCopyStatus]=useState('');
 const integrationRequest=(name:string)=>`Hello ${name} Merchant Support,\nDr. Sharif ENT Clinic (https://www.drsharifentclinic.com) requests the current approved production online payment integration specification for our merchant account: enabled payment products, HTTPS checkout and read-only merchant verification/inquiry endpoints, authentication and signature rules, transaction status and amount/currency fields, callback authentication, reconciliation/refund procedures, and sandbox test requirements. Please provide the non-secret documentation and confirm the approved production access and go-live steps. API secrets must be issued through your secure merchant portal, not by email or chat.`;
 useEffect(()=>{
  let cancelled=false;
  fetch('/api/clinic/gateway-setup-status',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('Unavailable');const data=await r.json();if(!cancelled)setCapabilities(data)}).catch(()=>{if(!cancelled)setStatusError(true)});
  return ()=>{cancelled=true};
 },[]);
 return <section className="bg-white rounded-xl border p-5 space-y-5">
 <div><h2 className="text-2xl font-bold">Payment gateway management</h2><p className="mt-2 text-gray-600">Doctor-only setup. Complete identity and business verification on the provider's official website. No identity documents, wallet PINs or OTPs are collected by the clinic.</p></div>
 <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">Automatic online payments: not active. Merchant setup and provider verification are required. Manual transfer verification is restricted to the doctor. Sandbox credentials cannot activate live payments.</p>
 <div className="grid gap-4 sm:grid-cols-2">{providers.map(p=><article key={p.name} className="border rounded-xl p-4 space-y-3"><h3 className="font-bold text-lg">{p.name}</h3><p className="text-sm text-gray-700">{p.note}</p><a className="inline-block underline text-blue-700 font-semibold" href={p.url} target="_blank" rel="noopener noreferrer">Open official merchant portal</a><p className="text-xs text-gray-600">Approval and rejection status: check provider portal.</p><button type="button" className="border rounded-lg px-3 py-2 text-sm font-medium" onClick={async()=>{try{await navigator.clipboard.writeText(integrationRequest(p.name));setCopyStatus(p.name+' integration request copied. Paste it into the official merchant support channel.')}catch{setCopyStatus('Clipboard unavailable. Select and copy the request below.')}}}>Copy integration request</button><details className="text-sm text-gray-700"><summary className="cursor-pointer font-medium">Required production integration details</summary><p className="whitespace-pre-wrap mt-2 break-words">{integrationRequest(p.name)}</p></details></article>)}</div>
 {copyStatus&&<p role="status" className="text-sm text-gray-700">{copyStatus}</p>}
 <div className="border rounded-lg p-4 space-y-2"><h3 className="font-bold">Activation checklist</h3><ol className="list-decimal pl-5 text-sm text-gray-700 space-y-1"><li>Obtain provider approval for the clinic merchant account.</li><li>Obtain the current production API contract and approved payment products from each provider.</li><li>Complete provider adapter implementation and checkout, callback and inquiry tests.</li><li>Enter issued live API credentials in the doctor-only form when enabled; verification is required for each gateway.</li><li>Confirm a controlled end-to-end payment and reconciliation before allowing public online checkout.</li></ol><p className="text-sm font-medium">Do not send API secrets, wallet PINs or OTPs in chat. A saved configuration or sandbox success is not live payment approval.</p></div>
 {statusError&&<p role="alert" className="text-red-700">Unable to check gateway availability. No credential form is enabled.</p>}
 {!capabilities&&!statusError&&<p role="status">Checking gateway availability…</p>}
 {capabilities&&<div className="rounded-lg border p-3 text-sm space-y-1">
 <p>Environment: {capabilities.environment}</p>
 <p>JazzCash production verification: {capabilities.verificationSupported.jazzcash?'Adapter configured; account verification required':'Not integrated'}</p>
 <p>Easypaisa production verification: {capabilities.verificationSupported.easypaisa?'Adapter configured; account verification required':'Not integrated'}</p>
 {!capabilities.liveSetupAvailable&&<p>Live credential entry is not enabled on this deployment.</p>}
 </div>}
 <EmergencyPaymentStop/>
 {capabilities?.liveSetupAvailable&&<LiveMerchantSetup/>}
 {capabilities?.sandboxAvailable&&<><WalletSandboxSetup/><JazzCashSandboxCheckout/><JazzCashSandboxInquiry/></>}
 </section>;
}
