// Doctor-only setup; disabled unless explicitly enabled. No clinical records are accessed.
import postgres from 'postgres';
import {handle} from './clinic-api.mjs';
import {config,origin,begin,readState,exchange,refresh,createClinicFolder,encryptedRecoverySmokeTest,protectToken,normalizeDriveEmail,verifyDriveAccount} from './clinic-google-drive.mjs';
const path='/api/google-drive/callback';
// Send origin only (never the OAuth query) so same-origin form POSTs retain their Origin header.
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const page=(s,body,status=200)=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(s)+'</title><main><h1>'+esc(s)+'</h1>'+body+'</main></html>',{status,headers});
const form=body=>'<form method="post" action="'+path+'">'+body+'</form>';
const hidden=(key,value)=>'<input type="hidden" name="'+key+'" value="'+esc(value)+'">';
const cookie=req=>(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('clinic_session='))?.slice('clinic_session='.length);
async function doctor(req){
 const token=cookie(req);
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const r=await handle(new Request(origin+'/api/clinic/session',{headers:{cookie:'clinic_session='+token}}),'session');
 return r.ok&&(await r.json()).role==='doctor'?token:null;
}
async function withDb(fn){
 if(!process.env.DATABASE_URL)throw Error('Database unavailable');
 const sql=postgres(process.env.DATABASE_URL,{ssl:{rejectUnauthorized:true},max:1,prepare:false,connect_timeout:10,idle_timeout:5});
 try{return await fn(sql)}finally{await sql.end({timeout:2})}
}
// Archive-only visits must remain recoverable. The same transaction lock is
// acquired when moving a visit out of Neon. No replacement/disconnect may
// strand a record after the doctor's verified archive move.
async function guardedDriveChange(fn){
 return withDb(sql=>sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(73168113)`;
  const [moved]=await tx`SELECT id FROM public.clinic_items WHERE kind='audit' AND doc->>'action'='medical_visit_archive_index_v1' AND doc->>'state'='moved' LIMIT 1`;
  if(moved)return null;return fn(tx);
 }));
}
const archiveBlocked=()=>page('Clinic archive protection','<p>Restore the archived-only clinical visits to Neon before replacing or disconnecting the clinic Google Drive. This protects recovery of records. If access was lost, restore them from the independent D1 archive copy first.</p>',409);
export async function googleDriveSetup(req){
 if(process.env.CLINIC_GOOGLE_DRIVE_SETUP_ENABLED!=='1')return page('Drive setup disabled','<p>Contact the clinic administrator.</p>',503);
 let stage='request';
 try{
 const u=new URL(req.url);
 if(u.origin!==origin)return page('Use clinic website','<p>Open the exact registered clinic website address.</p>',400);
 if(req.method==='GET'){
  if(u.searchParams.has('error'))return page('Google authorization cancelled','<p>Return to the clinic setup page and retry.</p>',400);
  if(u.searchParams.has('code')||u.searchParams.has('state')){
   // Cross-site Google redirect cannot be assumed to send the Strict staff cookie.
   // Recheck the current doctor session on the subsequent same-origin POST.
   const code=u.searchParams.get('code')||'',state=u.searchParams.get('state')||'';
   if(!code||code.length>4096||!state||state.length>8192)return page('Invalid authorization','<p>Restart setup.</p>',400);
   return page('Confirm clinic Drive authorization',form(hidden('action','finish')+hidden('code',code)+hidden('state',state)+'<button type="submit">Verify Google Drive connection</button>'));
  }
  if(!await doctor(req))return page('Doctor login required','<p>Sign in through the clinic doctor dashboard first, then reopen this page.</p>',401);
  stage='configuration'; config();
  stage='database-check'; const saved=await withDb(async sql=>sql`SELECT verified_at::text AS revision FROM public.clinic_google_drive_connection WHERE id=1`);
  return page(saved.length?'Connect or replace clinic Google Drive':'Connect clinic Google Drive',
   '<p>Use a dedicated clinic Google account controlled by the doctor, not a personal account. Sign in to Google and approve the limited clinic-only permission. We verify the selected account before creating a fresh clinic folder. Existing Drive files are not read or modified.</p>'+
   form(hidden('action','start')+'<p><label>Clinic Google account email <input type="email" name="email" maxlength="254" autocomplete="email" required></label></p><p><label><input type="checkbox" name="clinicOnly" value="yes" required> I authorize this account for clinic-only storage and understand a new folder will be created.</label></p><p><button type="submit">'+(saved.length?'Verify and replace Google account':'Verify and connect Google account')+'</button></p>')+
   (saved.length?'<p>Replace only after the new account passes verification. To stop the old connection immediately, disconnect below; this does not delete any Drive file.</p>'+form(hidden('action','disconnect')+hidden('revision',saved[0].revision)+'<p><label><input type="checkbox" name="confirm" value="yes" required> Disconnect saved clinic authorization</label></p><button type="submit">Disconnect Google Drive</button>'):'')+
   '<p>Automatic medical-data backups are not enabled by account verification alone.</p>');

 }
 if(req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return page('Invalid request','<p>Use the clinic setup page.</p>',403);
 const token=await doctor(req);if(!token)return page('Doctor login required','<p>Sign in again and restart authorization.</p>',401);
 const length=Number(req.headers.get('content-length'));if(!Number.isFinite(length)||length>20000)return page('Invalid request size','',413);
 stage='form-read'; const raw=await req.text();if(raw.length>20000)return page('Invalid request size','',413);const b=new URLSearchParams(raw);stage='configuration';const c=config();
 if(b.get('action')==='disconnect'){
  if(b.get('confirm')!=='yes'||!b.get('revision'))return page('Confirmation required','<p>Return to the Drive settings page and confirm.</p>',400);
  stage='database-disconnect';
  const rows=await guardedDriveChange(sql=>sql`DELETE FROM public.clinic_google_drive_connection WHERE id=1 AND verified_at::text=${b.get('revision')} RETURNING id`);
  if(rows===null)return archiveBlocked();
  if(rows.length!==1)return page('Connection changed','<p>Reload the setup page before disconnecting.</p>',409);
  return page('Google Drive disconnected','<p>Saved clinic authorization removed. No Google Drive files were accessed or deleted. To revoke the old Google grant completely, use <a href="https://myaccount.google.com/connections" rel="noreferrer">Google Account connections</a> while signed into that account.</p><p><a href="'+path+'">Connect a clinic Google account</a></p>');
 }
 if(b.get('action')==='start'){
  const permitted=await guardedDriveChange(async()=>true);if(permitted===null)return archiveBlocked();

  const email=normalizeDriveEmail(b.get('email'));
  if(!email||b.get('clinicOnly')!=='yes')return page('Clinic account confirmation required','<p>Enter the doctor’s dedicated clinic account and confirm clinic-only use.</p><p><a href="'+path+'">Restart setup</a></p>',400);
  stage='database-check'; const saved=await withDb(sql=>sql`SELECT verified_at::text AS revision FROM public.clinic_google_drive_connection WHERE id=1`);
  stage='authorization-start'; const authUrl=begin(c,token,false,Date.now(),'new',{email,revision:saved[0]?.revision??null});
  return page('Continue to Google','<p>Choose the same clinic Google account you entered. Google will ask for limited file permission.</p><p><a rel="noreferrer" href="'+esc(authUrl)+'">Continue with Google</a></p>');
 }
 if(b.get('action')!=='finish')return page('Invalid action','',400);
 stage='authorization-state'; const state=readState(c,b.get('state'),token);
 if(!state.account||state.folderMode!=='new')return page('Restart account verification','<p>Use the updated setup to verify a dedicated clinic account.</p><p><a href="'+path+'">Restart setup</a></p>',400);
 stage='database-check'; const saved=await withDb(sql=>sql`SELECT verified_at::text AS revision FROM public.clinic_google_drive_connection WHERE id=1`);
 if((saved[0]?.revision??null)!==state.account.revision)return page('Connection changed','<p>Restart setup to avoid overriding a recent connection change.</p>',409);
 stage='google-token-exchange'; const t=await exchange(c,b.get('code'),state.verifier);
 stage='google-refresh-test'; const renewed=await refresh(c,t.refresh_token);
 stage='google-account-verification'; const email=await verifyDriveAccount(renewed.access_token,state.account.email);
 stage='drive-folder-create'; const folder=await createClinicFolder(renewed.access_token);
 stage='drive-encrypted-recovery-test'; await encryptedRecoverySmokeTest(renewed.access_token,folder.id);
 // Replace only the exact connection reviewed at the start. Never touch the old Drive.
 stage='database-save'; const encrypted=protectToken(c,renewed.refresh_token||t.refresh_token,email);
 const rows=await guardedDriveChange(sql=>state.account.revision===null?
  sql`INSERT INTO public.clinic_google_drive_connection(id,folder_id,encrypted_refresh_token,verified_at) VALUES (1,${folder.id},${encrypted},now()) ON CONFLICT(id) DO NOTHING RETURNING id`:
  sql`UPDATE public.clinic_google_drive_connection SET folder_id=${folder.id},encrypted_refresh_token=${encrypted},verified_at=now() WHERE id=1 AND verified_at::text=${state.account.revision} RETURNING id`);
 if(rows===null)return archiveBlocked();
 if(rows.length!==1)throw Error('Connection changed; verification must be restarted');
 return page('Google Drive test successful','<p>Verified clinic account: '+esc(email)+'</p><p>Token refresh, encrypted dummy upload, download, decryption, rename and trash verified. New clinic folder and encrypted authorization saved. No patient data has been uploaded.</p><p>Automatic medical-data backups are not enabled by this test. Return to the doctor dashboard and select Check Drive to see the newly verified storage capacity.</p>');

 }catch(e){
  const status=Number.isInteger(e?.status)&&e.status>=400&&e.status<=599?String(e.status):'';
  const reason=['account_mismatch','invalid_client','invalid_grant','invalid_request','unauthorized_client','unsupported_grant_type','invalid_scope','access_denied','redirect_uri_mismatch','token_endpoint_rejected','missing_refresh_token','missing_drive_scope','appNotAuthorizedToFile','insufficientFilePermissions','notFound','forbidden','accessNotConfigured','serviceDisabled','SERVICE_DISABLED','API_DISABLED','ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions','authError','domainPolicy','storageQuotaExceeded','dailyLimitExceeded','rateLimitExceeded','userRateLimitExceeded','teamDriveMembershipRequired','PERMISSION_DENIED','configured_folder_not_writable','drive_request_rejected'].includes(e?.safeReason)?e.safeReason:'';
  console.warn('Clinic Drive setup failed',stage,status,reason);
  let advice='Restart setup from the doctor dashboard.';
  if(reason==='account_mismatch')advice='The Google account selected did not match the clinic email entered. Restart and select the correct clinic account. No folder was created.';
  else if(['accessNotConfigured','serviceDisabled','SERVICE_DISABLED','API_DISABLED'].includes(reason))advice='The Google Drive API is disabled or has not been enabled for this OAuth project. Enable Google Drive API in the same Google Cloud project, then retry.';
  else if(['appNotAuthorizedToFile','insufficientFilePermissions','notFound','configured_folder_not_writable'].includes(reason)||stage==='drive-folder-access'&&status==='404')advice='The app cannot access the old folder. Restart setup with the dedicated clinic account. Your existing Drive files will be left unchanged.';
  else if(['ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions','invalid_scope','missing_drive_scope'].includes(reason))advice='Google did not grant the required drive.file permission. Restart authorization and allow this limited access.';
  else if(reason==='storageQuotaExceeded')advice='The Google account has no available storage. Check the account quota before retrying; no paid service is required by this setup.';
  else if(reason==='domainPolicy')advice='Google Workspace policy blocked Drive access. The account administrator must allow this app.';
  else if(reason==='invalid_client')advice='Verify that the OAuth client ID and secret belong to the same Web application client in Google Cloud.';
  else if(stage==='drive-folder-access'&&status==='403')advice='Google denied access to the configured folder. Restart setup and choose the new clinic-only folder option, or review the Drive API settings.';
  else if(stage==='drive-folder-create'&&status==='403')advice='Google denied creation of a new folder. Check that Google Drive API is enabled and limited drive.file permission is granted for this account.';
  return page('Drive setup not completed','<p>Failed step: '+esc(stage)+(status?' (HTTP '+esc(status)+')':'')+(reason?' — '+esc(reason):'')+'.</p><p>'+esc(advice)+'</p><p>No patient records have been changed. A failed test may leave a dummy file or newly created folder.</p><p><a href="'+path+'">Restart Google Drive setup</a></p>',503);
 }
}


