// Run once on a trusted clinic-owned computer, only for a new empty production database.
// Never use this script to replace a deployed encryption key.
import {randomBytes,scryptSync} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const file='.env.clinic-production-bootstrap.local';
const generate=()=>{const code=randomBytes(24).toString('base64url');const salt=randomBytes(16).toString('hex');return {code,hash:salt+':'+scryptSync(code,salt,64).toString('hex')}};
const a=generate(),d=generate();
const content=[
 'CLINIC_ENCRYPTION_KEY='+randomBytes(32).toString('hex'),
 'CLINIC_ADMIN_SETUP_HASH='+a.hash,
 'CLINIC_DOCTOR_SETUP_HASH='+d.hash
].join('\n')+'\n';
writeFileSync(file,content,{mode:0o600,flag:'wx'});
console.log('Created '+file+' (ignored by Git). Add these three settings to Vercel Production as Sensitive environment variables. Keep a protected offline backup of the encryption key separately from database backups.');
console.log('Deliver each setup code privately to its intended account holder only. Admin: '+a.code+'\nDoctor: '+d.code);
console.log('These are one-time setup codes, not passwords. Each staff member chooses a password and verifies their own recovery email.');
console.log('Do not share the generated file, codes or keys in chat, GitHub or build logs. Do not regenerate after the production database contains records.');
