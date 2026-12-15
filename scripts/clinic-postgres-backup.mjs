// Encrypted PostgreSQL backups. Run only on a clinic-controlled machine with pg_dump and age installed.
// Required environment: CLINIC_BACKUP_DATABASE_URL (dedicated backup connection), CLINIC_BACKUP_RECIPIENT (native age or dedicated SSH Ed25519 public key).
// Keep the age private identity and CLINIC_ENCRYPTION_KEY separately, outside Git and the backup directory.
// No plaintext database dump is written to disk. No patient data is printed to the terminal.
import {spawn} from 'node:child_process';
import {mkdir,open,rename,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {randomBytes} from 'node:crypto';
const url=new URL(process.env.CLINIC_BACKUP_DATABASE_URL||'');
if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname||!url.username||!url.pathname.slice(1))throw Error('Configure CLINIC_BACKUP_DATABASE_URL with a dedicated PostgreSQL backup connection');
const recipient=(process.env.CLINIC_BACKUP_RECIPIENT||'').trim();
const ssh=recipient.match(/^ssh-ed25519 ([A-Za-z0-9+/]{68})(?: [A-Za-z0-9_.@-]{1,80})?$/);
const sshBlob=ssh?Buffer.from(ssh[1],'base64'):null;
const sshValid=sshBlob?.length===51&&sshBlob.subarray(0,19).equals(Buffer.from('0000000b7373682d6564323535313900000020','hex'));
if(!/^age1[0-9a-z]{58}$/.test(recipient)&&!sshValid)throw Error('Configure a valid native age or dedicated SSH Ed25519 public recipient');
const recipientArg=sshValid?'ssh-ed25519 '+ssh[1]:recipient;
const env={PATH:process.env.PATH,HOME:process.env.HOME,PGHOST:url.hostname,PGPORT:url.port||'5432',PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGSSLMODE:'verify-full',PGSSLROOTCERT:process.env.CLINIC_BACKUP_CA_FILE||'system',PGCONNECT_TIMEOUT:'15'};
const dir=resolve(process.env.CLINIC_BACKUP_DIR||'backups');await mkdir(dir,{recursive:true,mode:0o700});
const dest=resolve(dir,'clinic-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomBytes(6).toString('hex')+'.dump.age');
const partial=dest+'.partial';
const file=await open(partial,'wx',0o600);
let dump,encrypt;
function wait(p,label){return new Promise((ok,bad)=>{p.once('error',()=>bad(Error(label+' unavailable')));p.once('close',code=>code===0?ok():bad(Error(label+' failed; inspect configuration on the clinic machine')));})}
try{
 dump=spawn('pg_dump',['--format=custom','--no-owner','--no-privileges','--no-password'],{env,stdio:['ignore','pipe','ignore']});
 encrypt=spawn('age',['-r',recipientArg],{env:{PATH:process.env.PATH,HOME:process.env.HOME},stdio:['pipe',file.fd,'ignore']});
 await Promise.all([wait(dump,'pg_dump'),wait(encrypt,'age'),pipeline(dump.stdout,encrypt.stdin)]);
 await file.sync();await file.close();await rename(partial,dest);
 console.log('Encrypted backup created: '+dest+'. Verify restoration in an isolated test database before relying on this backup.');
}catch(e){dump?.kill();encrypt?.kill();await file.close().catch(()=>{});await unlink(partial).catch(()=>{});throw e}
// Restore rehearsal: age --decrypt -i /secure/offline-identity.txt <backup.dump.age> | pg_restore --exit-on-error --no-owner --no-privileges --dbname=clinic_restore_test
// Configure PGHOST, PGUSER, PGPASSWORD and verified TLS securely before restoring; never target the active production database.
// Retention: schedule daily on a clinic-owned host, store independent encrypted copies, test restoration regularly.
// No automatic deletion: clinic owner must approve a retention policy (including five-year requirement) and review storage capacity.
