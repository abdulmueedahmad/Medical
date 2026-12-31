'use client';

import {useEffect,useRef,useState} from 'react';
import {NEW_YEAR_DISMISS_KEY,visibleNewYearGreeting} from '@/lib/clinic-new-year.mjs';

export default function ClinicNewYearGreeting(){
 const [year,setYear]=useState<string|null>(null);
 const dismissedInMemory=useRef<string|null>(null);
 useEffect(()=>{
  const refresh=()=>{
   let dismissed=dismissedInMemory.current;
   try{dismissed=window.localStorage.getItem(NEW_YEAR_DISMISS_KEY)||dismissed}catch{/* browser privacy settings may block local storage */}
   setYear(visibleNewYearGreeting(new Date(),dismissed));
  };
  // Align checks with the minute boundary so the greeting expires at midnight.
  let timer:number;
  const tick=()=>{refresh();timer=window.setTimeout(tick,60000-Date.now()%60000);};
  tick();
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',refresh);
  return ()=>{
   window.clearTimeout(timer);
   document.removeEventListener('visibilitychange',refresh);
   window.removeEventListener('pageshow',refresh);
   window.removeEventListener('storage',refresh);
  };
 },[]);
 if(!year)return null;
 const dismiss=()=>{
  dismissedInMemory.current=year;
  try{window.localStorage.setItem(NEW_YEAR_DISMISS_KEY,year)}catch{/* still dismiss for this visit */}
  setYear(null);
 };
 return (
  <aside aria-label="New Year greeting" className="border-b border-[#c8aa71] bg-[#103a3b] text-white">
   <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-4 sm:items-center sm:gap-5 sm:px-6">
    <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#d3b779] bg-white/10 text-2xl text-[#f4dba2] sm:size-14 sm:text-3xl">✦</span>
    <div className="min-w-0 flex-1" role="status">
     <p className="text-lg font-bold leading-tight text-[#ffe1a1] sm:text-2xl">Happy New Year {year}!</p>
     <p className="mt-1 text-sm leading-relaxed text-white sm:text-base">Dr. Sharif ENT Clinic wishes you and your family a year of good health, peace and happiness.</p>
     <p lang="ur" dir="rtl" className="mt-1 text-start text-sm leading-relaxed text-[#e3f4ee]">نیا سال مبارک! اللہ آپ کو صحت، خوشی اور سکون عطا فرمائے۔</p>
    </div>
    <button type="button" onClick={dismiss} aria-label="Dismiss New Year greeting" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/50 text-2xl leading-none text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">×</button>
   </div>
  </aside>
 );
}
