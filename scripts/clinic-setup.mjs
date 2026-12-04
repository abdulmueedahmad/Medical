import {randomBytes,scryptSync} from 'node:crypto';
import {existsSync,writeFileSync,readFileSync} from 'node:fs';
const f='.env.local',existing=existsSync(f)?readFileSync(f,'utf8'):'';
if(/CLINIC_(?:ADMIN_PASSWORD_HASH|DOCTOR_PASSWORD_HASH|ENCRYPTION_KEY)=/.test(existing)){console.log('Existing clinic security settings found; not overwritten.');process.exit(0)}
const make=()=>{const password=randomBytes(15).toString('base64url'),salt=randomBytes(16).toString('hex');return {password,hash:salt+':'+scryptSync(password,salt,64).toString('hex')}};
const a=make(),d=make();writeFileSync(f,existing+'\nCLINIC_ADMIN_PASSWORD_HASH='+a.hash+'\nCLINIC_DOCTOR_PASSWORD_HASH='+d.hash+'\nCLINIC_ENCRYPTION_KEY='+randomBytes(32).toString('hex')+'\n',{mode:0o600});console.log('Save these passwords securely (shown once):\nAdmin: '+a.password+'\nDoctor: '+d.password);
