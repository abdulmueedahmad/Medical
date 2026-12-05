// Safepay sandbox only. Never send patient or medical data. No live checkout or settlement.
const HOST='https://sandbox.api.getsafepay.com';
const API_KEY=/^sec_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function createSandboxCheckout({publicKey,secretKey},fetcher=fetch){
 if(typeof publicKey!=='string'||!API_KEY.test(publicKey)||typeof secretKey!=='string'||secretKey.length<16||secretKey.length>256||/\s/.test(secretKey))throw Error('Invalid sandbox API credentials');
 const request=async(path,payload)=>{
  const r=await fetcher(HOST+path,{method:'POST',headers:{'X-SFPY-MERCHANT-SECRET':secretKey,'Content-Type':'application/json','Accept':'application/json'},...(payload?{body:JSON.stringify(payload)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('Sandbox rejected the connection');
  return r.json();
 };
 const amount=200000;
 const session=await request('/order/payments/v3/',{merchant_api_key:publicKey,intent:'CYBERSOURCE',mode:'payment',entry_mode:'raw',currency:'PKR',amount,include_fees:false});
 const tracker=session?.data?.tracker;
 if(!tracker||!/^track_[a-f0-9-]{36}$/i.test(tracker.token)||tracker.environment!=='sandbox'||tracker.client!==publicKey||tracker.mode!=='payment'||tracker.purchase_totals?.quote_amount?.currency!=='PKR'||Number(tracker.purchase_totals?.quote_amount?.amount)!==amount)throw Error('Unexpected sandbox session response');
 const passport=await request('/client/passport/v1/token');
 if(typeof passport?.data!=='string'||passport.data.length<16||passport.data.length>4096)throw Error('Unexpected sandbox authorization response');
 const url=new URL(HOST+'/checkout/pay');
 for(const [k,v] of Object.entries({tracker:tracker.token,tbt:passport.data,environment:'sandbox',source:'hosted',redirect_url:'https://www.drsharifentclinic.com/doctor',cancel_url:'https://www.drsharifentclinic.com/doctor'}))url.searchParams.set(k,v);
 return {checkoutUrl:url.toString(),tracker:tracker.token,amount:2000,currency:'PKR',sandbox:true};
}
