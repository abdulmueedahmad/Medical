// Read file metadata only. This script never decrypts, deletes, uploads or prints patient data.
import {readdir,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const dir=resolve(process.env.CLINIC_BACKUP_DIR||'backups');
const files=(await readdir(dir)).filter(n=>/^clinic-.*-[a-f0-9]{12}\.dump\.age$/.test(n));
const entries=[];
for(const name of files){const s=await stat(join(dir,name));if(s.isFile()&&s.size>0)entries.push({size:s.size,mtime:s.mtimeMs})}
entries.sort((a,b)=>b.mtime-a.mtime);
const hours=entries.length?(Date.now()-entries[0].mtime)/3600000:null;
const total=entries.reduce((n,e)=>n+e.size,0);
console.log(JSON.stringify({validNamedEncryptedFiles:entries.length,totalBytes:total,latestBackupAgeHours:hours===null?null:Math.round(hours*10)/10,olderThanFiveYears:entries.filter(e=>{const d=new Date();d.setUTCFullYear(d.getUTCFullYear()-5);return e.mtime<d.getTime()}).length,warning:'Filename and freshness checks are not proof of decryptability or successful restoration.'}));
if(hours===null||hours>36||hours<0)process.exitCode=1;
