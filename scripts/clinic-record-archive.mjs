// Run only on an authorized clinic-owned machine, never in Vercel or ChatGPT.
import postgres from 'postgres';
import {open,realpath,lstat,readFile,unlink} from 'node:fs/promises';
import {resolve,dirname,basename,relative,isAbsolute} from 'node:path';
import {keyFromHex,cutoffDate,eligibleFor,archiveKind,manifest,encryptArchive,decryptArchive,digest,removeArchived,restoreArchived} from './clinic-record-archive-core.mjs';
if(process.env.VERCEL||process.env.CI)throw Error('Archive CLI must run on the clinic custodian machine');
const args=process.argv.slice(2),[action,a,b,confirmation]=args;
if(!['list','archive','verify','remove','restore'].includes(action))throw Error('Use list, archive <copy1> <copy2>, verify <copy1> <copy2>, remove <copy1> <copy2> <archive-id>, restore <copy1> <copy2> <archive-id>');
const root=await realpath(process.cwd());
async function external(path){if(!path)throw Error('Two external archive paths required');const parent=await realpath(dirname(resolve(path)));const target=resolve(parent,basename(path));const rel=relative(root,target);if(!rel||(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&!isAbsolute(rel)))throw Error('Archive and key files must be outside the source directory');return target}
async function secret(path){const file=await external(path),s=await lstat(file);if(!s.isFile()||s.isSymbolicLink()||(process.platform!=='win32'&&(s.mode&0o077)))throw Error('Secret must be a private regular file');return keyFromHex((await readFile(file,'utf8')).trim())}
const archiveKey=await secret(process.env.CLINIC_ARCHIVE_KEY_FILE),clinicalKey=await secret(process.env.CLINIC_RECORD_KEY_FILE);if(archiveKey.equals(clinicalKey))throw Error('Use separate archive and clinical keys');
const scope=process.env.CLINIC_ARCHIVE_SCOPE;if(!scope||scope.length>100)throw Error('Set a stable clinic-specific archive scope');
const years=Number(process.env.CLINIC_ARCHIVE_RETENTION_YEARS||10),cutoff=cutoffDate(new Date(),years);
const kind=process.env.CLINIC_ARCHIVE_KIND||'records';if(!['records','appointments'].includes(kind))throw Error('Invalid archive kind');
const url=new URL(process.env.CLINIC_ARCHIVE_DATABASE_URL||'');if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname||!url.username||url.search||url.hash||url.pathname.slice(1)!==process.env.CLINIC_ARCHIVE_DATABASE_NAME)throw Error('Use the approved direct database URL without query parameters and exact database name');
const sql=postgres(url.toString(),{ssl:{rejectUnauthorized:true},max:1,prepare:false,connect_timeout:15});
async function writeCopy(path,data){const f=await open(path,'wx',0o600);try{await f.writeFile(data);await f.sync()}catch(e){await f.close();await unlink(path).catch(()=>{});throw e}await f.close()}
async function pair(){const x=await external(a),y=await external(b);if(x===y||dirname(x)===dirname(y))throw Error('Use two separate archive locations');return [x,y]}
async function verified(){const [x,y]=await pair(),p=await lstat(x),q=await lstat(y);if(!p.isFile()||!q.isFile()||p.isSymbolicLink()||q.isSymbolicLink()||(p.dev===q.dev&&p.ino===q.ino)||p.size>8*1024*1024||q.size!==p.size)throw Error('Two distinct regular archive files required');const f=await readFile(x),g=await readFile(y);if(!f.equals(g))throw Error('Archive copies differ');const m=decryptArchive(f,archiveKey,scope);for(const r of m.rows)if(!eligibleFor(archiveKind(m),r,clinicalKey,m.cutoff))throw Error('Archive clinical integrity check failed');return {m,checksum:digest(f)}}
try{
 const [db]=await sql`SELECT current_database() AS name`;if(db.name!==process.env.CLINIC_ARCHIVE_DATABASE_NAME)throw Error('Database mismatch');
 if(action==='list'||action==='archive'){
  // Conservative bounded scan; no patient identifiers or contents printed. Offset enables later batches.
  const offset=Number(process.env.CLINIC_ARCHIVE_SCAN_OFFSET||0);if(!Number.isSafeInteger(offset)||offset<0)throw Error('Invalid scan offset');
  const rows=await sql`SELECT doc FROM public.clinic_items WHERE kind=${kind} AND doc->>'createdAt'<${cutoff} AND NOT (doc ? 'offlineDeviceId') AND NOT (doc ? 'offlinePayloadHash') ORDER BY doc->>'createdAt',id LIMIT 1000 OFFSET ${offset}`;
  const selected=rows.map(r=>r.doc).filter(r=>eligibleFor(kind,r,clinicalKey,cutoff)).slice(0,100);
  if(action==='list'){console.log(JSON.stringify({eligibleInScan:selected.length,scanned:rows.length,cutoff,scanOffset:offset}));}
  else{if(!selected.length)throw Error('No eligible old visits in scan');const [x,y]=await pair(),m=manifest(scope,selected,cutoff,kind),buf=encryptArchive(m,archiveKey);await writeCopy(x,buf);await writeCopy(y,buf);const v=await verified();console.log(JSON.stringify({archiveId:v.m.id,records:v.m.rows.length,checksum:v.checksum,deleted:0}));}
 }else{
  const {m,checksum}=await verified();
  if(action==='verify')console.log(JSON.stringify({archiveId:m.id,records:m.rows.length,checksum,verified:true}));
  else{
   if(confirmation!==m.id||process.env.CLINIC_ARCHIVE_OWNER_APPROVED!=='1'||process.env.CLINIC_ARCHIVE_RESTORE_REHEARSED!=='1'||process.env.CLINIC_ARCHIVE_INDEPENDENT_COPIES!=='1')throw Error('Explicit archive ID, owner/doctor approval, independent copy verification and restore rehearsal required');
   if(action==='remove'&&process.env.CLINIC_ARCHIVE_NO_LEGAL_HOLD!=='1')throw Error('Custodian must confirm retention and legal-hold review');
   const count=action==='remove'?await removeArchived(sql,m,clinicalKey,cutoff,checksum):await restoreArchived(sql,m,checksum);
   console.log(JSON.stringify({archiveId:m.id,action,records:count}));
  }
 }
}catch(e){console.error('Archive operation failed; no partial database transaction is committed. Review configuration and encrypted copies locally.');process.exitCode=1}finally{await sql.end({timeout:5})}
