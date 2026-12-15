// Browser regression: synthetic fixture only, no live clinic, no remote database.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const device=randomUUID(),patient=randomUUID(),token='a'.repeat(64),passphrase='synthetic-vault-passphrase-2026';
const expires=new Date(Date.now()+86400000).toISOString(),saved=new Set();
const assets=new Set(['/sw.js','/clinic-offline.html','/clinic-offline-faq.js','/clinic-patient-booking.js',...['workspace.html','workspace.mjs','clinic-offline-crypto.mjs','clinic-offline-store.mjs','clinic-offline-vault.mjs'].map(n=>'/clinic-offline-assets/'+n)]);
const server=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://localhost').pathname;
 if(assets.has(path)){const data=await readFile(resolve('public','.'+path));res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html':'text/javascript','Cache-Control':'no-store'});res.end(data);return}
 if(path==='/doctor'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Synthetic online doctor</title><script>navigator.serviceWorker.register("/sw.js")</script>');return}
 if(path==='/api/clinic/session'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({role:'doctor'}));return}
 if(req.method==='POST'&&path.startsWith('/api/clinic/')){
 let body='';for await(const chunk of req)body+=chunk;const d=JSON.parse(body);
 if(path.endsWith('/offline-register')){assert.equal(d.password,'synthetic-password');res.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({device:{device_id:device,expires_at:expires},deviceToken:token}));return}
 if(path.endsWith('/offline-history-sync')){assert.equal(d.deviceId,device);assert.equal(d.deviceToken,token);assert.equal(d.patientId,patient);assert.equal(d.diagnosis,'SYNTHETIC_VISIT');saved.add(d.recordId);res.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({id:d.recordId,status:'saved'}));return}
 }
 res.writeHead(404);res.end();
 }catch{res.writeHead(400);res.end('Synthetic fixture rejected request')}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});const context=await browser.newContext();let page=await context.newPage();
 await page.goto(base+'/doctor');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.evaluate(async({patient,passphrase})=>{const {createOfflineVault}=await import('/clinic-offline-assets/clinic-offline-vault.mjs');const v=createOfflineVault();await v.enroll({password:'synthetic-password',passphrase,label:'Synthetic browser'});await v.savePatientDirectory([{id:patient,name:'Synthetic patient',phone:'0000000000'}]);v.close()},{patient,passphrase});
 await context.setOffline(true);await page.close();page=await context.newPage();await page.goto(base+'/doctor');await page.getByRole('heading',{name:'Offline doctor workspace'}).waitFor();
 await page.locator('#unlock input').fill('incorrect-synthetic-passphrase');await page.locator('#unlock button').click();await page.locator('#status').filter({hasText:'Unable to unlock'}).waitFor();
 await page.locator('#unlock input').fill(passphrase);await page.locator('#unlock button').click();await page.locator('#workspace').waitFor({state:'visible'});
 await page.locator('#patients').selectOption(patient);await page.locator('[name=visitDate]').fill('2025-01-01');await page.locator('[name=diagnosis]').fill('SYNTHETIC_VISIT');await page.getByRole('button',{name:'Save encrypted visit'}).click();await page.locator('#count').filter({hasText:'Pending encrypted visits: 1'}).waitFor();
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('Synthetic patient')),false);
 await page.getByRole('button',{name:'Lock vault'}).click();await page.locator('#workspace').waitFor({state:'hidden'});assert.equal(await page.locator('#patients option').count(),0);
 await page.close();page=await context.newPage();await page.goto(base+'/doctor');await page.locator('#unlock input').fill(passphrase);await page.locator('#unlock button').click();await page.locator('#count').filter({hasText:'Pending encrypted visits: 1'}).waitFor();
 await context.setOffline(false);await page.getByRole('button',{name:'Sync now'}).click();await page.locator('#count').filter({hasText:'Pending encrypted visits: 0'}).waitFor();assert.equal(saved.size,1);
 await context.close();console.log('PASS: browser offline navigation, reopening tab, passphrase rejection, encrypted queue persistence, lock, reconnect synchronization');
}finally{await browser?.close();await new Promise(ok=>server.close(ok))}
