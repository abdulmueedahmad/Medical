import {observeClinicRequest,clinicCronResponse} from '../../../lib/clinic-observability.mjs';
import {timingSafeEqual} from 'node:crypto';
import {runReplicaQueue} from '../../../lib/clinic-d1-worker.mjs';
import {runOverflowReconciliation} from '../../../lib/clinic-api.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
async function run(request){
 const secret=process.env.CRON_SECRET;
 const actual=Buffer.from(request.headers.get('authorization')||'');
 const expected=Buffer.from('Bearer '+(secret||''));
 if(!secret||actual.length!==expected.length||!timingSafeEqual(actual,expected))return new Response(null,{status:401});
 const [replica,overflow]=await Promise.allSettled([runReplicaQueue(),runOverflowReconciliation()]);
 return clinicCronResponse(replica,overflow);
}
export async function GET(request){return observeClinicRequest(request,'clinic-replica-cron',()=>run(request))}
