import type { Metadata } from 'next';
export const metadata: Metadata = {title:{absolute:'Dr Sharif Shahid | ENT Clinic in Multan'},description:'Visit Dr Sharif Shahid’s ENT clinic on Nishtar Road, Multan. Find clinic hours, ear, nose and throat care information and appointment enquiries.',alternates:{canonical:'/'},robots:{index:true,follow:true},openGraph:{title:'Dr Sharif Shahid | ENT Clinic in Multan',description:'ENT clinic information, location and appointment enquiries.',url:'/',images:[{url:'/assets/doctor.jpg',alt:'Dr Sharif ENT Clinic'}]}};
const clinicSchema = {'@context':'https://schema.org','@type':'MedicalClinic','@id':'https://www.drsharifentclinic.com/#clinic',name:'Dr Sharif Shahid Endoscopic ENT Head & Neck Surgery Clinic',url:'https://www.drsharifentclinic.com',telephone:'+923356372826',image:'https://www.drsharifentclinic.com/assets/doctor.jpg',address:{'@type':'PostalAddress',streetAddress:'Shop No. 53, Alam Sher Plaza, Nishtar Road, Lalazar Colony',addressLocality:'Multan',addressRegion:'Punjab',addressCountry:'PK'},openingHoursSpecification:[{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday'],opens:'16:00',closes:'20:00'},{'@type':'OpeningHoursSpecification',dayOfWeek:'Saturday',opens:'16:00',closes:'18:00'}]};
import HomeContent from './HomeContent';
export default function Page(){return <>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(clinicSchema).replace(/</g,'\\u003c')}} />
 <HomeContent />
 </>}
