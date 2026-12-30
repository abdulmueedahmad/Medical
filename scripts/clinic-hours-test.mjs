import test from 'node:test';
import assert from 'node:assert/strict';
import {clinicDay,clinicToday,clinicTimeSlots,isClinicAppointmentTime,isFutureClinicAppointmentTime,timeMinutes} from '../src/lib/clinic-hours.mjs';
test('weekday 4–8 PM; Saturday 4–6 PM; Sunday closed',()=>{
 assert.equal(clinicDay('2099-01-01'),4);
 assert.equal(clinicDay('2099-01-03'),6);
 assert.equal(clinicDay('2099-01-04'),0);
 assert.deepEqual(clinicTimeSlots('2099-01-01'),['04:00 PM','04:30 PM','05:00 PM','05:30 PM','06:00 PM','06:30 PM','07:00 PM','07:30 PM','08:00 PM']);
 assert.deepEqual(clinicTimeSlots('2099-01-03'),['04:00 PM','04:30 PM','05:00 PM','05:30 PM','06:00 PM']);
 assert.deepEqual(clinicTimeSlots('2099-01-04'),[]);
});
test('server checks both time formats and rejects all outside-hours selections',()=>{
 for(const valid of [['2099-01-01','16:00'],['2099-01-01','8 PM'],['2099-01-03','18:00'],['2099-01-03','05:30 PM']])assert.equal(isClinicAppointmentTime(...valid),true);
 for(const invalid of [['2099-01-01','12:00 PM'],['2099-01-01','20:01'],['2099-01-01','22:00'],['2099-01-03','18:01'],['2099-01-04','16:00'],['2099-02-31','16:00'],['2099-01-01','25:00'],['','16:00']])assert.equal(isClinicAppointmentTime(...invalid),false);
 assert.equal(timeMinutes('12:00 AM'),0);
});
test('requests at any hour may select a future opening-time slot in Pakistan',()=>{
 const night=new Date('2099-01-01T17:00:00Z'); // 22:00 PKT
 assert.equal(clinicToday(night),'2099-01-01');
 assert.deepEqual(clinicTimeSlots('2099-01-01',night),[]);
 assert.equal(isFutureClinicAppointmentTime('2099-01-02','04:00 PM',night),true);
 const noon=new Date('2099-01-03T07:00:00Z'); // Saturday noon
 assert.equal(isFutureClinicAppointmentTime('2099-01-03','16:00',noon),true);
 assert.equal(isFutureClinicAppointmentTime('2099-01-03','12:00',noon),false);
 assert.equal(isFutureClinicAppointmentTime('2099-01-03','18:30',noon),false);
 assert.equal(clinicToday(new Date('2099-01-01T20:00:00Z')),'2099-01-02');
});
