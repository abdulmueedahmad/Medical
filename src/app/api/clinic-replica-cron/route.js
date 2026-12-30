import {timingSafeEqual} from 'node:crypto';
import {runReplicaQueue} from '../../../lib/clinic-d1-worker.mjs';
import {runOverflowReconciliation} from '../../../lib/clinic-api.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(request){
 const secret=process.env.CRON_SECRET;
 const actual=Buffer.from(request.headers.get('authorization')||'');
 const expected=Buffer.from('Bearer '+(secret||''));
 if(!secret||actual.length!==expected.length||!timingSafeEqual(actual,expected))return new Response(null,{status:401});
 const [replica,overflow]=await Promise.allSettled([runReplicaQueue(),runOverflowReconciliation()]);
 return Response.json({... (replica.status==='fulfilled'?replica.value:{status:'unavailable'}),overflow:overflow.status==='fulfilled'?overflow.value:{status:'unavailable'}},{status:replica.status==='rejected'||overflow.status==='rejected'?503:200,headers:{'Cache-Control':'no-store'}});
}
