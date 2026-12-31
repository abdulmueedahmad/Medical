// Recoverable cold storage of one reviewed, closed, old visit. This is never
// destruction of medical history: two independent encrypted copies are kept.
import {createCipheriv,createDecipheriv,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {clinicToday} from './clinic-hours.mjs';
import {config as driveConfig,authorizedDriveEmail,unprotectToken,refresh,verifyDriveAccount,chooseFolder} from './clinic-google-drive.mjs';
const hex=/^[a-f0-9]{64}$/, fid=/^[-_a-zA-Z0-9]{10,200}$/, day=/^\d{4}-\d{2}-\d{2}$/;
const validDay=s=>typeof s==='string'&&day.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const bad=()=>Error('Medical archive verification failed');
const canonical=v=>v===null||typeof v==='string'||typeof v==='number'||typeof v==='boolean'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{' +Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':(()=>{throw bad()})();
const mac=(k,s)=>createHmac('sha256',k).update(s).digest('hex');
const encKey=root=>createHmac('sha256',root).update('archive-aes-gcm-v1').digest();
const validTime=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
export const medicalArchiveIndexId=id=>'medical-archive:'+id;
export const MEDICAL_ARCHIVE_ACTION='medical_visit_archive_index_v1';
export const MEDICAL_ARCHIVE_LOCK=73168113;
export function archiveAgeCutoff(now=new Date()){
 const s=clinicToday(now),y=Number(s.slice(0,4))-2,month=s.slice(5,7),d=s.slice(8);
 const candidate=y+'-'+month+'-'+d;
 return validDay(candidate)?candidate:y+'-'+month+'-28';
}
export function eligibleMedicalVisit(row,details,patient,now=new Date()){
 const cutoff=archiveAgeCutoff(now);
 if(!row||!patient||!details||row.patientId!==patient.id||typeof row.id!=='string'||!validTime(row.archivedAt)||!validDay(details.visitDate)||details.visitDate>=cutoff||!validTime(row.createdAt)||row.createdAt.slice(0,10)>=cutoff)return false;
 if(details.followUp&&(!validDay(details.followUp)||details.followUp>=cutoff))return false;
 if(details.operation||details.operationDate)return false;
 for(const o of [row,details,patient]){
  if(o.legalHold||o.retentionHold||o.medicoLegal||o.hold||o.activeTreatment||o.paymentId||o.paymentReference||o.paymentStatus||o.appointmentId||o.offlineDeviceId||o.offlineSource||o.offlineSync||o.surgeryId||o.surgery)return false;
 }
 return true;
}
export function archiveRoot(env=process.env){
 const k=env.CLINIC_ENCRYPTION_KEY_V2??env.CLINIC_ENCRYPTION_KEY??'';
 if(!hex.test(k))throw bad();
 return createHmac('sha256',Buffer.from(k,'hex')).update('clinic-medical-cold-archive-v1').digest();
}
export function medicalArchiveBinding(connection,env=process.env){
 if(!connection?.folder_id||!connection?.encrypted_refresh_token||!env.CLOUDFLARE_ACCOUNT_ID||!env.CLOUDFLARE_DATABASE_ID)return null;
 return mac(archiveRoot(env),JSON.stringify(['archive-binding-v1',connection.folder_id,connection.encrypted_refresh_token,env.CLOUDFLARE_ACCOUNT_ID,env.CLOUDFLARE_DATABASE_ID]));
}
export function makeMedicalEnvelope(row,purpose,root){
 if(!['visit','synthetic'].includes(purpose))throw bad();
 const plain=canonical(row);if(Buffer.byteLength(plain)>60000)throw bad();
 const digest=mac(root,'medical-row:'+plain),archiveId=mac(root,'medical-id:'+purpose+':'+digest);
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',encKey(root),iv);
 cipher.setAAD(Buffer.from('archive-v1:'+purpose+':'+archiveId+':'+digest));
 return {version:1,purpose,archiveId,digest,ciphertext:Buffer.concat([iv,cipher.update(plain),cipher.final(),cipher.getAuthTag()]).toString('base64url')};
}
function valid(e){return e?.version===1&&['visit','synthetic'].includes(e.purpose)&&hex.test(e.archiveId||'')&&hex.test(e.digest||'')&&typeof e.ciphertext==='string'&&e.ciphertext.length<=81000&&e.ciphertext.length>=38&&/^[a-zA-Z0-9_-]+$/.test(e.ciphertext)}
export function readMedicalEnvelope(e,root){
 if(!valid(e)||e.archiveId!==mac(root,'medical-id:'+e.purpose+':'+e.digest))throw bad();
 const b=Buffer.from(e.ciphertext,'base64url'),d=createDecipheriv('aes-256-gcm',encKey(root),b.subarray(0,12));
 d.setAAD(Buffer.from('archive-v1:'+e.purpose+':'+e.archiveId+':'+e.digest));d.setAuthTag(b.subarray(-16));
 const plain=Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString('utf8');
 if(mac(root,'medical-row:'+plain)!==e.digest)throw bad();return JSON.parse(plain);
}
function verifyCopy(e,id,digest,purpose,root){
 if(!e||e.archiveId!==id||e.digest!==digest||e.purpose!==purpose)throw bad();
 return readMedicalEnvelope(e,root);
}
export async function verifyMedicalCopies(providers,{archiveId,digest,purpose},root){
 if(providers.length!==2||new Set(providers.map(p=>p.name)).size!==2||!providers.some(p=>p.name==='d1')||!providers.some(p=>p.name==='drive'))throw bad();
 const copies=await Promise.all(providers.map(async p=>verifyCopy(await p.get(archiveId,purpose),archiveId,digest,purpose,root)));
 if(canonical(copies[0])!==canonical(copies[1]))throw bad();return copies[0];
}
export async function writeMedicalCopies(providers,e,root){
 if(providers.length!==2||new Set(providers.map(p=>p.name)).size!==2||!providers.some(p=>p.name==='d1')||!providers.some(p=>p.name==='drive'))throw bad();
 readMedicalEnvelope(e,root);
 await Promise.all(providers.map(async p=>{
  const previous=await p.get(e.archiveId,e.purpose);
  if(previous){verifyCopy(previous,e.archiveId,e.digest,e.purpose,root);return;}
  await p.ensureCapacity();await p.put(e);
 }));
 return verifyMedicalCopies(providers,e,root);
}
export async function readOneMedicalCopy(providers,manifest,root){
 for(const p of providers)try{return verifyCopy(await p.get(manifest.archiveId,'visit'),manifest.archiveId,manifest.digest,'visit',root)}catch{}
 throw bad();
}
const timeout=()=>AbortSignal.timeout(10000);
export function medicalD1(env=process.env,request=fetch){
 const {CLOUDFLARE_ACCOUNT_ID:a,CLOUDFLARE_DATABASE_ID:d,CLOUDFLARE_API_TOKEN:t}=env;
 if(!a||!d||!t)throw bad();
 const base='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(a)+'/d1/database/'+encodeURIComponent(d);
 const headers={Authorization:'Bearer '+t};
 async function sql(query,params=[]){const r=await request(base+'/query',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({sql:query,params}),cache:'no-store',redirect:'error',signal:timeout()});const data=await r.json();if(!r.ok||!data.success||!data.result?.[0]?.success)throw bad();return data.result[0].results||[]}
 return {name:'d1',
  async provision(){await sql("CREATE TABLE IF NOT EXISTS clinic_medical_archive_v1 (archive_id TEXT PRIMARY KEY,purpose TEXT NOT NULL CHECK (purpose IN ('synthetic','visit')),digest TEXT NOT NULL,ciphertext TEXT NOT NULL,created_at TEXT NOT NULL)")},
  async ensureCapacity(){const r=await request(base,{headers,cache:'no-store',redirect:'error',signal:timeout()}),v=await r.json(),limit=Number(env.CLINIC_D1_CAPACITY_BYTES),used=v?.result?.file_size;if(!r.ok||!v.success||!Number.isSafeInteger(limit)||limit<=0||!Number.isSafeInteger(used)||used<0||used+100000>=limit*.9)throw bad()},
  async get(id,purpose){if(!hex.test(id)||!['visit','synthetic'].includes(purpose))throw bad();const rows=await sql('SELECT archive_id,purpose,digest,ciphertext FROM clinic_medical_archive_v1 WHERE archive_id=?',[id]);if(!rows.length)return null;const r=rows[0];if(rows.length!==1||r.purpose!==purpose)throw bad();const e={version:1,archiveId:r.archive_id,purpose:r.purpose,digest:r.digest,ciphertext:r.ciphertext};if(!valid(e))throw bad();return e},
  async put(e){if(!valid(e))throw bad();await sql('INSERT INTO clinic_medical_archive_v1(archive_id,purpose,digest,ciphertext,created_at) VALUES(?,?,?,?,?) ON CONFLICT(archive_id) DO NOTHING',[e.archiveId,e.purpose,e.digest,e.ciphertext,new Date().toISOString()])}
 };
}
export async function medicalDrive(connection,env=process.env,request=fetch){
 if(!connection||!fid.test(connection.folder_id||''))throw bad();
 const c=driveConfig(env),expected=authorizedDriveEmail(c,connection.encrypted_refresh_token);if(!expected)throw bad();
 const t=await refresh(c,unprotectToken(c,connection.encrypted_refresh_token),request);
 await verifyDriveAccount(t.access_token,expected,request);await chooseFolder({...c,folderId:connection.folder_id},t.access_token,false,request);
 const folder=connection.folder_id,base='https://www.googleapis.com/drive/v3',upload='https://www.googleapis.com/upload/drive/v3/files';
 const props=(id,purpose)=>({clinicRecordType:'clinic-medical-archive-v1',clinicArchiveId:id,clinicPurpose:purpose});
 async function api(url,opts={}){const r=await request(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+t.access_token},cache:'no-store',redirect:'error',signal:timeout()});if(!r.ok)throw bad();return r}
 const fields='id,mimeType,trashed,parents,appProperties,size';
 function metaOK(f,id,purpose){return fid.test(f?.id||'')&&f.mimeType==='application/octet-stream'&&f.trashed===false&&f.parents?.length===1&&f.parents[0]===folder&&Object.entries(props(id,purpose)).every(([k,v])=>f.appProperties?.[k]===v)&&/^\d{1,6}$/.test(String(f.size??''))&&Number(f.size)<=83000}
 return {name:'drive',
  async ensureCapacity(){const x=await(await api(base+'/about?fields='+encodeURIComponent('storageQuota(limit,usage)'))).json(),limit=Number(x.storageQuota?.limit),used=Number(x.storageQuota?.usage);if(!Number.isSafeInteger(limit)||!Number.isSafeInteger(used)||limit<=0||used<0||used+100000>=limit*.9)throw bad()},
  async get(id,purpose){
   if(!hex.test(id)||!['visit','synthetic'].includes(purpose))throw bad();
   const q="'"+folder+"' in parents and trashed = false and "+Object.entries(props(id,purpose)).map(([k,v])=>"appProperties has { key='"+k+"' and value='"+v+"' }").join(' and ');
   const x=await(await api(base+'/files?'+new URLSearchParams({q,spaces:'drive',fields:'nextPageToken,files('+fields+')',pageSize:'5'}))).json();if(x.nextPageToken||!Array.isArray(x.files)||x.files.length>1)throw bad();if(!x.files.length)return null;
   const f=x.files[0];if(!metaOK(f,id,purpose))throw bad();
   const m=await(await api(base+'/files/'+encodeURIComponent(f.id)+'?fields='+encodeURIComponent(fields))).json();if(!metaOK(m,id,purpose)||m.id!==f.id)throw bad();
   const data=await(await api(base+'/files/'+encodeURIComponent(f.id)+'?alt=media')).text();if(Buffer.byteLength(data)>83000||Buffer.byteLength(data)!==Number(m.size))throw bad();
   const e=JSON.parse(data);if(!valid(e)||e.archiveId!==id||e.purpose!==purpose)throw bad();return e;
  },
  async put(e){
   if(!valid(e))throw bad();const meta={name:'clinic-archive-'+e.archiveId+'.enc',parents:[folder],mimeType:'application/octet-stream',appProperties:props(e.archiveId,e.purpose)};
   const boundary='clinic_'+randomUUID().replaceAll('-','');
   const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/octet-stream\r\n\r\n'+JSON.stringify(e)+'\r\n--'+boundary+'--\r\n';
   const r=await(await api(upload+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();if(!fid.test(r.id||''))throw bad();
  }
 };
}
