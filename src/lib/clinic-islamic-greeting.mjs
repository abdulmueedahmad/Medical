// Public seasonal calendar only. No appointment, user, account or medical data.
// Only sourced Pakistan moon-sighting month starts are eligible. No calculated-date fallback.
const DAY=86400000;
const pkDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'});
const baseline=new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',calendar:'islamic-umalqura',numberingSystem:'latn',year:'numeric',month:'numeric',day:'numeric'});
export const ISLAMIC_DISMISS_PREFIX='clinic-islamic-greeting-dismissed-v1:';
export const MONTH_START_FEED='https://pakistan-hijri.github.io/hijri-api/hijri/overrides.json';
// Independent Pakistan month-start registry. Fixed Karachi reference, never visitor location.
// Documentation: https://astro.sindhilanguage.org/api/explorer/?category=lunar
export const REGISTRY_FEED='https://astro.sindhilanguage.org/api/hijri-date.php?date=today&timezone=Asia%2FKarachi';
// Confirmed by the Central Ruet-e-Hilal Committee, reported by APP on Dec 10 2026.
// https://www.app.com.pk/national/rajab-moon-sighted-first-rajab-on-friday/
export const KNOWN_MONTH_STARTS=Object.freeze({'1448-07-01':'2026-12-11'});
export function pakistanDate(at=new Date()){
 if(!(at instanceof Date)||!Number.isFinite(at.getTime()))return null;
 const p=Object.fromEntries(pkDate.formatToParts(at).map(({type,value})=>[type,value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function epoch(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NaN;
 const ms=Date.parse(date+'T00:00:00Z');
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date?ms:NaN;
}
// The astronomical baseline is solely a sanity bound for received data, never a trigger.
function plausibleStart(key,date){
 if(typeof key!=='string'||!/^1\d{3}-(0[1-9]|1[0-2])-01$/.test(key))return false;
 const ms=epoch(date);
 if(!Number.isFinite(ms))return false;
 const [year,month]=key.split('-').map(Number);
 for(let shift=-3;shift<=3;shift++){
  const p=Object.fromEntries(baseline.formatToParts(new Date(ms+shift*DAY)).map(({type,value})=>[type,value]));
  if(Number(p.year)===year&&Number(p.month)===month&&Number(p.day)===1)return true;
 }
 return false;
}
export function sanitizeMonthStarts(input,at=new Date()){
 const today=epoch(pakistanDate(at));
 const result={...KNOWN_MONTH_STARTS};
 if(!Number.isFinite(today)||!input||typeof input!=='object'||Array.isArray(input))return result;
 for(const [key,date] of Object.entries(input)){
  const ms=epoch(date);
  // Allow an announcement for tomorrow, but never an unobserved future month.
  if(!Object.hasOwn(KNOWN_MONTH_STARTS,key)&&ms<=today+DAY&&ms>=today-62*DAY&&plausibleStart(key,date))result[key]=date;
 }
 return result;
}
export function confirmedFeedStarts(payload,at=new Date()){
 const confirmed={};
 if(payload&&typeof payload==='object'&&payload.months&&typeof payload.months==='object'&&!Array.isArray(payload.months)){
  for(const [key,item] of Object.entries(payload.months)){
   // The feed's overrides (not its forecast calendar) contain only recorded sightings.
   if(item&&typeof item==='object'&&Array.isArray(item.sources)&&item.sources.some(s=>typeof s==='string'&&/^https:\/\/[^\s/]+\//.test(s)))confirmed[key]=item.date;
  }
 }
 return sanitizeMonthStarts(confirmed,at);
}
export function confirmedRegistryStarts(payload,at=new Date()){
 const r=payload?.data?.result;
 const today=pakistanDate(at);
 if(payload?.success!==true||r?.calendar_source!=='pakistan_month_start_registry'||r.calendar_status!=='confirmed_registry'||r.civil_gregorian_date!==today||r.effective_gregorian_date!==today)return {};
 if(!Number.isInteger(r.hijri_year)||!Number.isInteger(r.hijri_month)||!Number.isInteger(r.hijri_day)||r.hijri_day<1||r.hijri_day>30)return {};
 const key=r.hijri_year+'-'+String(r.hijri_month).padStart(2,'0')+'-01';
 const date=r.month_start_gregorian_date;
 if(!plausibleStart(key,date)||epoch(today)!==epoch(date)+(r.hijri_day-1)*DAY)return {};
 return {[key]:date};
}
async function getJson(fetcher,url){
 const res=await fetcher(url,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(3500),next:{revalidate:900}});
 if(!res.ok)return null;
 const raw=await res.text();
 return raw.length<=512000?JSON.parse(raw):null;
}
export async function fetchConfirmedMonthStarts(fetcher=fetch,at=new Date()){
 const [feed,registry]=await Promise.all([
  getJson(fetcher,MONTH_START_FEED).catch(()=>null),
  getJson(fetcher,REGISTRY_FEED).catch(()=>null)
 ]);
 const feedReachable=Boolean(feed?.months&&typeof feed.months==='object'&&!Array.isArray(feed.months));
 const monthStarts=confirmedFeedStarts(feed,at);
 const independent=confirmedRegistryStarts(registry,at);
 for(const [key,date] of Object.entries(independent)){
  if(Object.hasOwn(KNOWN_MONTH_STARTS,key))continue;
  // Conflicting announcements are not a reason to guess. Suppress that month.
  if(monthStarts[key]&&monthStarts[key]!==date)delete monthStarts[key];
  else monthStarts[key]=date;
 }
 return {monthStarts,feedReachable,registryConfirmed:Object.keys(independent).length>0};
}
const greetings=[
 {id:'islamic-new-year',month:1,day:1,title:'Islamic New Year Mubarak',urdu:'اسلامی نیا سال مبارک! اللہ آپ کو امن، صحت اور خوشحالی عطا فرمائے۔',message:'May the new Islamic year bring good health, peace and blessings.'},
 {id:'ashura',month:1,day:10,title:'Remembering Ashura',urdu:'یومِ عاشورہ پر امن، صبر اور دعاؤں کے ساتھ۔',message:'May this solemn occasion inspire patience, reflection and peace.'},
 {id:'milad',month:3,day:12,title:'Eid Milad-un-Nabi Mubarak',urdu:'عید میلاد النبی مبارک! اللہ آپ پر رحمتیں اور برکتیں نازل فرمائے۔',message:'May this blessed occasion bring mercy, peace and goodness to you and your family.'},
 // Religious nights begin on the preceding civil evening. For the decorative banner,
 // use the preceding Pakistan civil date and three calendar days (not prayer-time advice).
 {id:'miraj',month:7,day:26,title:'Shab-e-Miraj Mubarak',urdu:'شبِ معراج مبارک! اللہ آپ کی دعائیں قبول فرمائے۔',message:'May Allah bless you and your loved ones with health, peace and accepted prayers.'},
 {id:'barat',month:8,day:14,title:'Shab-e-Barat Mubarak',urdu:'شبِ برات مبارک! اللہ مغفرت، رحمت اور سلامتی عطا فرمائے۔',message:'Wishing you a blessed night of forgiveness, mercy and prayer.'},
 {id:'ramadan',month:9,day:1,title:'Ramadan Mubarak',urdu:'رمضان مبارک! اللہ آپ کے روزے اور عبادات قبول فرمائے۔',message:'May the blessed month bring peace, good health and accepted prayers.'},
 {id:'qadr',month:9,day:26,title:'Blessed Nights of Ramadan',urdu:'رمضان کی بابرکت راتیں! اللہ ہماری عبادات اور دعاؤں کو قبول فرمائے۔',message:'May Allah accept your worship and prayers during these blessed nights of Ramadan.'},
 {id:'eid-fitr',month:10,day:1,title:'Eid-ul-Fitr Mubarak',urdu:'عید الفطر مبارک! اللہ آپ کو صحت، خوشیاں اور برکتیں عطا فرمائے۔',message:'Dr. Sharif ENT Clinic wishes you and your family a joyful and blessed Eid.'},
 {id:'eid-adha',month:12,day:10,title:'Eid-ul-Adha Mubarak',urdu:'عید الاضحی مبارک! اللہ آپ کی قربانی اور دعائیں قبول فرمائے۔',message:'May Allah accept your sacrifices and bless your family with peace and good health.'}
];
export function islamicGreeting(at=new Date(),monthStarts={}){
 const today=epoch(pakistanDate(at));
 if(!Number.isFinite(today))return null;
 for(const [key,date] of Object.entries(sanitizeMonthStarts(monthStarts,at))){
  const [year,month]=key.split('-').map(Number);
  for(const greeting of greetings){
   if(greeting.month!==month)continue;
   const start=epoch(date)+(greeting.day-1)*DAY;
   if(today>=start&&today<start+3*DAY)return {...greeting,year,key:greeting.id+'-'+year,startDate:new Date(start).toISOString().slice(0,10),endDate:new Date(start+3*DAY).toISOString().slice(0,10)};
  }
 }
 return null;
}
