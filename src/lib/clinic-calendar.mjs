// Generate a local calendar event without patient name, record ID, tracking token or diagnosis.
import {timeMinutes,clockTime,isFutureClinicAppointmentTime} from './clinic-hours.mjs';
const utc=value=>value.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
export function appointmentCalendar(date,time,{uid="",now=new Date()}={}){
 if(!isFutureClinicAppointmentTime(date,time,now)||typeof uid!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(uid))return null;
 const start=new Date(date+'T'+clockTime(timeMinutes(time))+':00+05:00');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dr Sharif ENT Clinic//Appointment Reminder//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid+'@drsharifentclinic.com','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'SUMMARY:Clinic appointment','DESCRIPTION:Confirm any appointment changes directly with the clinic.','BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:Clinic appointment reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
