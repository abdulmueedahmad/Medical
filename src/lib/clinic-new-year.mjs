// Calendar-only seasonal greeting. Pakistan time is shared by all clinic visitors.
const formatter=new Intl.DateTimeFormat('en-CA',{
 timeZone:'Asia/Karachi',calendar:'gregory',numberingSystem:'latn',
 year:'numeric',month:'2-digit',day:'2-digit'
});
export const NEW_YEAR_DISMISS_KEY='clinic-new-year-dismissed-year-v1';
export function newYearGreetingYear(at=new Date()){
 if(!(at instanceof Date)||!Number.isFinite(at.getTime()))return null;
 const parts=Object.fromEntries(formatter.formatToParts(at).map(({type,value})=>[type,value]));
 return parts.month==='01'&&parts.day==='01'?parts.year:null;
}
export function visibleNewYearGreeting(at,dismissedYear){
 const year=newYearGreetingYear(at);
 return year&&year!==dismissedYear?year:null;
}
