/* Public offline booking queue. Requests are encrypted; delivered receipts contain a status-only Booking ID until dismissed. */
(function(g){
 const DB='clinic-patient-booking-v1', STORE='queue', TAG='clinic-patient-booking';
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
 const enc=new TextEncoder();
 let opening,working;
 function db(){return opening||(opening=new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 }).catch(e=>{opening=null;throw e}));}
 async function transaction(mode,fn){
  const database=await db();return new Promise((resolve,reject)=>{
   const tx=database.transaction(STORE,mode),store=tx.objectStore(STORE);let result;
   tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Offline storage unavailable'));
   try{fn(store,v=>{result=v})}catch(e){tx.abort();reject(e)}
  });
 }
 const get=k=>transaction('readonly',(s,done)=>{const r=s.get(k);r.onsuccess=()=>done(r.result)});
 const put=(k,v)=>transaction('readwrite',s=>s.put(v,k));
 function changed(){if(typeof window!=='undefined')window.dispatchEvent(new Event('clinic-offline-booking-change'));else if(g.clients)g.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.forEach(c=>c.postMessage({type:'clinic-offline-booking-change'}))).catch(()=>{});}
 async function prepare(){
  try{const r=await fetch('/api/clinic/offline-booking-key',{cache:'no-store',credentials:'omit'});if(!r.ok)return false;const key=await r.json();if(typeof key.keyId!=='string'||bytes(key.publicKey).length!==65)return false;await put('publicKey',key);return true}catch{return false}
 }
 async function status(){const row=await get('booking');return row?{id:row.id,state:row.state,receipt:row.receipt,error:row.error}:null}
 async function replace(id,row){await transaction('readwrite',(s)=>{const r=s.get('booking');r.onsuccess=()=>{if(r.result?.id===id)s.put(row,'booking')}});changed()}
 async function dismiss(){await transaction('readwrite',s=>{const r=s.get('booking');r.onsuccess=()=>{if(r.result&&r.result.state!=='pending')s.delete('booking')}});changed()}
 async function queue(payload){
  if(!g.isSecureContext||!g.crypto?.subtle)throw Error('Secure offline booking is unavailable on this browser.');
  if(payload.consent!==true||payload.urgency!=='routine'||payload.paymentMethod)throw Error('Offline booking is for routine appointments without online payment only.');
  const saved=await get('publicKey');if(!saved)throw Error('Connect to the internet once to activate secure offline booking, or call the clinic.');
  const recipient=await crypto.subtle.importKey('raw',bytes(saved.publicKey),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const ephemeral=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:recipient},ephemeral.privateKey,256));
  const prefix=enc.encode('clinic-patient-offline-v1'),material=new Uint8Array(prefix.length+shared.length);material.set(prefix);material.set(shared,prefix.length);
  const secret=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',material),'AES-GCM',false,['encrypt']);shared.fill(0);material.fill(0);
  const id=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12));
  const plain=enc.encode(JSON.stringify({token:id,payload}));if(plain.length>12000)throw Error('Request is too long.');
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,plain);plain.fill(0);
  const row={id,state:'pending',envelope:{keyId:saved.keyId,publicKey:b64(await crypto.subtle.exportKey('raw',ephemeral.publicKey)),iv:b64(iv),ciphertext:b64(ciphertext)}};
  const added=await transaction('readwrite',(s,done)=>{const r=s.get('booking');r.onsuccess=()=>{if(r.result){done(false);return}s.add(row,'booking');done(true)}});
  if(!added)throw Error('A request or receipt already exists on this device. Check its status before making another request.');
  changed();
  if(typeof window!=='undefined'&&navigator.serviceWorker){navigator.serviceWorker.ready.then(reg=>reg.sync?.register(TAG)).catch(()=>{});}
  if(g.navigator?.onLine!==false)flush().catch(()=>{});
  return id;
 }
 async function flush(){
  if(working)return working;
  working=(async()=>{
   const row=await get('booking');if(!row||row.state!=='pending')return;
   const response=await fetch('/api/clinic/offline-book',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',body:JSON.stringify(row.envelope)});
   const data=await response.json();
   if(response.ok&&typeof data.id==='string'&&Number.isInteger(data.queueNumber)){await replace(row.id,{id:row.id,state:'received',receipt:{id:data.id,queueNumber:data.queueNumber,dateNeedsConfirmation:!!data.dateNeedsConfirmation,...(/^BS1-[A-Za-z0-9_-]{43}$/.test(data.bookingId||'')?{bookingId:data.bookingId}:{})}});return}
   if(response.status===429||response.status>=500)throw Error('Clinic temporarily unavailable');
   await replace(row.id,{...row,state:'attention',error:response.status===409?'Request needs clinic review. Contact the clinic before making another booking.':'Request could not be accepted. Contact the clinic before trying again.'});
  })().finally(()=>{working=null});
  return working;
 }
 g.ClinicOfflineBooking={prepare,queue,status,flush,dismiss};
 if(typeof window==='undefined')return;
 const publicPage=!/^\/(staff|admin|doctor)(\/|$)/.test(location.pathname);
 if(!publicPage)return;
 function online(){if(navigator.onLine){prepare();flush().catch(()=>{})}}
 window.addEventListener('online',online);
 window.addEventListener('pageshow',online);
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='clinic-offline-booking-change')changed()});
 setInterval(()=>{if(navigator.onLine)flush().catch(()=>{})},60000);online();
 async function render(){
  const node=document.getElementById('offline-booking-status');if(!node)return;
  const form=document.getElementById('offline-booking-form'),dismissBtn=document.getElementById('offline-booking-dismiss');
  try{const state=await status();if(form)form.hidden=!!state;if(dismissBtn)dismissBtn.hidden=!state||state.state==='pending';
   node.textContent=!state?'No pending request.':state.state==='pending'?'Saved securely on this device. NOT received by the clinic yet. Reconnect to send.':state.state==='received'?'Received by clinic. Queue #'+state.receipt.queueNumber+'. '+(state.receipt.bookingId?'Booking ID: '+state.receipt.bookingId:'Reference: '+state.receipt.id)+'. Await clinic confirmation. Keep your ID private; copy it into the patient portal.'+(state.receipt.dateNeedsConfirmation?' Your preferred date or time needs confirmation; the clinic will arrange a valid time.':''):state.error;
  }catch{node.textContent='Offline storage unavailable. Call the clinic.';if(form)form.hidden=true;}
 }
 async function setup(){
  const form=document.getElementById('offline-booking-form');if(!form)return;
  form.addEventListener('submit',e=>e.preventDefault());
  const date=form.elements.namedItem('preferredDate'),time=form.elements.namedItem('preferredTime'),submit=form.querySelector('button[type=submit]');
  let hours;
  try{hours=await import('/clinic-offline-assets/clinic-hours.mjs')}
  catch{document.getElementById('offline-booking-status').textContent='Opening hours unavailable offline. Reconnect or call the clinic.';return}
  date.min=hours.clinicToday();
  function refreshSlots(){
   const previous=time.value,slots=hours.clinicTimeSlots(date.value,new Date());
   time.replaceChildren(new Option(slots.length?'Select time slot':date.value?(hours.clinicDay(date.value)===0?'Sunday — Clinic closed':'No remaining slots — choose another date'):'Select date first',''),...slots.map(v=>new Option(v,v)));
   if(slots.includes(previous))time.value=previous;
   time.disabled=slots.length===0;submit.disabled=slots.length===0;
  }
  date.addEventListener('change',refreshSlots);refreshSlots();
  window.addEventListener('clinic-offline-booking-change',render);
  document.getElementById('offline-booking-dismiss')?.addEventListener('click',()=>{if(confirm('Remove this local receipt or failed request? Contact the clinic before submitting again.'))dismiss().catch(()=>{})});
  document.getElementById('offline-booking-retry')?.addEventListener('click',()=>flush().catch(()=>{document.getElementById('offline-booking-status').textContent='Not sent yet. Check your connection and try again.'}));
  form.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form)),submit=form.querySelector('button[type=submit]');submit.disabled=true;
   try{if(!hours.isFutureClinicAppointmentTime(data.preferredDate,data.preferredTime))throw Error('Choose a future checkup time during clinic hours. '+hours.CLINIC_HOURS_TEXT);await queue({...data,service:'Clinic appointment',urgency:'routine',consent:data.consent==='on'});form.reset();refreshSlots();await render();}
   catch(e){document.getElementById('offline-booking-status').textContent=e.message;}
   finally{refreshSlots();}
  });render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})(globalThis);

