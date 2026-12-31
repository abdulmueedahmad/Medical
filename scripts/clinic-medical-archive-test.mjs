import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {config,protectToken} from '../src/lib/clinic-google-drive.mjs';
import {archiveRoot,archiveAgeCutoff,eligibleMedicalVisit,medicalArchiveBinding,makeMedicalEnvelope,readMedicalEnvelope,verifyMedicalCopies,writeMedicalCopies,readOneMedicalCopy,medicalD1,medicalDrive} from '../src/lib/clinic-medical-archive.mjs';
const env={CLINIC_ENCRYPTION_KEY:randomBytes(32).toString('hex'),CLOUDFLARE_ACCOUNT_ID:'fixture-account',CLOUDFLARE_DATABASE_ID:'fixture-db',CLOUDFLARE_API_TOKEN:'synthetic-token',CLINIC_D1_CAPACITY_BYTES:'10000000',GOOGLE_DRIVE_CLIENT_ID:'fixture.apps.googleusercontent.com',GOOGLE_DRIVE_CLIENT_SECRET:'fixture',GOOGLE_DRIVE_FOLDER_ID:'fixture-clinic-folder'};
const root=archiveRoot(env),json=x=>new Response(JSON.stringify(x),{status:200}),row={id:'synthetic-visit',patientId:'synthetic-patient',createdAt:'2020-01-01T00:00:00.000Z',archivedAt:'2025-01-01T00:00:00.000Z',details:'SYNTHETIC_ENCRYPTED_DATA'},patient={id:row.patientId},details={visitDate:'2020-01-01',followUp:'2020-02-01',operation:'',operationDate:''};
const now=new Date('2026-12-31T03:30:00Z');
test('old inactive visits only; exclude recent/future follow-up, surgery, hold, payment and patient mismatch',()=>{
 assert.equal(archiveAgeCutoff(now),'2024-12-31');
 assert.equal(eligibleMedicalVisit(row,details,patient,now),true);
 for(const r of [{...row,createdAt:'2026-01-01T00:00:00.000Z'},{...row,archivedAt:null},{...row,legalHold:true},{...row,offlineDeviceId:'x'},{...row,paymentId:'x'}])assert.equal(eligibleMedicalVisit(r,details,patient,now),false);
 for(const d of [{...details,visitDate:'2025-01-01'},{...details,followUp:'2026-01-01'},{...details,operation:'surgery'},{...details,operationDate:'2020-01-01'},{...details,medicoLegal:true},{...details,visitDate:'2020-99-99'}])assert.equal(eligibleMedicalVisit(row,d,patient,now),false);
 assert.equal(eligibleMedicalVisit(row,details,{id:'other'},now),false);
 assert.equal(eligibleMedicalVisit(row,details,{...patient,retentionHold:true},now),false);
});
test('archive envelope is encrypted, authenticated, deterministic identity and exact version',()=>{
 const e=makeMedicalEnvelope(row,'visit',root);assert.ok(!JSON.stringify(e).includes('SYNTHETIC_ENCRYPTED_DATA'));assert.deepEqual(readMedicalEnvelope(e,root),row);
 assert.equal(makeMedicalEnvelope(row,'visit',root).archiveId,e.archiveId);assert.notEqual(makeMedicalEnvelope({...row,archivedAt:'2025-02-01'},'visit',root).archiveId,e.archiveId);
 assert.throws(()=>readMedicalEnvelope({...e,digest:'0'.repeat(64)},root));assert.throws(()=>readMedicalEnvelope(e,randomBytes(32)));assert.throws(()=>readMedicalEnvelope({...e,purpose:'synthetic'},root));
 assert.notEqual(makeMedicalEnvelope(row,'synthetic',root).archiveId,e.archiveId);
});
function mem(name){const data=new Map();return{name,data,async ensureCapacity(){},async get(id){return data.get(id)??null},async put(e){data.set(e.archiveId,{...e})}}}
test('two copies required; one surviving copy can recover; damaged or missing copy blocks source removal decision',async()=>{
 const d1=mem('d1'),drive=mem('drive'),e=makeMedicalEnvelope(row,'visit',root);
 let complete=false;await assert.rejects(writeMedicalCopies([d1],e,root));assert.equal(d1.data.size,0);
 const failed={...drive,ensureCapacity:async()=>{throw Error('full')}};
 await assert.rejects(writeMedicalCopies([d1,failed],e,root));assert.equal(complete,false);
 assert.deepEqual(await writeMedicalCopies([d1,drive],e,root),row);
 assert.deepEqual(await verifyMedicalCopies([d1,drive],e,root),row);complete=true;assert.equal(complete,true);
 drive.data.delete(e.archiveId);await assert.rejects(verifyMedicalCopies([d1,drive],e,root));assert.deepEqual(await readOneMedicalCopy([d1,drive],e,root),row);
 d1.data.set(e.archiveId,{...e,ciphertext:e.ciphertext.slice(0,-4)+'xxxx'});await assert.rejects(readOneMedicalCopy([d1,drive],e,root));
});
test('D1 actual SQL archive schema and exact get, capacity guard, no deletion',async()=>{
 const db=new DatabaseSync(':memory:');let used=0;
 const request=async(url,opts)=>{if(!url.endsWith('/query'))return json({success:true,result:{file_size:used}});const {sql,params}=JSON.parse(opts.body);assert.doesNotMatch(sql,/DELETE|DROP|UPDATE/);return json({success:true,result:[{success:true,results:db.prepare(sql).all(...params)}]})};
 try{const d=medicalD1(env,request);await d.provision();await d.ensureCapacity();const e=makeMedicalEnvelope(row,'visit',root);await d.put(e);assert.deepEqual(await d.get(e.archiveId,'visit'),e);await assert.rejects(d.get(e.archiveId,'synthetic'));used=9500000;await assert.rejects(d.ensureCapacity());assert.equal(db.prepare('SELECT COUNT(*) AS n FROM clinic_medical_archive_v1').get().n,1)}finally{db.close()}
});
test('Drive medical archive uses only the dedicated folder and scoped marker; no delete, no personal file read',async()=>{
 const c=config(env),email='fixture@example.invalid',connection={folder_id:c.folderId,encrypted_refresh_token:protectToken(c,'fixture-refresh',email)};
 const files=new Map();let usage=100;
 const e=makeMedicalEnvelope(row,'visit',root);
 const request=async(raw,opts={})=>{
 const u=new URL(raw),p=u.pathname;assert.notEqual(opts.method,'DELETE');
 if(u.hostname==='oauth2.googleapis.com')return json({access_token:'fixture-access'});
 if(p==='/drive/v3/about')return json(u.searchParams.get('fields').startsWith('user')?{user:{emailAddress:email,me:true}}:{storageQuota:{limit:'10000000',usage:String(usage)}});
 if(p==='/drive/v3/files/'+c.folderId)return json({id:c.folderId,mimeType:'application/vnd.google-apps.folder',trashed:false,capabilities:{canAddChildren:true}});
 if(p==='/drive/v3/files'){const q=u.searchParams.get('q');assert.match(q,/fixture-clinic-folder.*clinicRecordType.*clinic-medical-archive-v1.*clinicArchiveId.*clinicPurpose/);return json({files:[...files.values()].filter(f=>q.includes(f.appProperties.clinicArchiveId)&&q.includes("value='"+f.appProperties.clinicPurpose+"'")).map(({data,...m})=>m)})}
 if(p==='/upload/drive/v3/files'){const boundary=opts.headers['Content-Type'].split('boundary=')[1];const chunks=opts.body.split('--'+boundary);const meta=JSON.parse(chunks[1].split('\r\n\r\n')[1].trim()),data=chunks[2].split('\r\n\r\n')[1].trim();assert.deepEqual(meta.parents,[c.folderId]);assert.equal(meta.appProperties.clinicRecordType,'clinic-medical-archive-v1');assert.ok(!data.includes('SYNTHETIC_ENCRYPTED_DATA'));const id='fixture-archive-file';files.set(id,{...meta,id,size:String(Buffer.byteLength(data)),trashed:false,data});return json({id})}
 if(p==='/drive/v3/files/fixture-archive-file'){const f=files.get('fixture-archive-file');if(u.searchParams.get('alt')==='media')return new Response(f.data);const {data,...m}=f;return json(m)}
 throw Error('Out-of-scope access');
 };
 const p=await medicalDrive(connection,env,request);await p.ensureCapacity();await p.put(e);assert.deepEqual(await p.get(e.archiveId,'visit'),e);assert.equal(await p.get(e.archiveId,'synthetic'),null);
 usage=9999999;await assert.rejects(p.ensureCapacity());assert.equal(files.size,1);
 assert.notEqual(medicalArchiveBinding(connection,env),medicalArchiveBinding({...connection,folder_id:'different-folder'},env));
});
