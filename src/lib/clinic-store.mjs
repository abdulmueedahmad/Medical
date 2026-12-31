import {liveGatewayLedger} from './clinic-gateway-live-ledger.mjs';
import {liveGatewayCredentials} from './clinic-gateway-live-credentials.mjs';
import {paymentNotificationOutbox} from './clinic-payment-notifications.mjs';
import {previewGatewayLedger} from './clinic-gateway-preview-ledger.mjs';
import {previewTechnicalMaintenance,reclaimTechnicalMaintenance} from './clinic-database-maintenance.mjs';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
let promise;
export async function store(){if(!promise)promise=connect().catch(e=>{promise=undefined;throw e});return promise}
async function connect(){
 if(process.env.DATABASE_URL)return connectPostgres();
 if(process.env.VERCEL)throw Error('PostgreSQL configuration required on hosted deployments');
 if(process.env.MONGODB_URI){
 const {MongoClient}=await import('mongodb');const client=await new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000}).connect();const db=client.db(process.env.MONGODB_DB||'clinic_management_v1');
 await db.collection('appointments').createIndex({queueNumber:1},{unique:true,partialFilterExpression:{queueNumber:{$type:'number'}}});
 await db.collection('appointments').createIndex({dayKey:1},{unique:true,partialFilterExpression:{dayKey:{$type:'string'}}});
 await db.collection('appointments').createIndex({activeKey:1},{unique:true,partialFilterExpression:{activeKey:{$type:'string'}}});
 await db.collection('appointments').createIndex({slot:1},{unique:true,partialFilterExpression:{status:'approved'}});
 for(const n of ['appointments','reviews','patients','records','audit','sessions','rate']) await db.collection(n).createIndex({id:1},{unique:true});
 await db.collection('sessions').createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection('rate').createIndex({expiresAt:1},{expireAfterSeconds:0});
 await db.collection('records').createIndex({patientId:1,createdAt:-1});await db.collection('appointments').createIndex({createdAt:-1});await db.collection('reviews').createIndex({status:1,createdAt:-1});
 const control=db.collection('queue_control');await control.updateOne({_id:'queue'},{$setOnInsert:{number:0,version:0}},{upsert:true});
 if(await db.collection('appointments').countDocuments({queueNumber:{$exists:false}},{limit:1}))throw Error('Legacy appointments require queue migration before upgrade');
 const adapter=(session)=>{const opts=session?{session}:{};return {insert:async(n,d)=>{await db.collection(n).insertOne({...d},opts);return d},get:async(n,id)=>db.collection(n).findOne({id},{...opts,projection:{_id:0}}),list:async(n,filter={},limit=200,offset=0)=>db.collection(n).find(filter,{...opts,projection:{_id:0}}).sort(n==='appointments'?{queueNumber:1}:{createdAt:-1,id:-1}).skip(offset).limit(limit).toArray(),update:async(n,id,changes,expected={})=>{const r=await db.collection(n).updateOne({id,...expected},{$set:changes},opts);return r.matchedCount===1},remove:async(n,id)=>db.collection(n).deleteOne({id},opts),nextQueue:async()=>{const r=await control.findOneAndUpdate({_id:'queue'},{$inc:{number:1}},{...opts,returnDocument:'after'});return r.number}}};
 const root=adapter();root.queueTransaction=async fn=>{const session=client.startSession();try{return await session.withTransaction(async()=>{await control.updateOne({_id:'queue'},{$inc:{version:1}},{session});return fn(adapter(session))})}finally{await session.endSession()}};return root;
 }
 if(process.env.VERCEL||process.env.CLINIC_REQUIRE_MONGO==='1')throw Error('Persistent MongoDB configuration required on hosted deployments');
 const filename=resolve(process.env.CLINIC_SQLITE_PATH||'data/clinic.sqlite');mkdirSync(dirname(filename),{recursive:true,mode:0o700});const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite');const db=new DatabaseSync(filename);db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS clinic_items (kind TEXT NOT NULL,id TEXT NOT NULL,doc TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE UNIQUE INDEX IF NOT EXISTS clinic_slots ON clinic_items(json_extract(doc,'$.slot')) WHERE kind='appointments' AND json_extract(doc,'$.status')='approved'; CREATE INDEX IF NOT EXISTS clinic_kind_date ON clinic_items(kind,json_extract(doc,'$.createdAt')); CREATE INDEX IF NOT EXISTS clinic_patient_records ON clinic_items(kind,json_extract(doc,'$.patientId'));`);
 db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS clinic_queue ON clinic_items(json_extract(doc,'$.queueNumber')) WHERE kind='appointments'; CREATE UNIQUE INDEX IF NOT EXISTS clinic_day ON clinic_items(json_extract(doc,'$.dayKey')) WHERE kind='appointments'; CREATE UNIQUE INDEX IF NOT EXISTS clinic_active ON clinic_items(json_extract(doc,'$.activeKey')) WHERE kind='appointments'; CREATE TABLE IF NOT EXISTS clinic_queue_counter (id INTEGER PRIMARY KEY, number INTEGER NOT NULL); INSERT OR IGNORE INTO clinic_queue_counter VALUES(1,0);`);
 if(db.prepare("SELECT 1 FROM clinic_items WHERE kind='appointments' AND json_extract(doc,'$.queueNumber') IS NULL LIMIT 1").get())throw Error('Legacy appointments require queue migration before upgrade');
 const where=(filter)=>Object.keys(filter).map(k=>{if(!/^[A-Za-z]+$/.test(k))throw Error('Invalid field');return `json_extract(doc,'$.${k}') = ?`}).join(' AND ');
 const safe=d=>JSON.stringify(d);const root={insert:async(n,d)=>{db.prepare('INSERT INTO clinic_items VALUES(?,?,?)').run(n,d.id,safe(d));return d},get:async(n,id)=>{const r=db.prepare('SELECT doc FROM clinic_items WHERE kind=? AND id=?').get(n,id);return r?JSON.parse(r.doc):null},list:async(n,f={},limit=200,offset=0)=>db.prepare('SELECT doc FROM clinic_items WHERE kind=?'+(Object.keys(f).length?' AND '+where(f):'')+(n==='appointments'?" ORDER BY json_extract(doc,'$.queueNumber') ASC LIMIT ? OFFSET ?":" ORDER BY json_extract(doc,'$.createdAt') DESC,id DESC LIMIT ? OFFSET ?")).all(n,...Object.values(f),limit,offset).map(r=>JSON.parse(r.doc)),update:async(n,id,c,e={})=>{const r=db.prepare('UPDATE clinic_items SET doc=json_patch(doc,?) WHERE kind=? AND id=?'+(Object.keys(e).length?' AND '+where(e):'')).run(safe(c),n,id,...Object.values(e));return r.changes===1},remove:async(n,id)=>db.prepare('DELETE FROM clinic_items WHERE kind=? AND id=?').run(n,id),nextQueue:async()=>db.prepare('UPDATE clinic_queue_counter SET number=number+1 WHERE id=1 RETURNING number').get().number};
 let tail=Promise.resolve();const serialize=fn=>{const run=tail.then(fn);tail=run.catch(()=>{});return run};const outer=Object.fromEntries(Object.entries(root).map(([k,f])=>[k,(...args)=>serialize(()=>f(...args))]));outer.queueTransaction=fn=>serialize(async()=>{db.exec('BEGIN IMMEDIATE');try{const result=await fn(root);db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}});return outer;
}
// PostgreSQL uses the pre-provisioned clinic tables and a limited-permission app role.
async function connectPostgres(){
 const {default:postgres}=await import('postgres');
 const sql=postgres(process.env.DATABASE_URL,{ssl:'require',max:2,connect_timeout:10,idle_timeout:20,prepare:false});
 try{
 const [ready]=await sql`SELECT number FROM public.clinic_queue_counter WHERE id=1`;
 if(!ready)throw Error('Clinic schema not initialized');
 }catch(e){await sql.end({timeout:1});throw e}
 const adapter=q=>({
  insert:async(n,d)=>{await q`INSERT INTO public.clinic_items(kind,id,doc) VALUES (${n},${d.id},${q.json(JSON.parse(JSON.stringify(d)))})`;return d},
  get:async(n,id)=>{const [r]=await q`SELECT doc FROM public.clinic_items WHERE kind=${n} AND id=${id}`;return r?.doc??null},
  list:async(n,f={},limit=200,offset=0)=>{
   const order=n==='appointments'?q`(doc->>'queueNumber')::bigint ASC`:q`doc->>'createdAt' DESC,id DESC`;
   const rows=await q`SELECT doc FROM public.clinic_items WHERE kind=${n} AND doc @> ${q.json(f)} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`;return rows.map(r=>r.doc)
  },
  update:async(n,id,c,e={})=>{const rows=await q`UPDATE public.clinic_items SET doc=doc || ${q.json(JSON.parse(JSON.stringify(c)))} WHERE kind=${n} AND id=${id} AND doc @> ${q.json(e)} RETURNING id`;return rows.length===1},
  remove:async(n,id)=>{await q`DELETE FROM public.clinic_items WHERE kind=${n} AND id=${id}`},
  nextQueue:async()=>{const [r]=await q`UPDATE public.clinic_queue_counter SET number=number+1 WHERE id=1 RETURNING number`;const value=Number(r.number);if(!Number.isSafeInteger(value))throw Error('Queue number overflow');return value}
 });
 const root=adapter(sql);
 if(process.env.VERCEL_ENV==='production'){
  root.liveGatewayCredentials=liveGatewayCredentials(sql);
  root.liveGatewayLedger=liveGatewayLedger(sql);
 }
 root.paymentNotificationOutbox=paymentNotificationOutbox(sql);
 root.driveConnection=async()=>{const [r]=await sql`SELECT folder_id, encrypted_refresh_token, verified_at FROM public.clinic_google_drive_connection WHERE id=1`;return r??null};
 root.storageCapacityBytes=async()=>{const [r]=await sql`SELECT pg_database_size(current_database())::text AS bytes`;return Number(r.bytes)};
 root.storageMetrics=async()=>{
  const [size]=await sql`SELECT pg_database_size(current_database())::text AS bytes,pg_total_relation_size('public.clinic_items')::text AS item_bytes`;
  const counts=await sql`SELECT kind,count(*)::text AS count FROM public.clinic_items GROUP BY kind`;
  return {usedBytes:Number(size.bytes),itemBytes:Number(size.item_bytes),counts:Object.fromEntries(counts.map(r=>[r.kind,Number(r.count)]))};
 };
 root.maintenancePreview=()=>previewTechnicalMaintenance(sql);
 root.maintenanceReclaim=cutoff=>reclaimTechnicalMaintenance(sql,cutoff);
 if(process.env.VERCEL_ENV==='preview')root.gatewayPreviewLedger=previewGatewayLedger(sql);
 root.gatewayPreviewLoad=async(provider)=>{const [r]=await sql`SELECT encrypted_credentials FROM public.clinic_gateway_preview_config WHERE provider=${provider}`;return r?.encrypted_credentials??null};
 root.gatewayPreviewList=async()=>sql`SELECT provider,updated_at AS "updatedAt" FROM public.clinic_gateway_preview_config ORDER BY provider`;
 root.gatewayPreviewSave=async(provider,encrypted)=>{await sql`INSERT INTO public.clinic_gateway_preview_config(provider,encrypted_credentials) VALUES (${provider},${encrypted}) ON CONFLICT(provider) DO UPDATE SET encrypted_credentials=EXCLUDED.encrypted_credentials,updated_at=now()`};
 root.staffPassword=async role=>{const [r]=await sql`SELECT password_hash FROM public.clinic_staff_credentials WHERE role=${role}`;return r?.password_hash??null};
 root.createStaffPassword=async(role,passwordHash,contactEncrypted=null)=>{const r=await sql`INSERT INTO public.clinic_staff_credentials(role,password_hash,recovery_email_encrypted) VALUES (${role},${passwordHash},${contactEncrypted}) ON CONFLICT(role) DO NOTHING RETURNING role`;return r.length===1};
 root.activateStaffInvitation=async({role,passwordHash,inviteHash,session,auditEvent})=>sql.begin(async tx=>{
  // Use the existing audit kind, permitted by the production schema.
  // A deterministic audit ID preserves single-use enforcement even if credentials are later removed.
  const markerId='staff-invitation:'+inviteHash;
  const [previous]=await tx`SELECT id FROM public.clinic_items WHERE (kind='audit' AND id=${markerId}) OR (kind='staff_invitation_used' AND id=${inviteHash}) LIMIT 1`;
  if(previous)return false;
  const created=await tx`INSERT INTO public.clinic_staff_credentials(role,password_hash) VALUES (${role},${passwordHash}) ON CONFLICT(role) DO NOTHING RETURNING role`;
  if(!created.length)return false;
  const used=await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${markerId},${tx.json({...auditEvent,id:markerId})}) ON CONFLICT(kind,id) DO NOTHING RETURNING id`;
  if(!used.length)throw Error('Invitation was already consumed');
  const db=adapter(tx);await db.insert('sessions',session);return true;
 });
 root.resetStaffPasswordByPhone=async(role,expectedHash,passwordHash)=>sql.begin(async tx=>{
  const changed=await tx`UPDATE public.clinic_staff_credentials SET password_hash=${passwordHash} WHERE role=${role} AND password_hash=${expectedHash} RETURNING role`;
  if(!changed.length)return false;
  await tx`DELETE FROM public.clinic_items WHERE kind='sessions' AND doc->>'role'=${role}`;
  if(role==='doctor'){
   const [registry]=await tx`SELECT to_regclass('public.clinic_offline_devices') AS name`;
   if(registry?.name)await tx`UPDATE public.clinic_offline_devices SET revoked_at=now() WHERE role='doctor' AND revoked_at IS NULL`;
  }
  return true;
 });
 root.staffRecovery=async role=>{const [r]=await sql`SELECT recovery_email_encrypted,recovery_verified_at FROM public.clinic_staff_credentials WHERE role=${role}`;return r?.recovery_verified_at?r.recovery_email_encrypted:null};
 root.issueStaffChallenge=async({role,purpose,challengeId,emailEncrypted,otpHash})=>{
 const rows=await sql`INSERT INTO public.clinic_staff_challenges(role,purpose,challenge_id,email_encrypted,otp_hash,expires_at) VALUES (${role},${purpose},${challengeId},${emailEncrypted},${otpHash},now()+interval '10 minutes') ON CONFLICT(role,purpose) DO UPDATE SET challenge_id=EXCLUDED.challenge_id,email_encrypted=EXCLUDED.email_encrypted,otp_hash=EXCLUDED.otp_hash,issued_at=now(),expires_at=EXCLUDED.expires_at,attempts=0,consumed=false WHERE clinic_staff_challenges.issued_at<=now()-interval '60 seconds' RETURNING challenge_id`;return rows.length===1};
 root.enrollStaffRecovery=async({role,challengeId,otpHash,expectedHash})=>sql.begin(async tx=>{
 const [row]=await tx`SELECT * FROM public.clinic_staff_challenges WHERE role=${role} AND purpose='setup' AND challenge_id=${challengeId} AND NOT consumed AND attempts<5 AND expires_at>now() FOR UPDATE`;
 if(!row)return false;
 if(row.otp_hash!==otpHash){await tx`UPDATE public.clinic_staff_challenges SET attempts=attempts+1 WHERE role=${role} AND purpose='setup'`;return false}
 const changed=await tx`UPDATE public.clinic_staff_credentials SET recovery_email_encrypted=${row.email_encrypted},recovery_verified_at=now() WHERE role=${role} AND password_hash=${expectedHash} RETURNING role`;
 if(!changed.length)return false;
 await tx`UPDATE public.clinic_staff_challenges SET consumed=true WHERE role=${role} AND purpose='setup'`;
 return true;
 });
 root.finishStaffChallenge=async({role,purpose,challengeId,otpHash,passwordHash,expectedHash})=>sql.begin(async tx=>{
 const [row]=await tx`SELECT * FROM public.clinic_staff_challenges WHERE role=${role} AND purpose=${purpose} AND challenge_id=${challengeId} AND NOT consumed AND attempts<5 AND expires_at>now() FOR UPDATE`;
 if(!row)return false;
 if(!row.otp_hash.split('.').includes(otpHash)){await tx`UPDATE public.clinic_staff_challenges SET attempts=attempts+1 WHERE role=${role} AND purpose=${purpose}`;return false}
 if(purpose==='setup'){
 const created=await tx`INSERT INTO public.clinic_staff_credentials(role,password_hash,recovery_email_encrypted,recovery_verified_at) VALUES (${role},${passwordHash},${row.email_encrypted},now()) ON CONFLICT(role) DO NOTHING RETURNING role`;if(!created.length)return false;
 }else{
 const changed=await tx`UPDATE public.clinic_staff_credentials SET password_hash=${passwordHash} WHERE role=${role} AND password_hash=${expectedHash} AND recovery_verified_at IS NOT NULL AND recovery_email_encrypted=${row.email_encrypted} RETURNING role`;if(!changed.length)return false;
 await tx`DELETE FROM public.clinic_items WHERE kind='sessions' AND doc->>'role'=${role}`;
 // Password recovery invalidates offline device authorization as well as online sessions.
 // Older installations may not have the optional offline registry provisioned yet.
 if(role==='doctor'){
  const [registry]=await tx`SELECT to_regclass('public.clinic_offline_devices') AS name`;
  if(registry?.name)await tx`UPDATE public.clinic_offline_devices SET revoked_at=now() WHERE role='doctor' AND revoked_at IS NULL`;
 }

 }
 await tx`UPDATE public.clinic_staff_challenges SET consumed=true WHERE role=${role} AND purpose=${purpose}`;return true});
 // Device registration is restricted to a current doctor session and a current password.
 root.registerOfflineDevice=async({sessionId,passwordHash,deviceId,tokenHash,label,auditEvent})=>sql.begin(async tx=>{
 const [credential]=await tx`SELECT role FROM public.clinic_staff_credentials WHERE role='doctor' AND password_hash=${passwordHash} FOR UPDATE`;
 if(!credential)return null;
 const [session]=await tx`SELECT doc FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' FOR SHARE`;
 if(!session||Date.parse(session.doc.expiresAt)<=Date.now())return null;
 const [count]=await tx`SELECT count(*)::int AS count FROM public.clinic_offline_devices WHERE role='doctor' AND revoked_at IS NULL AND expires_at>now()`;
 if(count.count>=3)return {status:'limit'};
 const [device]=await tx`INSERT INTO public.clinic_offline_devices(device_id,role,token_hash,label,expires_at) VALUES (${deviceId},'doctor',${tokenHash},${label},now()+interval '7 days') RETURNING device_id,label,created_at,expires_at`;
 await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${auditEvent.id},${tx.json(auditEvent)})`;
 return {status:'registered',device};
 });
 // Renew expired but not revoked devices. Preserve their ID so pending visits retain idempotency.
 root.renewOfflineDevice=async({sessionId,passwordHash,deviceId,tokenHash,auditEvent})=>sql.begin(async tx=>{
 const [credential]=await tx`SELECT role FROM public.clinic_staff_credentials WHERE role='doctor' AND password_hash=${passwordHash} FOR UPDATE`;
 if(!credential)return {status:'unauthorized'};
 const [session]=await tx`SELECT doc FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' FOR SHARE`;
 if(!session||Date.parse(session.doc.expiresAt)<=Date.now())return {status:'unauthorized'};
 const [device]=await tx`SELECT device_id,expires_at FROM public.clinic_offline_devices WHERE device_id=${deviceId} AND role='doctor' AND token_hash=${tokenHash} AND revoked_at IS NULL FOR UPDATE`;
 if(!device)return {status:'unauthorized'};
 if(Date.parse(device.expires_at)<=Date.now()){
 const [count]=await tx`SELECT count(*)::int AS count FROM public.clinic_offline_devices WHERE role='doctor' AND revoked_at IS NULL AND expires_at>now()`;
 if(count.count>=3)return {status:'limit'};
 }
 const [updated]=await tx`UPDATE public.clinic_offline_devices SET expires_at=now()+interval '7 days' WHERE device_id=${deviceId} RETURNING device_id,label,expires_at`;
 await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${auditEvent.id},${tx.json(auditEvent)})`;
 return {status:'renewed',device:updated};
 });
 root.listOfflineDevices=async()=>sql`SELECT device_id,label,created_at,expires_at,revoked_at FROM public.clinic_offline_devices WHERE role='doctor' ORDER BY created_at DESC LIMIT 100`;
 root.revokeOfflineDevice=async({sessionId,passwordHash,deviceId,auditEvent})=>sql.begin(async tx=>{
 const [credential]=await tx`SELECT role FROM public.clinic_staff_credentials WHERE role='doctor' AND password_hash=${passwordHash} FOR UPDATE`;
 if(!credential)return false;
 const [session]=await tx`SELECT doc FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' FOR SHARE`;
 if(!session||Date.parse(session.doc.expiresAt)<=Date.now())return false;
 const rows=await tx`UPDATE public.clinic_offline_devices SET revoked_at=now() WHERE role='doctor' AND device_id=${deviceId} AND revoked_at IS NULL RETURNING device_id`;
 if(!rows.length)return false;
 await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${auditEvent.id},${tx.json(auditEvent)})`;
 return true;
 });
 // Offline sync is opt-in and requires a separately provisioned device registry.
 // Only acknowledge a record after its encrypted contents and audit event commit atomically.
 root.syncOfflineHistory=async({sessionId,deviceId,deviceTokenHash,record,auditEvent})=>sql.begin(async tx=>{
 const [session]=await tx`SELECT doc FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' FOR SHARE`;
 if(!session||Date.parse(session.doc.expiresAt)<=Date.now())return {status:'unauthorized'};
 const [device]=await tx`SELECT device_id FROM public.clinic_offline_devices WHERE device_id=${deviceId} AND role='doctor' AND token_hash=${deviceTokenHash} AND revoked_at IS NULL AND expires_at>now() FOR UPDATE`;
 if(!device)return {status:'unauthorized'};
 const [patient]=await tx`SELECT id FROM public.clinic_items WHERE kind='patients' AND id=${record.patientId} FOR SHARE`;
 if(!patient)return {status:'missing_patient'};
 const rows=await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('records',${record.id},${tx.json(record)}) ON CONFLICT(kind,id) DO NOTHING RETURNING id`;
 if(!rows.length){
 const [existing]=await tx`SELECT doc FROM public.clinic_items WHERE kind='records' AND id=${record.id}`;
 if(existing?.doc?.offlineDeviceId!==deviceId||existing?.doc?.offlinePayloadHash!==record.offlinePayloadHash||existing?.doc?.patientId!==record.patientId)return {status:'conflict'};
 return {status:'already_saved',id:record.id};
 }
 await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('audit',${auditEvent.id},${tx.json(auditEvent)})`;
 return {status:'saved',id:record.id};
 });
 root.medicalArchivePatientClear=async patientId=>{
  const [blocked]=await sql`SELECT id FROM public.clinic_items WHERE kind='appointments' AND doc->>'patientId'=${patientId} AND (doc->>'status' IN ('pending','approved') OR doc->>'appointmentType'='surgery' OR COALESCE(doc->>'paymentStatus','') NOT IN ('','not_required','not_applicable','unpaid','none')) LIMIT 1`;
  return !blocked;
 };
 root.medicalArchivePolicyWrite=({sessionId,connection,event})=>sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(73168113)`;
  const [session]=await tx`SELECT id FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' AND (doc->>'expiresAt')::timestamptz>now() FOR SHARE`;
  if(!session)return false;
  if(event.enabled){const [conn]=await tx`SELECT folder_id,encrypted_refresh_token FROM public.clinic_google_drive_connection WHERE id=1 FOR SHARE`;if(conn?.folder_id!==connection?.folder_id||conn?.encrypted_refresh_token!==connection?.encrypted_refresh_token)return false;}
  await adapter(tx).insert('audit',event);return true;
 });
 // The only browser medical archive removal: exact authenticated archived row,
 // matching patient, signed-in doctor, current destination, immutable copies
 // checked by the caller. Audit and source removal are one SQL transaction.
 root.medicalArchiveMove=({sessionId,row,patient,index,connection,policyId,event})=>sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(73168113)`;
  await tx`SELECT number FROM public.clinic_queue_counter WHERE id=1 FOR UPDATE`;
  const [session]=await tx`SELECT id FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' AND (doc->>'expiresAt')::timestamptz>now() FOR SHARE`;
  const [conn]=await tx`SELECT folder_id,encrypted_refresh_token FROM public.clinic_google_drive_connection WHERE id=1 FOR SHARE`;
  if(!session||conn?.folder_id!==connection.folder_id||conn?.encrypted_refresh_token!==connection.encrypted_refresh_token)return false;
  const [policy]=await tx`SELECT id,doc FROM public.clinic_items WHERE kind='audit' AND doc->>'action'='medical_archive_policy_v1' ORDER BY doc->>'createdAt' DESC,id DESC LIMIT 1`;
  if(policy?.id!==policyId||policy.doc.enabled!==true||policy.doc.binding!==index.binding)return false;
  const [state]=await tx`SELECT doc FROM public.clinic_items WHERE kind='audit' AND id=${index.id} FOR UPDATE`;
  if(!state||state.doc.state!=='prepared'||state.doc.digest!==index.digest||state.doc.binding!==index.binding||state.doc.recordId!==row.id||state.doc.patientId!==patient.id)return false;
  const [p]=await tx`SELECT id FROM public.clinic_items WHERE kind='patients' AND id=${patient.id} AND doc=${tx.json(patient)}::jsonb FOR SHARE`;
  if(!p)return false;
  const [active]=await tx`SELECT id FROM public.clinic_items WHERE kind='appointments' AND doc->>'patientId'=${patient.id} AND (doc->>'status' IN ('pending','approved') OR doc->>'appointmentType'='surgery' OR COALESCE(doc->>'paymentStatus','') NOT IN ('','not_required','not_applicable','unpaid','none')) LIMIT 1`;
  if(active)return false;
  const removed=await tx`DELETE FROM public.clinic_items WHERE kind='records' AND id=${row.id} AND doc=${tx.json(row)}::jsonb RETURNING id`;
  if(removed.length!==1)return false;
  const db=adapter(tx);if(!await db.update('audit',index.id,{state:'moved',movedAt:event.createdAt}))throw Error('Archive index changed');await db.insert('audit',event);return true;
 });
 root.medicalArchiveRestore=({sessionId,row,index,event})=>sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(73168113)`;
  const [session]=await tx`SELECT id FROM public.clinic_items WHERE kind='sessions' AND id=${sessionId} AND doc->>'role'='doctor' AND (doc->>'expiresAt')::timestamptz>now() FOR SHARE`;
  const [state]=await tx`SELECT doc FROM public.clinic_items WHERE kind='audit' AND id=${index.id} FOR UPDATE`;
  if(!session||!state||state.doc.state!=='moved'||state.doc.digest!==index.digest||state.doc.recordId!==row.id||state.doc.patientId!==row.patientId)return false;
  const [patient]=await tx`SELECT id FROM public.clinic_items WHERE kind='patients' AND id=${row.patientId} FOR SHARE`;
  if(!patient)return false;
  const restored=await tx`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('records',${row.id},${tx.json(row)}) ON CONFLICT(kind,id) DO NOTHING RETURNING id`;
  if(restored.length!==1)return false;
  const db=adapter(tx);if(!await db.update('audit',index.id,{state:'restored',restoredAt:event.createdAt}))throw Error('Archive index changed');await db.insert('audit',event);return true;
 });
 root.queueTransaction=fn=>sql.begin(async tx=>{await tx`SELECT number FROM public.clinic_queue_counter WHERE id=1 FOR UPDATE`;return fn(adapter(tx))});
 return root;
}

export const id=()=>randomUUID();
