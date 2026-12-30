// Doctor-only setup; disabled unless explicitly enabled. No clinical records are accessed.
import postgres from 'postgres';
import {handle} from './clinic-api.mjs';
import {config,origin,begin,readState,exchange,refresh,chooseFolder,createClinicFolder,encryptedRecoverySmokeTest,protectToken} from './clinic-google-drive.mjs';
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
  stage='database-check'; const saved=await withDb(async sql=>sql`SELECT id FROM public.clinic_google_drive_connection WHERE id=1`);
  if(saved.length)return page('Drive connection already recorded','<p>Existing authorization is preserved. Reconnection requires a reviewed reset procedure.</p>');
  return page('Connect clinic Google Drive','<p>Only the selected or newly created clinic folder will be used. The connection test uses a synthetic encrypted file, not patient data.</p>'+form(hidden('action','start')+'<fieldset><legend>Choose backup folder</legend><p><label><input type="radio" name="folderMode" value="new" required> Create a new clinic-only folder (recommended if the previous setup returned HTTP 403)</label></p><p><label><input type="radio" name="folderMode" value="configured" required> Use the existing configured folder (must already be authorized for this app)</label></p></fieldset><p>New folder setup creates a separate folder in your Google Drive and tests only encrypted dummy data. It does not access, change or remove any existing folder.</p><p><button type="submit">Authorize Google Drive</button></p>'));
 }
 if(req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return page('Invalid request','<p>Use the clinic setup page.</p>',403);
 const token=await doctor(req);if(!token)return page('Doctor login required','<p>Sign in again and restart authorization.</p>',401);
 const length=Number(req.headers.get('content-length'));if(!Number.isFinite(length)||length>20000)return page('Invalid request size','',413);
 stage='form-read'; const raw=await req.text();if(raw.length>20000)return page('Invalid request size','',413);const b=new URLSearchParams(raw);stage='configuration';const c=config();
 if(b.get('action')==='start'){
  stage='database-check'; await withDb(async sql=>{const rows=await sql`SELECT id FROM public.clinic_google_drive_connection WHERE id=1`;if(rows.length)throw Error('Already connected')});
  stage='authorization-start'; const folderMode=b.get('folderMode');
  if(folderMode!=='new'&&folderMode!=='configured')return page('Choose a backup folder','<p>Restart setup and select a folder option.</p><p><a href="'+path+'">Restart setup</a></p>',400);
  const authUrl=begin(c,token,false,Date.now(),folderMode);
  return page('Continue to Google', '<p>Google will ask you to authorize limited access to clinic backup storage.</p><p><a rel="noreferrer" href="'+esc(authUrl)+'">Continue with Google</a></p>');
 }
 if(b.get('action')!=='finish')return page('Invalid action','',400);
 stage='authorization-state'; const state=readState(c,b.get('state'),token);
 stage='google-token-exchange'; const t=await exchange(c,b.get('code'),state.verifier);
 stage='google-refresh-test'; const renewed=await refresh(c,t.refresh_token);
 stage=state.folderMode==='new'?'drive-folder-create':'drive-folder-access';
 const folder=state.folderMode==='new'?await createClinicFolder(renewed.access_token):await chooseFolder(c,renewed.access_token,state.folderMode===undefined&&state.allowNew===true);
 stage='drive-encrypted-recovery-test'; await encryptedRecoverySmokeTest(renewed.access_token,folder.id);
 stage='database-save'; await withDb(async sql=>{const rows=await sql`INSERT INTO public.clinic_google_drive_connection(id,folder_id,encrypted_refresh_token,verified_at) VALUES (1,${folder.id},${protectToken(c,renewed.refresh_token||t.refresh_token)},now()) ON CONFLICT(id) DO NOTHING RETURNING id`;if(rows.length!==1)throw Error('Existing authorization preserved')});
 return page('Google Drive test successful','<p>Token refresh and encrypted dummy upload, download, decryption, rename and trash verified. Encrypted offline authorization saved. No patient data has been uploaded.</p><p>Authorized folder: '+esc(folder.id)+'</p><p>Automatic backups are not enabled by this test.</p>');
 }catch(e){
  const status=Number.isInteger(e?.status)&&e.status>=400&&e.status<=599?String(e.status):'';
  const reason=['invalid_client','invalid_grant','invalid_request','unauthorized_client','unsupported_grant_type','invalid_scope','access_denied','redirect_uri_mismatch','token_endpoint_rejected','missing_refresh_token','missing_drive_scope','appNotAuthorizedToFile','insufficientFilePermissions','notFound','forbidden','accessNotConfigured','serviceDisabled','SERVICE_DISABLED','API_DISABLED','ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions','authError','domainPolicy','storageQuotaExceeded','dailyLimitExceeded','rateLimitExceeded','userRateLimitExceeded','teamDriveMembershipRequired','PERMISSION_DENIED','configured_folder_not_writable','drive_request_rejected'].includes(e?.safeReason)?e.safeReason:'';
  console.warn('Clinic Drive setup failed',stage,status,reason);
  let advice='Restart setup from the doctor dashboard.';
  if(['accessNotConfigured','serviceDisabled','SERVICE_DISABLED','API_DISABLED'].includes(reason))advice='The Google Drive API is disabled or has not been enabled for this OAuth project. Enable Google Drive API in the same Google Cloud project, then retry.';
  else if(['appNotAuthorizedToFile','insufficientFilePermissions','notFound','configured_folder_not_writable'].includes(reason)||stage==='drive-folder-access'&&status==='404')advice='The app cannot access the old folder. Restart setup and select Create a new clinic-only folder. Your existing Drive files will be left unchanged.';
  else if(['ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions','invalid_scope','missing_drive_scope'].includes(reason))advice='Google did not grant the required drive.file permission. Restart authorization and allow this limited access.';
  else if(reason==='storageQuotaExceeded')advice='The Google account has no available storage. Check the account quota before retrying; no paid service is required by this setup.';
  else if(reason==='domainPolicy')advice='Google Workspace policy blocked Drive access. The account administrator must allow this app.';
  else if(reason==='invalid_client')advice='Verify that the OAuth client ID and secret belong to the same Web application client in Google Cloud.';
  else if(stage==='drive-folder-access'&&status==='403')advice='Google denied access to the configured folder. Restart setup and choose the new clinic-only folder option, or review the Drive API settings.';
  else if(stage==='drive-folder-create'&&status==='403')advice='Google denied creation of a new folder. Check that Google Drive API is enabled and limited drive.file permission is granted for this account.';
  return page('Drive setup not completed','<p>Failed step: '+esc(stage)+(status?' (HTTP '+esc(status)+')':'')+(reason?' — '+esc(reason):'')+'.</p><p>'+esc(advice)+'</p><p>No patient records have been changed. A failed test may leave a dummy file or newly created folder.</p><p><a href="'+path+'">Restart Google Drive setup</a></p>',503);
 }
}
