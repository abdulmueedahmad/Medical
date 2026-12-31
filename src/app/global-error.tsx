'use client';

// Root-layout failures must not reveal server errors or invite blind payment retries.
export default function GlobalClinicError({reset}:{error:Error & {digest?:string};reset:()=>void}){
 return <html lang="en"><body style={{margin:0,fontFamily:'system-ui, sans-serif',background:'#f8fafc',color:'#172c33'}}>
  <main style={{maxWidth:540,margin:'12vh auto',padding:'24px',lineHeight:1.6}}>
   <p style={{color:'#08765e',fontWeight:600}}>Dr Sharif ENT Clinic</p>
   <h1>Temporarily unavailable</h1>
   <p>We couldn't load the website. If you submitted an appointment or payment, check its status with the clinic before trying again.</p>
   <button type="button" onClick={reset} style={{background:'#08765e',color:'white',border:0,borderRadius:8,padding:'12px 20px',font:'inherit',cursor:'pointer'}}>Try again</button>
   <p><a href="/patient/contact-us">Contact the clinic</a></p>
  </main>
 </body></html>
}
