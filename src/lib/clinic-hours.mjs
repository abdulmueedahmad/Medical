// Appointment dates are clinic-local calendar dates (Pakistan), never browser-local days.
export const CLINIC_HOURS_TEXT='Monday–Friday: 4–8 PM; Saturday: 4–6 PM; Sunday: Closed.';
export function clinicDay(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const value=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(value.getTime())||value.toISOString().slice(0,10)!==date)return null;
 return value.getUTCDay();
}
export function clinicToday(now=new Date()){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function clinicClosingMinutes(date){
 const day=clinicDay(date);
 return day===null||day===0?null:day===6?18*60:20*60;
}
export function timeMinutes(value){
 if(typeof value!=='string')return null;
 const time=value.trim();
 let m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
 if(m)return Number(m[1])*60+Number(m[2]);
 m=/^(0?[1-9]|1[0-2])(?::([0-5]\d))?\s*(AM|PM)$/i.exec(time);
 if(!m)return null;
 return (Number(m[1])%12+(m[3].toUpperCase()==='PM'?12:0))*60+Number(m[2]||0);
}
export function isClinicAppointmentTime(date,time){
 const close=clinicClosingMinutes(date),minutes=timeMinutes(time);
 return close!==null&&minutes!==null&&minutes>=16*60&&minutes<=close;
}
export function isFutureClinicAppointmentTime(date,time,now=new Date()){
 const minutes=timeMinutes(time);
 return isClinicAppointmentTime(date,time)&&new Date(date+'T'+clockTime(minutes)+':00+05:00').getTime()>now.getTime();
}
export function clockTime(minutes){
 return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
/** @param {string} date
 * @param {Date | null} [now]
 * @returns {string[]}
 */
export function clinicTimeSlots(date,now=null){
 const close=clinicClosingMinutes(date),slots=[];
 if(close===null)return slots;
 for(let minutes=16*60;minutes<=close;minutes+=30){if(now&&!isFutureClinicAppointmentTime(date,clockTime(minutes),now))continue;slots.push(String(Math.floor(minutes/60)%12).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+' PM')}
 return slots;
}
