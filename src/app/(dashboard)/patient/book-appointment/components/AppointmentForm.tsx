"use client";

import {
  CalendarDaysIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import React, { useEffect, useState, useRef } from 'react';
import {clinicTimeSlots,isFutureClinicAppointmentTime,clinicDay,clinicToday,CLINIC_HOURS_TEXT} from '@/lib/clinic-hours.mjs';

type OfflineReceipt={id:string;state:'pending'|'received'|'attention';receipt?:{id:string;queueNumber:number;dateNeedsConfirmation:boolean;bookingId?:string};error?:string};
type OfflineBooking={queue:(p:Record<string,unknown>)=>Promise<string>;status:()=>Promise<OfflineReceipt|null>;flush:()=>Promise<void>;dismiss:()=>Promise<void>};
const offlineBooking=()=> (window as Window & {ClinicOfflineBooking?:OfflineBooking}).ClinicOfflineBooking;
function BookingIdReceipt({bookingId,queued=false}:{bookingId:string;queued?:boolean}){
 const [copyState,setCopyState]=useState('');
 async function copy(){try{await navigator.clipboard.writeText(bookingId);setCopyState('Booking ID copied.')}catch{setCopyState('Select the Booking ID above to copy it manually.');}}
 return <div className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-white p-4"><p className="font-semibold text-teal-900">Your Booking ID</p><p className="select-all break-all rounded-lg bg-slate-100 p-3 font-mono text-sm text-slate-900">{bookingId}</p><button type="button" onClick={()=>void copy()} className="rounded-lg bg-teal-800 px-4 py-3 font-semibold text-white">Copy Booking ID</button>{copyState&&<p role="status" className="text-sm">{copyState}</p>}<p className="text-sm">{queued?'Use this ID after your request is imported into the main database.':'Paste this ID in the patient portal to check if your appointment is pending or confirmed, including the confirmed date and time.'} Keep it private; it is valid for 90 days after the booking is recorded.</p><a className="block font-semibold underline text-teal-800" href="/patient-portal">Check appointment status</a></div>
}
const AppointmentForm = ({paymentOnly=false}:{paymentOnly?:boolean}) => {
  const [offlineState,setOfflineState]=useState<OfflineReceipt|null>(null);
  const [offlineConsent,setOfflineConsent]=useState(false);
  const [cloudAvailable,setCloudAvailable]=useState(false),[cloudConsent,setCloudConsent]=useState(false),[cloudReceipt,setCloudReceipt]=useState<string|null>(null),[cloudBookingId,setCloudBookingId]=useState('');
  const cloudToken=useRef('');
  useEffect(()=>{if(paymentOnly)return;let live=true;fetch('/api/clinic/storage-overflow-public-status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(live)setCloudAvailable(d?.available===true)}).catch(()=>{});return ()=>{live=false}},[paymentOnly]);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [wa, setWa] = useState('');
  const [consent, setConsent] = useState(false);
  const [consentError,setConsentError] = useState(false);
  const [online, setOnline] = useState<''|'jazzcash'|'easypaisa'>('');
  const [available, setAvailable] = useState<string[]>([]);
  const [paymentLoading,setPaymentLoading] = useState(true);
  const [service, setService] = useState('Clinic appointment');
  const [surgeryId, setSurgeryId] = useState('');
  const [payment, setPayment] = useState<{id:string;token:string;method:'jazzcash'|'easypaisa';accountName:string;accountNumber:string;amount:number;test:boolean}|null>(null);
  const [reference,setReference] = useState('');
  const [paymentSubmitted,setPaymentSubmitted] = useState(false);
  const [booking,setBooking] = useState<{id:string;queueNumber:number;trackingCode?:string;bookingId?:string}|null>(null);
  const [submittedReference,setSubmittedReference] = useState('');
  useEffect(()=>{if(booking){document.getElementById('appointment-result')?.scrollIntoView({block:'start'});document.getElementById('appointment-result')?.focus({preventScroll:true});}},[booking,paymentSubmitted]);
  useEffect(()=>{
    let active=true;
    const query=new URLSearchParams(window.location.search);setService(paymentOnly?'Clinic appointment':query.get('service') || 'Clinic appointment');setSurgeryId(paymentOnly?'':query.get('surgery')||'');
    fetch('/api/clinic/payment-config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
      if(active)setAvailable(Array.isArray(d?.methods)?d.methods.filter((m:unknown)=>m==='jazzcash'||m==='easypaisa'):[]);
    }).catch(()=>{}).finally(()=>{if(active)setPaymentLoading(false)});
    return ()=>{active=false};
  },[paymentOnly]);
  useEffect(()=>{
    if(paymentOnly)return;
    let active=true;
    const refresh=()=>offlineBooking()?.status().then(state=>{if(active)setOfflineState(state)}).catch(()=>{});
    refresh();window.addEventListener('clinic-offline-booking-change',refresh);const timer=window.setInterval(refresh,2000);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('clinic-offline-booking-change',refresh)};
  },[paymentOnly]);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    preferredDate: '',
    preferredTime: '',
    doctor: '',
    symptoms: '',
    urgency: 'routine'
  });

  const [availability,setAvailability]=useState<{date:string;slots:string[]}|null>(null);
  const [checkingSlots,setCheckingSlots]=useState(false);
  useEffect(()=>{
    const date=formData.preferredDate;if(!date){setAvailability(null);setCheckingSlots(false);return;}
    const controller=new AbortController();setAvailability(null);setCheckingSlots(true);
    fetch('/api/clinic/appointment-availability?date='+encodeURIComponent(date),{cache:'no-store',signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(d=>{
        if(controller.signal.aborted||d?.date!==date||!Array.isArray(d.slots))return;
        setAvailability({date,slots:d.slots});
        setFormData(p=>p.preferredDate===date&&p.preferredTime&&!d.slots.includes(p.preferredTime)?{...p,preferredTime:''}:p);
      }).catch(()=>{}).finally(()=>{if(!controller.signal.aborted)setCheckingSlots(false)});
    return()=>controller.abort();
  },[formData.preferredDate]);
  const timeSlots=clinicTimeSlots(formData.preferredDate,new Date()).filter(t=>!availability||availability.date!==formData.preferredDate||availability.slots.includes(t));

  // const doctors = [
  //   { id: 'dr-ahmed', name: 'Dr. Ahmed Hassan', specialty: 'General Medicine' },
  //   { id: 'dr-fatima', name: 'Dr. Fatima Khan', specialty: 'Internal Medicine' },
  //   { id: 'dr-ali', name: 'Dr. Ali Raza', specialty: 'Cardiology' },
  //   { id: 'dr-sara', name: 'Dr. Sara Malik', specialty: 'Pediatrics' },
  //   { id: 'dr-omar', name: 'Dr. Omar Sheikh', specialty: 'Dermatology' }
  // ];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      ...(name==='preferredDate'&&!isFutureClinicAppointmentTime(value,prev.preferredTime)?{preferredTime:''}:{})
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy||booking||wa||payment||offlineState||cloudReceipt) return;
    if(!isFutureClinicAppointmentTime(formData.preferredDate,formData.preferredTime)){setNotice('Choose a future checkup time during clinic hours: '+CLINIC_HOURS_TEXT);return;}
    if(!consent){setConsentError(true);const box=document.getElementById('appointment-consent');box?.scrollIntoView({block:'center',behavior:'instant'});box?.focus({preventScroll:true});return;}
    setConsentError(false);setBusy(true); setNotice(''); setWa('');
    try {
      const query=new URLSearchParams(window.location.search);const service=paymentOnly?'Clinic appointment':query.get('service')||'Clinic appointment';const surgeryId=paymentOnly?'':query.get('surgery')||'';
      if(paymentOnly&&(!online||!available.includes(online)||formData.urgency!=='routine'))throw Error('Select an available online payment method for a routine checkup.');
      if(!navigator.onLine){
        if(paymentOnly||online||formData.urgency!=='routine')throw Error('Internet is required for online payment and urgent requests. For an emergency seek immediate medical care.');
        if(!offlineConsent)throw Error('Enable encrypted offline storage consent below before saving an offline request.');
        const queue=offlineBooking();if(!queue)throw Error('Offline booking unavailable. Connect once or call the clinic.');
        await queue.queue({firstName:formData.firstName,lastName:formData.lastName,phone:formData.phone,email:formData.email,preferredDate:formData.preferredDate,preferredTime:formData.preferredTime,urgency:'routine',service,consent,...(surgeryId?{surgeryId}:{})});
        setOfflineState(await queue.status());setFormData(prev=>Object.fromEntries(Object.entries(prev).map(([k,v])=>[k,k==='urgency'?v:''])) as typeof prev);setConsent(false);setOfflineConsent(false);
        setNotice('Saved securely on this device. Not yet sent to clinic.');
        return;
      }
      const resilient=cloudAvailable&&cloudConsent&&!paymentOnly&&!online&&!surgeryId&&formData.urgency==='routine'&&['clinic appointment','routine checkup'].includes(service.toLowerCase());
      if(resilient&&!cloudToken.current)cloudToken.current=crypto.randomUUID();
      const response = await fetch(resilient?'/api/clinic/book-resilient':'/api/clinic/book', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...formData,service,consent,...(resilient?{cloudConsent:true,requestToken:cloudToken.current}:{}),...(surgeryId?{surgeryId}:{}),...(online&&!surgeryId&&formData.urgency==='routine'&&service.toLowerCase()==='clinic appointment'?{paymentMethod:online}:{})})});
      const data = await response.json(); if(!response.ok) throw new Error(data.error || 'Unable to save request');
      if(resilient&&response.status===202&&data.state==='queued_not_confirmed'&&/^[a-f0-9]{64}$/.test(data.requestId)){setCloudReceipt(data.requestId);setCloudBookingId(typeof data.bookingId==='string'?data.bookingId:'');setFormData(prev=>Object.fromEntries(Object.entries(prev).map(([k,v])=>[k,k==='urgency'?v:''])) as typeof prev);setConsent(false);setCloudConsent(false);setNotice('');return;}
      if(!data.id||!Number.isSafeInteger(data.queueNumber))throw Error('The clinic could not verify a booking receipt. Contact the clinic before retrying.');
      setBooking({id:data.id,queueNumber:data.queueNumber,trackingCode:typeof data.trackingCode==='string'?data.trackingCode:undefined,bookingId:typeof data.bookingId==='string'?data.bookingId:undefined});
      if(data.payment){setPayment({id:data.id,...data.payment});setNotice('Request saved. Queue #'+data.queueNumber+'. Complete the payment steps below. Your appointment is not yet confirmed.');}
      else setNotice('Request saved. Queue #'+data.queueNumber+'. Pending admin approval; please wait for the clinic to confirm your time.');
      setWa('https://wa.me/923072027492?text='+encodeURIComponent('Appointment queue #'+data.queueNumber+'. Reference: '+data.id+'. Please confirm my appointment.'));
    } catch(error) {setNotice(error instanceof Error?error.message:'Unable to save appointment. Please try again.');} finally {setBusy(false);}
  };

  async function submitPayment(){
    if(!payment||busy||paymentSubmitted)return;
    setBusy(true);
    try {
      const r=await fetch('/api/clinic/payment-submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:payment.id,token:payment.token,reference})});
      const data=await r.json();if(!r.ok)throw Error(data.error||'Unable to submit payment reference');
      setSubmittedReference(reference.trim());setPaymentSubmitted(true);setReference('');setNotice('Payment reference submitted. Await admin verification and appointment confirmation. Do not pay again.');
    }catch(e){setNotice(e instanceof Error?e.message:'Unable to submit reference. Contact the clinic; do not pay twice.');}finally{setBusy(false)}
  }

  return (
    <section className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            {paymentOnly?'Book and Pay Online':surgeryId?'Book Surgical Consultation':'Book Your Appointment'}
          </h2>
          <p className="text-xl text-gray-600">
            {paymentOnly?'Routine in-person ENT checkup · PKR 2,000':'Fill in your details to schedule your healthcare appointment'}
          </p>
        </div>

        {!booking&&surgeryId&&<div className="mb-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-teal-950"><p className="font-semibold">Selected procedure: {service}</p><p className="mt-1 text-sm">This request is for a surgical consultation. The doctor will confirm suitability, price and the operation date.</p></div>}
        {!paymentOnly&&offlineState&&<section className="rounded-xl border bg-amber-50 p-4 space-y-3 mb-5" role="status">
          <h3 className="font-bold">Offline appointment status</h3>
          <p>{offlineState.state==='pending'?'Saved on this device — not yet received by the clinic. Reconnect to send automatically.':offlineState.state==='received'?'Received by clinic. Queue #'+offlineState.receipt?.queueNumber+'. '+(offlineState.receipt?.bookingId?'Await confirmation.':'Reference: '+offlineState.receipt?.id+'. Await confirmation.')+(offlineState.receipt?.dateNeedsConfirmation?' Your preferred date or time needs confirmation; the clinic will arrange a valid time.':''):offlineState.error}</p>
          {offlineState.state==='received'&&offlineState.receipt?.bookingId&&<BookingIdReceipt bookingId={offlineState.receipt.bookingId}/>}
          {offlineState.state==='pending'?<button type="button" className="underline" onClick={()=>offlineBooking()?.flush().catch(()=>setNotice('Not sent yet. Check your connection.'))}>Retry delivery</button>:<button type="button" className="underline" onClick={()=>{if(window.confirm('Remove local receipt or failed request? Contact clinic before submitting again.'))void offlineBooking()?.dismiss()}}>Dismiss receipt / failed request</button>}
          <p><a href="tel:+923356372826" className="underline">Call clinic</a> if you need assistance. Do not clear browser storage while pending.</p>
        </section>}
        {cloudReceipt&&<section role="status" className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-3"><h3 className="text-xl font-bold">Appointment request securely queued</h3><p>The main database is at capacity or temporarily read-only. Your routine request was stored encrypted in clinic secondary storage. It has no queue number or confirmed time yet. The clinic will import it when the main database is available.</p>{cloudBookingId?<><BookingIdReceipt bookingId={cloudBookingId} queued/><details className="text-sm"><summary className="cursor-pointer">Reference for clinic support</summary><p className="break-all">{cloudReceipt}</p></details></>:<p className="break-all">Keep this reference: <strong>{cloudReceipt}</strong></p>}<p>Do not book again or transfer a payment for this request. Call the clinic if the appointment is urgent or the preferred time is near.</p><a className="underline" href="tel:+923356372826">Call clinic</a></section>}
        <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">This clinic does not provide emergency services. For a medical emergency, call <a className="underline font-semibold" href="tel:1122">Rescue 1122</a> or visit a hospital emergency department.</p>
        {!booking&&!offlineState&&!cloudReceipt&&<form id="appointment-form" onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-4 sm:p-8 border border-gray-100">
          {/* Personal Information */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Personal Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name *
                </label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your first name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name *
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your last name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <EnvelopeIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="your.email@example.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <div className="relative">
                  <PhoneIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="0335 6372826"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Address Information */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <MapPinIcon className="w-5 h-5 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Address Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Address *
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your complete address"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Multan"
                  required
                />
              </div>
            </div>
          </div>

          {/* Appointment Details */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <CalendarDaysIcon className="w-5 h-5 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Appointment Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Date *
                </label>
                <input
                  type="date"
                  name="preferredDate"
                  value={formData.preferredDate}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  min={clinicToday()}
                  max={new Date(Date.parse(clinicToday())+90*86400000).toISOString().slice(0,10)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Time *
                </label>
                <select
                  name="preferredTime"
                  value={formData.preferredTime}
                  onChange={handleInputChange}
                  disabled={timeSlots.length===0||checkingSlots}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  required
                >
                  <option value="">{clinicDay(formData.preferredDate)===0?'Sunday — Clinic closed':!formData.preferredDate?'Select date first':timeSlots.length===0?'No remaining slots — choose another date':checkingSlots?'Checking availability…':'Select preferred time'}</option>
                  {timeSlots.map((time) => (
                    <option key={time} value={time}>{time}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-600 mt-2">{CLINIC_HOURS_TEXT} All times PKT. Booking requests can be submitted anytime.</p>
              </div>
              {/* <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Doctor
                </label>
                <select
                  name="doctor"
                  value={formData.doctor}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                >
                  <option value="">Any available doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={`${doctor.name} - ${doctor.specialty}`}>
                      {doctor.name} - {doctor.specialty}
                    </option>
                  ))}
                </select>
              </div> */}
            </div>
          </div>

          {/* Medical Information */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <DocumentTextIcon className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Medical Information</h3>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Urgency Level *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { value: 'routine', label: 'Routine', color: 'green', desc: 'Regular check-up' },
                    { value: 'urgent', label: 'Time-sensitive', color: 'yellow', desc: 'Subject to clinic confirmation' }
                  ].filter(urgency=>!paymentOnly||urgency.value==='routine').map((urgency) => (
                    <label key={urgency.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="urgency"
                        value={urgency.value}
                        checked={formData.urgency === urgency.value}
                        onChange={handleInputChange}
                        className="sr-only"
                      />
                      <div className={`p-4 border-2 rounded-lg transition-colors ${
                        formData.urgency === urgency.value
                          ? `border-${urgency.color}-500 bg-${urgency.color}-50`
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="text-center">
                          <p className="font-semibold text-gray-900">{urgency.label}</p>
                          <p className="text-sm text-gray-600">{urgency.desc}</p>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Symptoms or Reason for Visit
                </label>
                <textarea
                  name="symptoms"
                  value={formData.symptoms}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Please describe your symptoms or reason for the appointment..."
                />
              </div>
            </div>
          </div>

          {paymentOnly&&available.length===0&&!payment&&<p role="status" className="mb-5 rounded-lg border bg-gray-50 p-4 text-gray-800">{paymentLoading?'Checking online payment availability…':'Online payment is currently unavailable. Do not transfer money. Contact the clinic or use Book Appointment.'}</p>}
          {available.length>0&&formData.urgency==='routine'&&service.toLowerCase()==='clinic appointment'&&!payment&&<fieldset className="mb-6 rounded-xl border border-gray-200 p-4 space-y-3"><legend className="font-semibold text-gray-900">Routine checkup payment</legend>{!paymentOnly&&<label className="flex min-h-12 cursor-pointer gap-3 items-center rounded-lg border border-gray-200 p-3"><input type="radio" name="paymentMethod" className="h-6 w-6 min-w-6 shrink-0 accent-green-700" checked={!online} onChange={()=>setOnline('')}/>Book without online payment</label>}{available.includes('jazzcash')&&<label className="flex min-h-12 cursor-pointer gap-3 items-center rounded-lg border border-gray-200 p-3"><input type="radio" name="paymentMethod" className="h-6 w-6 min-w-6 shrink-0 accent-green-700" checked={online==='jazzcash'} onChange={()=>setOnline('jazzcash')}/>Pay online with JazzCash — PKR 2,000</label>}{available.includes('easypaisa')&&<label className="flex min-h-12 cursor-pointer gap-3 items-center rounded-lg border border-gray-200 p-3"><input type="radio" name="paymentMethod" className="h-6 w-6 min-w-6 shrink-0 accent-green-700" checked={online==='easypaisa'} onChange={()=>setOnline('easypaisa')}/>Pay online with Easypaisa — PKR 2,000</label>}<p className="text-sm text-gray-600">Save the request before transferring. The clinic must verify the payment and confirm your time.</p></fieldset>}
          <div className="mb-5">
            <label htmlFor="appointment-consent" className={'flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border-2 p-4 text-sm leading-relaxed text-gray-800 '+(consent?'border-green-600 bg-green-50':consentError?'border-red-500 bg-red-50':'border-gray-300 bg-gray-50')}>
              <input id="appointment-consent" name="consent" type="checkbox" aria-required="true" aria-invalid={consentError} aria-describedby={consentError?'appointment-consent-error':'appointment-consent-description'} checked={consent} disabled={busy||!!wa||!!payment} onChange={e=>{setConsent(e.target.checked);setConsentError(false)}} className="mt-1 h-7 w-7 min-w-7 shrink-0 cursor-pointer accent-green-700" style={{width:28,height:28,minWidth:28,minHeight:28,flexShrink:0,appearance:'auto',WebkitAppearance:'checkbox'}}/>
              <span><strong className="block mb-1 text-base">I agree to the required patient consent</strong><span id="appointment-consent-description">I consent to secure storage of my appointment and clinical information for care coordination. Clinical information is restricted to the doctor. Do not use this form for emergencies.</span></span>
            </label>
            {consentError&&<p id="appointment-consent-error" role="alert" className="mt-2 font-medium text-red-700">Please tick the consent checkbox above before continuing.</p>}
          </div>
          {!paymentOnly&&<label className="flex items-start gap-3 mb-4 text-sm text-gray-700"><input type="checkbox" checked={offlineConsent} onChange={e=>setOfflineConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0"/>Allow encrypted storage of booking and contact details on this device if offline (routine requests only; symptoms and address are not queued). After delivery, a private status-only Booking ID is saved on this device until you dismiss the receipt. Your request will be sent when internet returns. Use a private device; do not clear storage before delivery.</label>}
          {cloudAvailable&&!paymentOnly&&!online&&!surgeryId&&formData.urgency==='routine'&&['clinic appointment','routine checkup'].includes(service.toLowerCase())&&<label className="flex items-start gap-3 mb-4 text-sm text-gray-700"><input type="checkbox" checked={cloudConsent} disabled={busy} onChange={e=>setCloudConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0"/><span>Allow encrypted secondary storage if the main database reaches critical capacity. Only my routine booking and contact details may be queued in Cloudflare D1 or the clinic-only Google Drive folder; symptoms, address, medical history and payments are not included in the secondary copy. A queued request is not a confirmed appointment.</span></label>}
          {notice && <p role="status" className="my-4 rounded-lg bg-blue-50 p-4 text-blue-900">{notice}</p>}
          {/* Submit Button */}
          <div className="text-center">
            <button
              type="submit" disabled={busy || !!wa || !!payment || (paymentOnly&&(!online||!available.includes(online)))}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-12 rounded-xl transition-colors shadow-lg hover:shadow-xl"
            >
              {paymentOnly?'Save Booking and Continue to Payment':'Book Appointment'}
            </button>
            <p className="text-sm text-gray-600 mt-4">
              Your request is saved first. The clinic will confirm the date and time; WhatsApp is available after submission. Without internet, call or SMS the clinic if mobile service is available.
            </p>
          </div>
        </form>}
        {booking&&<section id="appointment-result" tabIndex={-1} className="scroll-mt-36 rounded-2xl border border-gray-200 bg-white p-5 sm:p-8 shadow-sm space-y-5 text-gray-900">
          <div className="rounded-xl bg-green-50 border border-green-200 p-4" role="status">
            <h3 className="text-xl font-bold text-green-800">{paymentSubmitted?'Payment reference submitted':payment?'Booking saved — continue to payment':'Appointment request received'}</h3>
            <p className="mt-2 text-sm text-gray-800">Queue #{booking.queueNumber} · Appointment not yet confirmed</p>
            {booking.bookingId?<BookingIdReceipt bookingId={booking.bookingId}/>:<p className="mt-1 text-sm break-all">Booking reference: <strong>{booking.id}</strong></p>}
            {!booking.bookingId&&booking.trackingCode&&<div className="mt-4 space-y-2 rounded-lg border bg-white p-3"><p className="font-semibold">Private appointment tracking code</p><p className="text-xs">Keep this code and booking reference private. It is valid for 90 days. Do not send it on WhatsApp or share publicly.</p><p className="break-all font-mono text-sm select-all">{booking.trackingCode}</p><a className="font-semibold underline text-teal-800" href="/patient-portal">Check appointment status</a></div>}
            {paymentSubmitted&&<p className="mt-3 text-sm">Your reference is awaiting admin verification. Do not pay again.</p>}
          </div>
          {payment&&<div className="rounded-xl border border-gray-200 p-4 space-y-3">
            <h4 className="text-lg font-bold">{payment.method==='easypaisa'?'Easypaisa':'JazzCash'} · PKR {payment.amount.toLocaleString('en-PK')}</h4>
            {payment.test&&<p className="font-semibold text-red-800">Preview test only — no real money is transferred.</p>}
            {paymentSubmitted?<><p className="break-all text-sm">Submitted transaction reference: <strong>{submittedReference}</strong></p><p className="font-medium text-amber-800">Pending admin verification</p><p className="text-sm text-gray-700">Keep your receipt and booking reference. The clinic will confirm your appointment after checking the payment.</p></>:<>
              {payment.test?<p>Enter a fictional transaction reference to test the workflow.</p>:<><p>Account holder: <strong>{payment.accountName}</strong></p><p>Account number: <strong>{payment.accountNumber}</strong></p><p>Transfer exactly PKR 2,000 using your selected wallet. Verify the recipient first. Never share your PIN or OTP.</p></>}
              <label className="block font-medium" htmlFor="payment-reference">Transaction reference</label>
              <input id="payment-reference" value={reference} onChange={e=>setReference(e.target.value)} maxLength={64} className="block w-full border rounded-lg bg-white px-3 py-3" placeholder="Transaction ID from receipt" autoComplete="off"/>
              <button type="button" disabled={busy||reference.trim().length<6} onClick={submitPayment} className="w-full rounded-lg bg-blue-700 text-white px-4 py-3 disabled:opacity-50">{busy?'Submitting…':'Submit payment reference'}</button>
              <p className="text-sm text-gray-700">If you already transferred or something fails, contact the clinic before paying again. No automatic refunds.</p>
            </>}
          </div>}
          {notice&&!paymentSubmitted&&<p role="status" className="rounded-lg bg-blue-50 p-3 text-blue-900">{notice}</p>}
          {wa&&(!payment||paymentSubmitted)&&<a href={wa} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-green-600 p-3 text-center text-green-700 font-semibold">Contact clinic on WhatsApp (optional)</a>}
          {(!payment||paymentSubmitted)&&<a href="/patient" className="block text-center text-blue-700 font-medium underline">Return to home</a>}
        </section>}
      </div>
    </section>
  );
};

export default AppointmentForm;
