import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import postgres from 'postgres';

// A disposable GitHub Actions PostgreSQL service only; never point at a hosted database.
const expected='postgres://clinic_ci:clinic_ci@127.0.0.1:5432/clinic_ci';
if(process.env.CI!=='true'||process.env.DATABASE_URL!==expected||process.env.VERCEL||process.env.MONGODB_URI)throw Error('Disposable local PostgreSQL CI service required');
process.env.CLINIC_ORIGIN='http://localhost:3000';
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
const sql=postgres(expected,{ssl:'require',max:1});
try{
 await sql`CREATE TABLE public.clinic_items (kind text NOT NULL,id text NOT NULL,doc jsonb NOT NULL,PRIMARY KEY(kind,id))`;
 await sql`CREATE TABLE public.clinic_queue_counter (id integer PRIMARY KEY,number bigint NOT NULL)`;
 await sql`INSERT INTO public.clinic_queue_counter VALUES (1,0)`;
 // Real PostgreSQL integration test, with synthetic orders only.
 await sql`CREATE TABLE public.clinic_gateway_preview_orders (
 order_id uuid PRIMARY KEY, appointment_id text NOT NULL, provider text NOT NULL,
 merchant_id text NOT NULL, credential_version text NOT NULL,
 amount_minor integer NOT NULL CHECK(amount_minor=200000), currency text NOT NULL CHECK(currency='PKR'),
 created_at timestamptz NOT NULL, paid_at timestamptz, transaction_fingerprint text UNIQUE,
 state text NOT NULL CHECK(state IN ('pending','paid')),
 CHECK((state='pending' AND paid_at IS NULL AND transaction_fingerprint IS NULL) OR
 (state='paid' AND paid_at>=created_at AND transaction_fingerprint IS NOT NULL)))`;
 await sql`CREATE UNIQUE INDEX clinic_gateway_preview_one_paid_booking ON public.clinic_gateway_preview_orders(appointment_id) WHERE state='paid'`;
 const {previewGatewayLedger}=await import('../src/lib/clinic-gateway-preview-ledger.mjs');
 const ledger=previewGatewayLedger(sql);
 for(const provider of ['jazzcash','easypaisa']){
  const make=appointmentId=>ledger.create({appointmentId,provider,merchantId:'synthetic-merchant',credentialVersion:'v1',now:1000});
  const a=await make(provider+'-first'),b=await make(provider+'-second'),c=await make(provider+'-first');
  const evidence=o=>({provider,merchantId:o.merchantId,orderId:o.orderId,appointmentId:o.appointmentId,amountMinor:200000,currency:'PKR',finalState:'paid',providerTransactionId:'synthetic-transaction',paidAt:2000});
  assert.equal((await ledger.consume(b.orderId,evidence(a))).status,'rejected');
  assert.equal((await ledger.consume(a.orderId,{...evidence(a),amountMinor:1})).status,'rejected');
  assert.equal((await ledger.consume(a.orderId,evidence(a))).status,'paid');
  assert.equal((await ledger.consume(a.orderId,evidence(a))).status,'already_paid');
  assert.equal((await ledger.consume(b.orderId,evidence(b))).status,'duplicate');
  assert.equal((await ledger.consume(c.orderId,{...evidence(c),providerTransactionId:'different-transaction'})).status,'duplicate');
  const [unpaid]=await sql`SELECT state FROM public.clinic_gateway_preview_orders WHERE order_id=${b.orderId}`;
  assert.equal(unpaid.state,'pending');
 }


 // Atomic appointment settlement and durable notification queue (synthetic only).
 const atomic=await ledger.create({appointmentId:'atomic-booking',provider:'jazzcash',merchantId:'synthetic-merchant',credentialVersion:'v1',now:1000});
 const proof={provider:'jazzcash',merchantId:atomic.merchantId,orderId:atomic.orderId,appointmentId:atomic.appointmentId,amountMinor:200000,currency:'PKR',finalState:'paid',providerTransactionId:'atomic-txn',paidAt:2000};
 const booking={id:atomic.appointmentId,queueNumber:987,status:'pending',paymentStatus:'awaiting_gateway',paymentMethod:'jazzcash',gatewayOrderId:atomic.orderId,paymentAmount:2000};
 assert.equal((await ledger.consume(atomic.orderId,proof,{settleAppointment:true})).status,'rejected');
 await sql`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('appointments',${booking.id},${sql.json(booking)})`;
 assert.equal((await ledger.consume(atomic.orderId,{...proof,amountMinor:1},{settleAppointment:true})).status,'rejected');
 assert.equal((await ledger.consume(atomic.orderId,proof,{settleAppointment:true})).status,'paid');
 assert.equal((await ledger.consume(atomic.orderId,proof,{settleAppointment:true})).status,'already_paid');
 const [paidBooking]=await sql`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${booking.id}`;
 assert.equal(paidBooking.doc.paymentStatus,'verified');
 assert.equal(paidBooking.doc.status,'pending');
 const notices=await sql`SELECT doc FROM public.clinic_items WHERE kind='payment_notification' AND doc->>'orderId'=${atomic.orderId} ORDER BY doc->>'role'`;
 assert.deepEqual(notices.map(r=>r.doc.role),['admin','doctor']);
 assert.ok(notices.every(r=>r.doc.state==='pending'&&!('patientId' in r.doc)));
 const replay=await ledger.create({appointmentId:'atomic-booking-two',provider:'jazzcash',merchantId:'synthetic-merchant',credentialVersion:'v1',now:1000});
 const second={...booking,id:replay.appointmentId,gatewayOrderId:replay.orderId,queueNumber:988};
 await sql`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('appointments',${second.id},${sql.json(second)})`;
 assert.equal((await ledger.consume(replay.orderId,{...proof,orderId:replay.orderId,appointmentId:replay.appointmentId},{settleAppointment:true})).status,'duplicate');
 const [unpaidReplay]=await sql`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${second.id}`;
 assert.equal(unpaidReplay.doc.paymentStatus,'awaiting_gateway');
 const [replayNotices]=await sql`SELECT count(*)::int AS count FROM public.clinic_items WHERE kind='payment_notification' AND doc->>'orderId'=${replay.orderId}`;
 assert.equal(replayNotices.count,0);

 // Notification outbox: separate delivery, no repeat sends, no patient data.
 const {paymentNotificationOutbox,whatsappPaymentTransport}=await import('../src/lib/clinic-payment-notifications.mjs');
 const outbox=paymentNotificationOutbox(sql);
 assert.deepEqual(await outbox.dispatchOne(null),{state:'not_configured'});
 const sentRoles=[];
 const deliver=async payload=>{
  assert.deepEqual(Object.keys(payload).sort(),['event','queueNumber','role']);
  assert.equal(payload.queueNumber,987);
  sentRoles.push(payload.role);
  return payload.role==='doctor'?{state:'accepted',messageId:'synthetic-message'}:{state:'failed'};
 };
 const outcomes=[(await outbox.dispatchOne(deliver)).state,(await outbox.dispatchOne(deliver)).state];
 assert.deepEqual(outcomes.sort(),['accepted','failed']);
 assert.equal((await outbox.dispatchOne(deliver)).state,'empty');
 assert.deepEqual(sentRoles.sort(),['admin','doctor']);
 const [stillPaid]=await sql`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${booking.id}`;
 assert.equal(stillPaid.doc.paymentStatus,'verified');
 const stale={id:'synthetic-stale-notice',state:'sending',claimedAt:'2000-01-01T00:00:00.000Z'};
 await sql`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('payment_notification',${stale.id},${sql.json(stale)})`;
 assert.equal((await outbox.dispatchOne(deliver)).state,'empty');
 const [unknownNotice]=await sql`SELECT doc FROM public.clinic_items WHERE kind='payment_notification' AND id=${stale.id}`;
 assert.equal(unknownNotice.doc.state,'unconfirmed');
 const fakeEnv={VERCEL_ENV:'production',CLINIC_WHATSAPP_ENABLED:'1',CLINIC_WHATSAPP_TOKEN:'synthetic-token',CLINIC_WHATSAPP_PHONE_ID:'123',CLINIC_WHATSAPP_API_VERSION:'v27.0',CLINIC_WHATSAPP_PAYMENT_VERIFIED_TEMPLATE:'test_payment',CLINIC_ADMIN_LOGIN_PHONE:'+923000000001',CLINIC_DOCTOR_LOGIN_PHONE:'+923000000002'};
 assert.equal(whatsappPaymentTransport({...fakeEnv,VERCEL_ENV:'preview'}),null);
 const transport=whatsappPaymentTransport(fakeEnv,async(url,options)=>{
  assert.equal(new URL(url).origin,'https://graph.facebook.com');
  assert.equal(options.redirect,'error');
  const body=JSON.parse(options.body);
  assert.equal(body.to,'923000000002');
  assert.equal(body.template.components[0].parameters[0].text,'987');
  assert.ok(!options.body.includes('synthetic-token'));
  return {ok:true,json:async()=>({messages:[{id:'synthetic-message'}]})};
 });
 assert.deepEqual(await transport({role:'doctor',event:'payment_verified',queueNumber:987}),{state:'accepted',messageId:'synthetic-message'});


 // Cron authorization, disabled-by-default behavior and bounded processing.
 const {runPaymentNotificationCron}=await import('../src/lib/clinic-payment-notifications.mjs');
 const cronSecret='synthetic-cron-secret-for-unit-tests-only';
 const cronEnv={...fakeEnv,CRON_SECRET:cronSecret,CLINIC_PAYMENT_NOTIFICATION_CRON_ENABLED:'1'};
 const cronReq=new Request('http://localhost/api/cron/payment-notifications',{headers:{authorization:'Bearer '+cronSecret}});
 let cronCalls=0;
 const deps={env:cronEnv,getStore:async()=>({paymentNotificationOutbox:{dispatchOne:async()=>{cronCalls++;return {state:'accepted'}}}}),makeTransport:()=>async()=>({state:'accepted',messageId:'synthetic'})};
 assert.equal((await runPaymentNotificationCron(new Request(cronReq.url),deps)).status,401);
 assert.equal((await (await runPaymentNotificationCron(cronReq,{...deps,env:{...cronEnv,VERCEL_ENV:'preview'}})).json()).state,'disabled');
 assert.equal((await (await runPaymentNotificationCron(cronReq,{...deps,env:{...cronEnv,CLINIC_PAYMENT_NOTIFICATION_CRON_ENABLED:'0'}})).json()).state,'disabled');
 assert.equal(cronCalls,0);
 const cronResult=await (await runPaymentNotificationCron(cronReq,deps)).json();
 assert.equal(cronResult.counts.accepted,4);
 assert.equal(cronCalls,4);

 // Production credential storage tested on disposable CI database, synthetic keys only.
 const {readFileSync}=await import('node:fs');
 await sql.unsafe(readFileSync('scripts/clinic-gateway-live-schema.sql','utf8'));
 const {liveGatewayCredentials,liveGatewaySetupEnabled,openGatewayCredentials}=await import('../src/lib/clinic-gateway-live-credentials.mjs');
 const liveStore=liveGatewayCredentials(sql);
 const liveEnv={VERCEL_ENV:'production',CLINIC_LIVE_GATEWAY_SETUP_ENABLED:'1',CLINIC_PAYMENT_ENCRYPTION_KEY:randomBytes(32).toString('hex')};
 assert.equal(liveGatewaySetupEnabled(liveEnv),true);
 assert.equal(liveGatewaySetupEnabled({...liveEnv,VERCEL_ENV:'preview'}),false);
 const liveConfig={provider:'jazzcash',merchantId:'synthetic-merchant',secret:'synthetic-live-secret',extra:'synthetic-salt',environment:'live'};
 const liveFirst=await liveStore.replace(liveConfig,liveEnv);
 const liveSecond=await liveStore.replace({...liveConfig,secret:'synthetic-new-secret'},liveEnv);
 assert.notEqual(liveFirst.credentialVersion,liveSecond.credentialVersion);
 assert.equal(liveSecond.state,'pending_verification');
 assert.equal((await liveStore.list()).length,1);
 assert.ok(!JSON.stringify(await liveStore.list()).includes('synthetic'));
 const [archived]=await sql`SELECT encrypted_credentials AS "encryptedCredentials",provider,merchant_id AS "merchantId",credential_version AS "credentialVersion",is_current FROM public.clinic_gateway_live_credentials WHERE credential_version=${liveFirst.credentialVersion}`;
 assert.equal(archived.is_current,false);
 assert.ok(!archived.encryptedCredentials.includes('synthetic-live-secret'));
 assert.equal(openGatewayCredentials(archived,liveEnv).secret,liveConfig.secret);
 assert.throws(()=>openGatewayCredentials({...archived,merchantId:'different'},liveEnv));
 await liveStore.replace({provider:'easypaisa',merchantId:'43',secret:'synthetic-pass',extra:'synthetic-user',username:'synthetic-user',accountNum:'12345',environment:'live'},liveEnv);
 assert.equal(await liveStore.disable('jazzcash'),true);
 const liveStates=Object.fromEntries((await liveStore.list()).map(x=>[x.provider,x.state]));
 assert.deepEqual(liveStates,{easypaisa:'pending_verification',jazzcash:'disabled'});
 // Verification orchestration is connected to real PostgreSQL revisions.
 // Only mocked evidence is used here; the production adapter registry is empty.
 const {verifyStoredLiveGateway,liveVerificationSupported}=await import('../src/lib/clinic-gateway-live-verification.mjs');
 assert.equal(liveVerificationSupported('jazzcash'),false);
 assert.deepEqual(await verifyStoredLiveGateway('jazzcash',liveStore,{env:liveEnv}),{state:'disabled'});
 assert.deepEqual(await verifyStoredLiveGateway('easypaisa',liveStore,{env:liveEnv}),{state:'integration_unavailable'});
 const epSnapshot=await liveStore.loadCurrent('easypaisa',liveEnv);
 const syntheticVerifier=async snapshot=>({provider:snapshot.provider,merchantId:snapshot.merchantId,credentialVersion:snapshot.credentialVersion,environment:'live',status:'verified',onlinePaymentsAllowed:true});
 assert.deepEqual(await verifyStoredLiveGateway('easypaisa',liveStore,{env:liveEnv,adapters:{easypaisa:syntheticVerifier}}),{state:'active'});
 assert.equal((await liveStore.list()).find(v=>v.provider==='easypaisa').state,'active');
 assert.deepEqual(await verifyStoredLiveGateway('easypaisa',liveStore,{env:liveEnv}),{state:'integration_unavailable'});
 assert.equal((await liveStore.list()).find(v=>v.provider==='easypaisa').state,'pending_verification');
 await liveStore.replace({provider:'easypaisa',merchantId:'43',secret:'rotated-password',extra:'synthetic-user',username:'synthetic-user',accountNum:'12345',environment:'live'},liveEnv);
 assert.equal(await liveStore.saveVerificationIfCurrent({...epSnapshot,state:'active'}),false);
 assert.deepEqual(await verifyStoredLiveGateway('easypaisa',liveStore,{env:liveEnv,expectedRevision:epSnapshot.credentialVersion}),{state:'configuration_changed'});



 // Production ledger rehearsal in disposable CI only: no network or real credentials.
 const {liveGatewayLedger}=await import('../src/lib/clinic-gateway-live-ledger.mjs');
 const liveLedger=liveGatewayLedger(sql);
 const active=await liveStore.replace(liveConfig,liveEnv);
 assert.deepEqual(await verifyStoredLiveGateway('jazzcash',liveStore,{env:liveEnv,adapters:{jazzcash:syntheticVerifier}}),{state:'active'});
 const createBooking=async id=>{
  const v={id,queueNumber:1200,status:'pending',paymentStatus:'awaiting_gateway',paymentMethod:'jazzcash',paymentAmount:2000};
  await sql`INSERT INTO public.clinic_items(kind,id,doc) VALUES ('appointments',${id},${sql.json(v)})`;
  return v;
 };
 const b1=await createBooking('live-synthetic-booking-one');
 assert.equal((await liveLedger.reserve({appointmentId:b1.id,provider:'jazzcash',credentialVersion:liveFirst.credentialVersion})).status,'gateway_unavailable');
 const reserved=await liveLedger.reserve({appointmentId:b1.id,provider:'jazzcash',credentialVersion:active.credentialVersion});
 assert.equal(reserved.status,'reserved');
 const o=reserved.order;
 assert.equal((await liveLedger.reserve({appointmentId:b1.id,provider:'jazzcash',credentialVersion:active.credentialVersion})).orderId,o.orderId);
 const proofFor=(order,txn)=>({provider:order.provider,merchantId:order.merchantId,credentialVersion:order.credentialVersion,orderId:order.orderId,appointmentId:order.appointmentId,amountMinor:200000,currency:'PKR',finalState:'paid',providerTransactionId:txn,paidAt:order.createdAt+1});
 assert.equal((await liveLedger.settle(o.orderId,{...proofFor(o,'LIVE-TEST-TXN'),amountMinor:1})).status,'rejected');
 const b2=await createBooking('live-synthetic-booking-two');
 const o2=(await liveLedger.reserve({appointmentId:b2.id,provider:'jazzcash',credentialVersion:active.credentialVersion})).order;
 await liveStore.replace({...liveConfig,secret:'new-synthetic-secret'},liveEnv);
 assert.equal((await liveLedger.settle(o.orderId,proofFor(o,'LIVE-TEST-TXN'))).status,'paid');
 assert.equal((await liveLedger.settle(o.orderId,proofFor(o,'LIVE-TEST-TXN'))).status,'already_paid');
 assert.equal((await liveLedger.settle(o2.orderId,proofFor(o2,'LIVE-TEST-TXN'))).status,'duplicate');
 const [livePaid]=await sql`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${b1.id}`;
 assert.equal(livePaid.doc.paymentStatus,'verified');
 assert.equal(livePaid.doc.status,'pending');
 const liveNotices=await sql`SELECT doc FROM public.clinic_items WHERE kind='payment_notification' AND doc->>'orderId'=${o.orderId} ORDER BY doc->>'role'`;
 assert.deepEqual(liveNotices.map(x=>x.doc.role),['admin','doctor']);
 await sql`UPDATE public.clinic_items SET doc=doc || ${sql.json({status:'cancelled'})} WHERE kind='appointments' AND id=${b2.id}`;
 assert.deepEqual(await liveLedger.settle(o2.orderId,proofFor(o2,'LATE-TEST-TXN')),{status:'paid',requiresReview:true,appointmentId:b2.id});
 const [late]=await sql`SELECT doc FROM public.clinic_items WHERE kind='appointments' AND id=${b2.id}`;
 assert.equal(late.doc.status,'cancelled');
 assert.equal(late.doc.paymentStatus,'awaiting_gateway');
 const reviewItems=await liveLedger.listReview();
 assert.equal(reviewItems.length,1);
 assert.equal(reviewItems[0].orderId,o2.orderId);
 assert.equal(reviewItems[0].amountMinor,200000);
 assert.equal(reviewItems[0].appointmentId,b2.id);
 assert.ok(!JSON.stringify(reviewItems).includes('merchant'));
 assert.ok(!JSON.stringify(reviewItems).includes('fingerprint'));

 // Preview-only credential rotation and stale verification rejection, with synthetic data.
 await sql`CREATE TABLE public.clinic_gateway_preview_revisions (
 provider text PRIMARY KEY, merchant_id text NOT NULL, credential_version uuid NOT NULL,
 encrypted_credentials text NOT NULL, disabled boolean NOT NULL DEFAULT false,
 state text NOT NULL DEFAULT 'pending_verification', updated_at timestamptz NOT NULL DEFAULT now())`;
 const {previewGatewayRevisions}=await import('../src/lib/clinic-gateway-preview-ledger.mjs');
 const revisions=previewGatewayRevisions(sql);
 const firstVersion=await revisions.replace({provider:'jazzcash',merchantId:'synthetic-merchant',encryptedCredentials:'synthetic-encrypted-placeholder'});
 const otherVersion=await revisions.replace({provider:'easypaisa',merchantId:'synthetic-merchant',encryptedCredentials:'synthetic-encrypted-placeholder'});
 const evidence={provider:'jazzcash',merchantId:'synthetic-merchant',credentialVersion:firstVersion,state:'active'};
 assert.equal(await revisions.saveIfCurrent(evidence),true);
 assert.equal((await revisions.status('jazzcash')).state,'active');
 const nextVersion=await revisions.replace({provider:'jazzcash',merchantId:'synthetic-merchant',encryptedCredentials:'synthetic-encrypted-replacement'});
 assert.notEqual(nextVersion,firstVersion);
 assert.equal(await revisions.saveIfCurrent(evidence),false);
 assert.equal((await revisions.status('jazzcash')).state,'pending_verification');
 assert.equal((await revisions.status('easypaisa')).credentialVersion,otherVersion);
 assert.ok(!JSON.stringify(await revisions.status('jazzcash')).includes('synthetic-encrypted'));
 await sql`UPDATE public.clinic_gateway_preview_revisions SET disabled=true WHERE provider='jazzcash'`;
 assert.equal(await revisions.saveIfCurrent({...evidence,credentialVersion:nextVersion}),false);
 const {handle}=await import('../src/lib/clinic-api.mjs');
 const origin='http://localhost:3000';
 const call=async(method,data)=>handle(new Request(origin+'/api/clinic/reviews',{method,headers:{origin,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})}),'reviews');
 const synthetic={name:'Synthetic CI test',email:'review@example.test',phone:'03000000001',service:'Test service',rating:3,comment:'Synthetic review for isolated testing only.',consent:true};
 assert.equal((await call('POST',{...synthetic,consent:false})).status,400);
 assert.equal((await call('POST',{...synthetic,comment:'Email review@example.test'})).status,400);
 const result=await call('POST',synthetic);assert.equal(result.status,201);
 const {review}=await result.json();assert.ok(review.id);
 const [stored]=await sql`SELECT doc FROM public.clinic_items WHERE kind='reviews' AND id=${review.id}`;
 assert.equal(stored.doc.rating,3);
 assert.equal(typeof stored.doc.contact,'string');
 assert.ok(!JSON.stringify(stored).includes(synthetic.email));
 assert.ok(!JSON.stringify(stored).includes(synthetic.phone));
 // Production-like review-only intake must not open appointment or payment services.
 process.env.NODE_ENV='production';
 process.env.CLINIC_LIVE_INTAKE_ENABLED='0';
 process.env.CLINIC_REVIEW_INTAKE_ENABLED='1';
 process.env.CLINIC_REVIEW_ENCRYPTION_KEY=randomBytes(32).toString('hex');
 assert.equal((await call('POST',{...synthetic,consent:false})).status,400);
 const pendingResult=await call('POST',{...synthetic,rating:1,comment:'Synthetic critical feedback for isolated testing only.'});assert.equal(pendingResult.status,201);
 const pending=(await pendingResult.json()).review;assert.equal(pending.status,'approved');assert.equal(pending.rating,1);
 const [privateRow]=await sql`SELECT doc FROM public.clinic_items WHERE kind='reviews' AND id=${pending.id}`;
 assert.equal(privateRow.doc.contactKeyVersion,'review-v1');
 assert.ok(!JSON.stringify(privateRow).includes(synthetic.email));
 assert.ok(!JSON.stringify(privateRow).includes(synthetic.phone));
 assert.ok((await (await call('GET')).json()).reviews.some(r=>r.id===pending.id));
 const removal=await handle(new Request(origin+'/api/clinic/review-moderation',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({id:pending.id,status:'rejected',expectedStatus:'approved',reason:'spam'})}),'review-moderation');assert.equal(removal.status,401);
 const payment=await handle(new Request(origin+'/api/clinic/payment-config'),'payment-config');
 assert.equal((await payment.json()).available,false);
 const book=await handle(new Request(origin+'/api/clinic/book',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{}'}),'book');assert.equal(book.status,503);
 delete process.env.CLINIC_REVIEW_ENCRYPTION_KEY;
 assert.equal((await call('POST',synthetic)).status,503);
 delete process.env.NODE_ENV;
 delete process.env.CLINIC_REVIEW_INTAKE_ENABLED;
 delete process.env.CLINIC_LIVE_INTAKE_ENABLED;
 const child=spawnSync(process.execPath,['--input-type=module','-e',`
 import assert from 'node:assert/strict';
 import {handle} from './src/lib/clinic-api.mjs';
 const response=await handle(new Request('http://localhost:3000/api/clinic/reviews'),'reviews');
 assert.equal(response.status,200);
 const body=await response.json();
 assert.ok(body.reviews.some(r=>r.id===process.env.CI_REVIEW_ID&&r.rating===3));
 assert.ok(body.reviews.some(r=>r.id===process.env.CI_PUBLIC_REVIEW_ID&&r.rating===1));
 assert.ok(body.reviews.every(r=>!('contact' in r)&&!('email' in r)&&!('phone' in r)));
 process.exit(0);
 `],{cwd:process.cwd(),env:{...process.env,CI_REVIEW_ID:review.id,CI_PUBLIC_REVIEW_ID:pending.id},encoding:'utf8',timeout:30000});
 assert.equal(child.status,0,child.stderr||'Fresh-process persistence check failed');
 console.log('PASS: PostgreSQL review POST, encrypted contact storage, invalid-input rejection, and GET persistence in a new process.');

 // Match the live clinic_items constraint for the staff activation regression.
 await sql`ALTER TABLE public.clinic_items ADD CONSTRAINT clinic_items_kind_check CHECK (kind IN ('appointments','reviews','patients','records','audit','sessions','rate')) NOT VALID`;
 // Isolated invitation acceptance and normal sign-in, with synthetic staff only.
 await sql`CREATE TABLE public.clinic_staff_credentials (role text PRIMARY KEY, password_hash text NOT NULL)`;
 const {createHash}=await import('node:crypto');
 process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';
 process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
 const invitations=Object.fromEntries(['admin','doctor'].map(role=>[role,randomBytes(32).toString('hex')]));
 for(const role of ['admin','doctor'])process.env['CLINIC_'+role.toUpperCase()+'_INVITE']=createHash('sha256').update(invitations[role]).digest('hex')+':'+(Date.now()+600000);
 const staffCall=async(action,body,cookie='')=>{
  const r=await handle(new Request(origin+'/api/clinic/'+action,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',cookie,'x-real-ip':'192.0.2.44'},...(body?{body:JSON.stringify(body)}:{})}),action);
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
 };
 const account=role=>({role,phone:process.env['CLINIC_'+role.toUpperCase()+'_LOGIN_PHONE'],password:'Synthetic-'+role+'-long-passphrase',confirmPassword:'Synthetic-'+role+'-long-passphrase',invitation:invitations[role]});
 assert.equal((await staffCall('staff-invitation-activate',{...account('admin'),invitation:invitations.doctor})).status,401);
 assert.equal((await staffCall('staff-invitation-activate',{...account('doctor'),phone:account('admin').phone})).status,401);
 for(const role of ['admin','doctor']){
  const a=account(role);
  const activated=await staffCall('staff-invitation-activate',a);
  assert.equal(activated.status,201);assert.equal(activated.data.role,role);assert.ok(activated.cookie);
  const markerId='staff-invitation:'+createHash('sha256').update(a.invitation).digest('hex');
  const [marker]=await sql`SELECT doc FROM public.clinic_items WHERE kind='audit' AND id=${markerId}`;
  assert.equal(marker.doc.action,'staff_invitation_activated');assert.equal(marker.doc.role,role);
  assert.equal((await staffCall('session',null,activated.cookie)).data.role,role);
  assert.equal((await staffCall('staff-invitation-activate',a)).status,409);
  assert.equal((await staffCall('logout',{},activated.cookie)).status,200);
  assert.equal((await staffCall('session',null,activated.cookie)).status,401);
  assert.equal((await staffCall('login',{phone:a.phone,password:'incorrect'})).status,401);
  const login=await staffCall('login',{phone:a.phone,password:a.password});
  assert.equal(login.status,200);assert.equal(login.data.role,role);
  assert.equal((await staffCall('session',null,login.cookie)).data.role,role);
 }
 console.log('PASS: Separate invitation activation, replay rejection, session creation and subsequent password sign-in.');

}catch(e){console.error(e);process.exitCode=1}finally{await sql.end({timeout:2})}
process.exit(process.exitCode||0);
