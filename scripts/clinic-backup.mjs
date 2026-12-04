import {DatabaseSync,backup} from 'node:sqlite';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const path=resolve(process.env.CLINIC_SQLITE_PATH||'data/clinic.sqlite');mkdirSync('backups',{recursive:true,mode:0o700});const dest=resolve('backups','clinic-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite');const db=new DatabaseSync(path,{readOnly:true});await backup(db,dest);db.close();console.log('Backup saved:',dest,'Keep encryption key separately and securely.');
