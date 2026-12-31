// Small, shared request guard. Reject oversized bodies even without Content-Length.
export class ClinicBodyError extends Error {
 constructor(status){super(status===413?'Request too large':'Invalid request body');this.status=status}
}
export function requestMediaType(request){
 return (request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase();
}
export async function readClinicBody(request,maxBytes){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes))throw new ClinicBodyError(413);
 if(!request.body)throw new ClinicBodyError(400);
 const reader=request.body.getReader(),chunks=[];let length=0;
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   length+=value.byteLength;
   if(length>maxBytes){await reader.cancel().catch(()=>{});throw new ClinicBodyError(413)}
   chunks.push(value);
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,length));
 }catch(error){if(error instanceof ClinicBodyError)throw error;throw new ClinicBodyError(400)}
 finally{reader.releaseLock()}
}
