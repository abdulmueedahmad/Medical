// Distinct from an embedded telemedicine service. A clinician creates a private
// Google Meet manually, after confirming identity and enabling restricted admission.
import {timeMinutes,clockTime,isClinicAppointmentTime} from './clinic-hours.mjs';
export function validateMeetLink(value){
 if(typeof value!=='string'||value.length>120)return null;
 try{const u=new URL(value.trim());if(u.protocol!=='https:'||u.hostname!=='meet.google.com'||u.port||u.username||u.password||u.search||u.hash||!/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(u.pathname))return null;return u.origin+u.pathname}catch{return null}
}
export const videoVisit=row=>typeof row?.service==='string'&&row.service.trim().toLowerCase()==='video consultation';
export function videoJoinWindow(row,at=new Date()){
 if(!videoVisit(row)||row.status!=='approved'||row.archivedAt||!isClinicAppointmentTime(row.scheduledDate,row.scheduledTime))return false;
 const start=Date.parse(row.scheduledDate+'T'+clockTime(timeMinutes(row.scheduledTime))+':00+05:00');
 return Number.isFinite(start)&&at.getTime()>=start-30*60000&&at.getTime()<=start+120*60000;
}
export function videoBinding(row){return [row.id,row.scheduledDate,row.scheduledTime].join('|')}
