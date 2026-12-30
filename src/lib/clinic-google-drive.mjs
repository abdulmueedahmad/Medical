// Isolated Google Drive authorization. No patient data is read or uploaded by this module.
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const scope='https://www.googleapis.com/auth/drive.file';
export const origin='https://www.drsharifentclinic.com';
export const redirectUri=origin+'/api/google-drive/callback';
const tokenUrl='https://oauth2.googleapis.com/token';
const drive='https://www.googleapis.com/drive/v3';
const upload='https://www.googleapis.com/upload/drive/v3/files';
const hash=s=>createHash('sha256').update(s).digest('base64url');
const eq=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export function config(env=process.env){
 const clientId=env.GOOGLE_DRIVE_CLIENT_ID||'',clientSecret=(env.GOOGLE_DRIVE_CLIENT_SECRET||'').trim(),folderId=env.GOOGLE_DRIVE_FOLDER_ID||'',key=env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??'';
 if(!clientId.endsWith('.apps.googleusercontent.com')||!clientSecret||!/^[-_a-zA-Z0-9]{10,200}$/.test(folderId)||! /^[a-f0-9]{64}$/i.test(key))throw Error('Drive configuration missing');
 return {clientId,clientSecret,folderId,key};
}
function derive(c,label){return createHmac('sha256',Buffer.from(c.key,'hex')).update('clinic-drive-v1:'+label).digest()}
function seal(c,label,obj){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',derive(c,label),iv);cipher.setAAD(Buffer.from(label));const enc=Buffer.concat([cipher.update(JSON.stringify(obj)),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),enc]).toString('base64url')}
function open(c,label,value){if(typeof value!=='string'||value.length>8192||!/^[-_a-zA-Z0-9]+$/.test(value))throw Error('Invalid encrypted value');const b=Buffer.from(value,'base64url');if(b.length<29)throw Error('Invalid encrypted value');const d=createDecipheriv('aes-256-gcm',derive(c,label),b.subarray(0,12));d.setAAD(Buffer.from(label));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString())}
export function normalizeDriveEmail(value){
 const email=typeof value==='string'?value.trim().toLowerCase():'';
 return email.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)?email:null;
}
export function begin(c,session,allowNew=false,now=Date.now(),folderMode,account){
 if(account&&(!normalizeDriveEmail(account.email)||!(account.revision===null||typeof account.revision==='string'&&account.revision.length<=100)||folderMode!=='new'))throw Error('Invalid account selection');

 if(typeof session!=='string'||!/^\w{64}$/.test(session))throw Error('Staff login required');
 const verifier=randomBytes(48).toString('base64url');
 const state=seal(c,'oauth-state',{session:hash(session),verifier,exp:now+600000,allowNew:allowNew===true,...(folderMode==='new'||folderMode==='configured'?{folderMode}:{}),...(account?{account:{email:normalizeDriveEmail(account.email),revision:account.revision}}:{})});
 const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 u.search=new URLSearchParams({client_id:c.clientId,redirect_uri:redirectUri,response_type:'code',scope,access_type:'offline',prompt:'select_account consent',state,code_challenge:hash(verifier),code_challenge_method:'S256'}).toString();
 return u.toString();
}
export function readState(c,state,session,now=Date.now()){
 if(typeof session!=='string'||!/^\w{64}$/.test(session))throw Error('Staff login required');
 const s=open(c,'oauth-state',state);
 if(!eq(s.session,hash(session))||!Number.isSafeInteger(s.exp)||s.exp<=now||s.exp>now+600000||!/^[-_a-zA-Z0-9]{64}$/.test(s.verifier))throw Error('Invalid or expired authorization');
 if(s.folderMode!==undefined&&!['new','configured'].includes(s.folderMode))throw Error('Invalid folder selection');
 if(s.account&&(!normalizeDriveEmail(s.account.email)||s.account.email!==normalizeDriveEmail(s.account.email)||!(s.account.revision===null||typeof s.account.revision==='string'&&s.account.revision.length<=100)||s.folderMode!=='new'))throw Error('Invalid account selection');
 return s;
}
async function tokenRequest(c,params,request=fetch){
 const r=await request(tokenUrl,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,client_secret:c.clientSecret,...params}),redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok){const body=await r.json().catch(()=>({}));const allowed=['invalid_client','invalid_grant','invalid_request','unauthorized_client','unsupported_grant_type','invalid_scope','access_denied','redirect_uri_mismatch'];const e=Error('Google token exchange failed');e.status=r.status;e.safeReason=allowed.includes(body.error)?body.error:'token_endpoint_rejected';throw e}
 const t=await r.json();if(typeof t.access_token!=='string'||!t.access_token)throw Error('Google token missing');return t;
}
export async function exchange(c,code,verifier,request=fetch){
 if(typeof code!=='string'||code.length>4096||!code||!/^[\x21-\x7e]+$/.test(code))throw Error('Invalid authorization code');
 const t=await tokenRequest(c,{code,code_verifier:verifier,grant_type:'authorization_code',redirect_uri:redirectUri},request);
 if(typeof t.refresh_token!=='string'||!t.refresh_token){const e=Error('Offline Drive permission missing');e.safeReason='missing_refresh_token';throw e}
 if(!String(t.scope||'').split(/\s+/).includes(scope)){const e=Error('Drive permission missing');e.safeReason='missing_drive_scope';throw e}
 return t;
}
export async function refresh(c,refreshToken,request=fetch){return tokenRequest(c,{grant_type:'refresh_token',refresh_token:refreshToken},request)}
export const protectToken=(c,t,email)=>seal(c,'refresh-token',{token:t,...(normalizeDriveEmail(email)?{accountEmail:normalizeDriveEmail(email)}:{})});
export const unprotectToken=(c,t)=>open(c,'refresh-token',t).token;
export const authorizedDriveEmail=(c,t)=>normalizeDriveEmail(open(c,'refresh-token',t).accountEmail);
// Return only documented, non-secret error reason codes. Never print Google's raw
// message (which can include account identifiers, URLs or file identifiers).
const driveReasons=new Set(['appNotAuthorizedToFile','insufficientFilePermissions','notFound','forbidden','accessNotConfigured','serviceDisabled','SERVICE_DISABLED','API_DISABLED','ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions','authError','domainPolicy','storageQuotaExceeded','dailyLimitExceeded','rateLimitExceeded','userRateLimitExceeded','teamDriveMembershipRequired','PERMISSION_DENIED','configured_folder_not_writable']);
export function safeDriveReason(payload){
 const e=payload?.error;
 const candidates=[...(Array.isArray(e?.errors)?e.errors.map(x=>x?.reason):[]),...(Array.isArray(e?.details)?e.details.map(x=>x?.reason):[]),e?.status];
 // Favor specific reasons over generic forbidden/permission-denied wrappers.
 return candidates.find(x=>driveReasons.has(x)&&x!=='forbidden'&&x!=='PERMISSION_DENIED')||candidates.find(x=>driveReasons.has(x))||'drive_request_rejected';
}
async function api(access,url,opts={},request=fetch){
 const r=await request(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+access},redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok){const payload=await r.json().catch(()=>({}));const e=Error('Drive request failed');e.status=r.status;e.safeReason=safeDriveReason(payload);throw e}return r;
}
// Verify the current Google's authenticated account before creating or accessing a folder.
export async function verifyDriveAccount(access,expectedEmail,request=fetch){
 const expected=normalizeDriveEmail(expectedEmail);
 if(!expected)throw Error('Clinic Google email required');
 const r=await api(access,drive+'/about?fields='+encodeURIComponent('user(emailAddress,me)'),{cache:'no-store'},request);
 const user=(await r.json()).user;
 if(user?.me!==true||normalizeDriveEmail(user.emailAddress)!==expected){const e=Error('Selected Google account does not match');e.safeReason='account_mismatch';throw e}
 return expected;
}
const fields='id,mimeType,trashed,capabilities(canAddChildren)';
export async function createClinicFolder(access,request=fetch){
 const r=await api(access,drive+'/files?fields='+encodeURIComponent(fields),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Clinic Secure Storage (website)',mimeType:'application/vnd.google-apps.folder'})},request);
 const f=await r.json();
 if(typeof f.id!=='string'||!/^[-_a-zA-Z0-9]{10,200}$/.test(f.id)||f.mimeType!=='application/vnd.google-apps.folder'||f.trashed!==false||f.capabilities?.canAddChildren!==true)throw Error('New folder creation not verified');
 return {id:f.id,created:true};
}
export async function chooseFolder(c,access,allowNew=false,request=fetch){
 try{
  const r=await api(access,drive+'/files/'+encodeURIComponent(c.folderId)+'?fields='+encodeURIComponent(fields),{},request);
  const f=await r.json();
  if(f.id!==c.folderId||f.mimeType!=='application/vnd.google-apps.folder'||f.trashed||!f.capabilities?.canAddChildren){const e=Error('Configured folder is not writable');e.status=403;e.safeReason='configured_folder_not_writable';throw e}
  return {id:f.id,created:false};
 }catch(e){
  // Fallback applies only with the doctor's explicit permission, only if the
  // old folder is not available. No attempt is made to access or alter that folder.
  const folderUnavailable=e.status===404||(e.status===403&&['appNotAuthorizedToFile','insufficientFilePermissions','configured_folder_not_writable'].includes(e.safeReason));
  if(!allowNew||!folderUnavailable)throw e;
 }
 return createClinicFolder(access,request);
}
// Smoke test only: create, download, rename, trash one synthetic file. Never upload medical data.
export async function smokeTest(access,folderId,request=fetch){
 const marker='clinic-drive-test-'+randomBytes(12).toString('hex'),boundary='clinic_'+randomBytes(12).toString('hex');
 let id;
 try{
  const meta=JSON.stringify({name:marker+'.txt',parents:[folderId],mimeType:'text/plain'});
  const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+meta+'\r\n--'+boundary+'\r\nContent-Type: text/plain\r\n\r\n'+marker+'\r\n--'+boundary+'--\r\n';
  const r=await api(access,upload+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body},request);id=(await r.json()).id;
  if(typeof id!=='string'||!id)throw Error('Drive upload not verified');
  const file=drive+'/files/'+encodeURIComponent(id);
  const got=await api(access,file+'?alt=media',{},request);if(await got.text()!==marker)throw Error('Drive read mismatch');
  const rename=await api(access,file+'?fields=id,name',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:marker+'-verified.txt'})},request);if((await rename.json()).name!==marker+'-verified.txt')throw Error('Drive update mismatch');
  return {created:true,read:true,updated:true,trashed:true};
 }finally{if(id){const r=await api(access,drive+'/files/'+encodeURIComponent(id)+'?fields=trashed',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})},request);if((await r.json()).trashed!==true)throw Error('Test cleanup not verified')}}
}


// Read-only, doctor-triggered aggregate monitoring. Retrieve only the saved clinic folder
// and account storage quota, never Drive file contents, names, or unrelated folder data.
const bytes=value=>typeof value==='string'&&/^[0-9]+$/.test(value)&&Number.isSafeInteger(Number(value))?Number(value):null;
const folderIdValid=value=>typeof value==='string'&&/^[-_a-zA-Z0-9]{10,200}$/.test(value);
export async function driveMonitoring(c,connection,request=fetch){
 if(!connection||!folderIdValid(connection.folder_id))throw Error('Clinic backup folder unavailable');
 // Legacy authorizations lack verified account consent. Do not contact those accounts.
 const accountEmail=authorizedDriveEmail(c,connection.encrypted_refresh_token);
 if(!accountEmail){const e=Error('Dedicated clinic account must be verified');e.safeReason='account_verification_required';throw e}
 const token=unprotectToken(c,connection.encrypted_refresh_token);
 if(typeof token!=='string'||!token)throw Error('Invalid saved authorization');
 const t=await refresh(c,token,request);
 await verifyDriveAccount(t.access_token,accountEmail,request);
 await chooseFolder({...c,folderId:connection.folder_id},t.access_token,false,request);
 const r=await api(t.access_token,drive+'/about?fields='+encodeURIComponent('storageQuota(limit,usage,usageInDrive)'),{cache:'no-store'},request);
 const q=(await r.json()).storageQuota||{};
 const capacityBytes=bytes(q.limit),usedBytes=bytes(q.usage),driveUsedBytes=bytes(q.usageInDrive);
 return {accountEmail,capacityBytes,usedBytes,driveUsedBytes,availableBytes:capacityBytes===null||usedBytes===null?null:Math.max(0,capacityBytes-usedBytes)};
}

// Synthetic encrypted backup/recovery rehearsal. A random test-only key is kept in
// memory, never uploaded. The dummy ciphertext is downloaded and authenticated before
// cleanup. This proves Drive transport and decryption, not restoration of patient data.
export async function encryptedRecoverySmokeTest(access,folderId,request=fetch){
 if(!folderIdValid(folderId))throw Error('Invalid clinic backup folder');
 const name='clinic-encrypted-recovery-test-'+randomBytes(12).toString('hex');
 const payload=JSON.stringify({synthetic:true,marker:randomBytes(32).toString('hex')});
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from('clinic-drive-recovery-test-v1'));
 const encrypted=Buffer.concat([cipher.update(payload,'utf8'),cipher.final()]);
 const envelope=Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
 const boundary='clinic_'+randomBytes(12).toString('hex');
 let id;
 try{
  const meta=JSON.stringify({name:name+'.enc',parents:[folderId],mimeType:'text/plain',appProperties:{clinicBackupType:'synthetic-recovery-test'}});
  const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+meta+'\r\n--'+boundary+'\r\nContent-Type: text/plain\r\n\r\n'+envelope+'\r\n--'+boundary+'--\r\n';
  const r=await api(access,upload+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body},request);
  id=(await r.json()).id;
  if(!folderIdValid(id))throw Error('Encrypted test upload not verified');
  const file=drive+'/files/'+encodeURIComponent(id);
  const got=await api(access,file+'?alt=media',{},request);
  const downloaded=await got.text();
  if(downloaded!==envelope)throw Error('Encrypted test download mismatch');
  const b=Buffer.from(downloaded,'base64url'),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
  d.setAAD(Buffer.from('clinic-drive-recovery-test-v1'));d.setAuthTag(b.subarray(12,28));
  const restored=Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8');
  if(restored!==payload)throw Error('Synthetic recovery mismatch');
  const renamed=await api(access,file+'?fields=id,name',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name+'-verified.enc'})},request);
  if((await renamed.json()).name!==name+'-verified.enc')throw Error('Synthetic rename not verified');
  return {encrypted:true,restored:true,cleaned:true};
 }finally{
  key.fill(0);
  if(folderIdValid(id)){
   const result=await api(access,drive+'/files/'+encodeURIComponent(id)+'?fields=trashed',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})},request);
   if((await result.json()).trashed!==true)throw Error('Synthetic test cleanup not verified');
  }
 }
}

