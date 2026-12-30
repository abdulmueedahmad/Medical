// Capacity signals are deliberately conservative: missing measurements are not free space.
// The sizes must be bytes, not rounded dashboard percentages.
export function storageCapacity(used,limit){
 if(!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(limit)||limit<=0)return {state:'unknown',percent:null,availableBytes:null};
 const fraction=used/limit;
 return {state:used>=limit?'full':fraction>=.95?'critical':fraction>=.85?'high':fraction>=.70?'warning':'normal',percent:Math.round(fraction*1000)/10,availableBytes:Math.max(0,limit-used)};
}

// A doctor must be able to inspect/reclaim records even if the normal rate bucket
// cannot be inserted due to PostgreSQL disk_full. Only authenticated storage
// operations use this fallback; never public intake, login, or payment requests.
// It is a bounded process-local emergency throttle, not a distributed limiter.
export function capacityReadGuard({clock=Date.now,windowMs=60000,limit=3}={}){
 const buckets=new Map();
 return async function guarded(rate,key){
  try{await rate();return true}catch(error){
   if(error?.code!=='53100')throw error;
   const now=clock();
   for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);
   const bucket=buckets.get(key);
   if(bucket&&bucket.count>=limit)return false;
   if(!bucket&&buckets.size>=16)return false;
   if(bucket)bucket.count++;else buckets.set(key,{count:1,until:now+windowMs});
   return true;
  }
 };
}
