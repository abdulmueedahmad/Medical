import AppointmentForm from '../book-appointment/components/AppointmentForm';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'Online Payment | Dr. Sharif ENT Clinic',description:'Book a routine in-person checkup and pay online with JazzCash or Easypaisa.'};
export default function OnlinePaymentPage(){
 return <main className="min-h-screen bg-white text-gray-900">
  <section className="bg-gradient-to-r from-green-700 to-emerald-800 text-white py-14 px-5">
   <div className="max-w-5xl mx-auto space-y-4">
    <p className="font-medium text-green-100">Patient services</p>
    <h1 className="text-4xl md:text-5xl font-bold">Online Payment</h1>
    <p className="text-lg max-w-2xl">Book a routine in-person ENT checkup and pay from home using JazzCash or Easypaisa.</p>
    <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
     <div className="rounded-xl bg-white p-5 text-gray-900"><p className="text-sm text-gray-600">Routine checkup fee</p><p className="text-3xl font-bold text-green-700">PKR 2,000</p></div>
     <div className="rounded-xl bg-white p-5 text-gray-900"><p className="text-sm text-gray-600">Payment methods</p><p className="text-xl font-bold">JazzCash · Easypaisa</p></div>
    </div>
   </div>
  </section>
  <section className="max-w-4xl mx-auto px-5 pt-10 space-y-3">
   <h2 className="text-xl font-bold">How it works</h2>
   <ol className="list-decimal pl-6 space-y-2 text-gray-700"><li>Complete the booking form and select a payment method.</li><li>After your request is saved, use the displayed clinic account to transfer the fee.</li><li>Submit your transaction reference. The clinic verifies receipt and confirms your appointment.</li></ol>
   <p className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-amber-900">Do not send money before your booking is saved. If you already paid or booked, contact the clinic with your reference instead of making another payment. This service is not for emergencies.</p>
   <a className="text-green-700 underline font-medium" href="/patient/book-appointment">Book without online payment</a>
  </section>
  <AppointmentForm paymentOnly/>
 </main>
}
