// Isolated browser-to-API offline booking verification. Never uses production data.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import assert from 'node:assert/strict';
if(process.env.DATABASE_URL||process.env.MONGODB_URI||process.env.VERCEL)throw Error('Isolated environment required');
const dir=await mkdtemp(join(tmpdir(),'clinic-offline-browser-'));
process.env.CLINIC_SQLITE_PATH=join(dir,'test.sqlite');
process.env.CLINIC_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.CLINIC_ADMIN_LOGIN_PHONE='+923001111111';process.env.CLINIC_DOCTOR_LOGIN_PHONE='+923002222222';
for(const role of ['ADMIN','DOCTOR']){const salt=randomBytes(16).toString('hex');process.env['CLINIC_'+role+'_PASSWORD_HASH']=salt+':'+scryptSync('synthetic-password',salt,64).toString('hex')}
delete process.env.CLINIC_WHATSAPP_ENABLED;
const {handle}=await import('../src/lib/clinic-api.mjs');
const {store}=await import('../src/lib/clinic-store.mjs');
let base,firstPacket,networkDown=false;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,base).pathname;
  if(networkDown){req.socket.destroy();return;}
  if(path.startsWith('/api/clinic/')){
   const chunks=[];for await(const c of req)chunks.push(c);const raw=Buffer.concat(chunks);
   if(path.endsWith('/offline-book')&&req.method==='POST')firstPacket??=raw.toString();
   const r=await handle(new Request(base+req.url,{method:req.method,headers:req.headers,...(req.method==='GET'?{}:{body:raw})}),path.split('/').at(-1));
   res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;
  }
  if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<script src="/clinic-patient-booking.js"></script><script>navigator.serviceWorker.register("/sw.js")</script>');return}
  if(!/^\/(?:sw\.js|clinic-offline\.html|clinic-offline-faq\.js|clinic-patient-booking\.js|clinic-offline-assets\/[a-z.-]+)$/.test(path)){res.writeHead(404);res.end();return}
  const file=await readFile('public'+path);res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html':'text/javascript','Cache-Control':'no-store'});res.end(file);
 }catch(e){res.writeHead(500);res.end('Synthetic fixture error')}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));base='http://127.0.0.1:'+server.address().port;process.env.CLINIC_ORIGIN=base;
let browser;
try{
 browser=await chromium.launch({headless:true});const context=await browser.newContext();let page=await context.newPage();
 await page.goto(base);await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 assert.equal(await page.evaluate(()=>ClinicOfflineBooking.prepare()),true);
 networkDown=true;await context.setOffline(true);await page.close();page=await context.newPage();await page.goto(base+'/patient/book-appointment');console.log('Offline navigation:',await page.title(),await page.locator('body').innerText());
 await page.locator('#offline-booking-form [name=firstName]').fill('Synthetic');await page.locator('[name=lastName]').fill('Offline');await page.locator('[name=phone]').fill('03008881234');await page.locator('[name=preferredDate]').fill('2099-01-01');await page.locator('[name=preferredTime]').fill('4 PM');await page.locator('[name=consent]').check();
 await page.getByRole('button',{name:'Save offline request'}).click();await page.locator('#offline-booking-status').filter({hasText:'NOT received'}).waitFor();
 assert.equal((await (await store()).list('appointments')).length,0);
 const stored=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('clinic-patient-booking-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const q=r.result.transaction('queue').objectStore('queue').get('booking');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)}}));
 assert.ok(stored.envelope.ciphertext);assert.ok(!JSON.stringify(stored).includes('03008881234'));assert.ok(!JSON.stringify(stored).includes('Synthetic'));
 await page.close();page=await context.newPage();await page.goto(base+'/patient/book-appointment');await page.locator('#offline-booking-status').filter({hasText:'NOT received'}).waitFor();
 networkDown=false;await context.setOffline(false);await page.waitForFunction(async()=> (await ClinicOfflineBooking.status())?.state==='received',null,{timeout:45000});
 const rows=await (await store()).list('appointments');assert.equal(rows.length,1);assert.equal(rows[0].bookingSource,'offline');assert.equal(rows[0].status,'pending');assert.equal(rows[0].phone,'+923008881234');
 const retry=await page.evaluate(async packet=>{const r=await fetch('/api/clinic/offline-book',{method:'POST',headers:{'Content-Type':'application/json'},body:packet});return {status:r.status,data:await r.json()}},firstPacket);
 assert.equal(retry.status,200);assert.equal(retry.data.id,rows[0].id);assert.equal((await (await store()).list('appointments')).length,1);
 await context.close();console.log('PASS: offline form, encrypted IndexedDB, reopened tab, automatic reconnect, real local booking API and duplicate replay');
}finally{await browser?.close();await new Promise(ok=>server.close(ok));await rm(dir,{recursive:true,force:true})}
