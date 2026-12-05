'use client';
import {useEffect,useState} from 'react';
type Review={name?:string;rating?:number;text?:{text?:string};originalText?:{text?:string};relativePublishTimeDescription?:string;authorAttribution?:{displayName?:string;uri?:string};googleMapsUri?:string};
type Data={available:boolean;rating?:number;total?:number;mapsUri?:string;reviews?:Review[];attributions?:{provider?:string;providerUri?:string}[]};
const safeUrl=(s?:string)=>{try{const u=new URL(s||'');return u.protocol==='https:'?u.href:undefined}catch{return undefined}};
export default function GoogleReviews(){
 const [data,setData]=useState<Data|null>(null);
 useEffect(()=>{let active=true;const controller=new AbortController();
 fetch('/api/google-reviews',{cache:'no-store',signal:controller.signal}).then(r=>r.ok?r.json():null).then(d=>{if(active)setData(d)}).catch(()=>{});
 return()=>{active=false;controller.abort()};
 },[]);
 if(!data?.available)return <section className="max-w-7xl mx-auto px-6 py-12" aria-label="Google Maps reviews">
 <h2 className="text-3xl font-bold text-gray-900">Google Maps reviews</h2>
 <p className="text-gray-700 mt-2">Find the clinic on Google Maps to read or leave a Google review.</p>
 <a className="inline-block mt-3 text-blue-700 underline" href="https://www.google.com/maps/search/?api=1&amp;query=Dr%20Sharif%20Shahid%20Endoscopic%20ENT%20Head%20%26%20Neck%20Surgery%20Clinic" target="_blank" rel="noopener noreferrer">Find clinic on Google Maps</a>
 </section>;
 return <section className="max-w-7xl mx-auto px-6 py-12" aria-label="Google Maps reviews">
 <h2 className="text-3xl font-bold text-gray-900">Google Maps reviews</h2>
 <p className="text-gray-700 mt-2">{typeof data.rating==='number'?data.rating.toFixed(1)+' / 5':''}{typeof data.total==='number'?' · '+data.total+' Google ratings':''}</p>
 <p className="text-sm text-gray-600 mt-2">Selected reviews supplied by Google Maps, in Google's relevance order.</p>
 <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">{data.reviews?.map((review,i)=><article key={review.name||i} className="border border-gray-200 rounded-xl p-5">
 <p className="font-semibold text-gray-900">{safeUrl(review.authorAttribution?.uri)?<a href={safeUrl(review.authorAttribution?.uri)} target="_blank" rel="noopener noreferrer">{review.authorAttribution?.displayName||'Google reviewer'}</a>:review.authorAttribution?.displayName||'Google reviewer'}</p>
 <p className="text-sm text-gray-700">{review.rating} / 5 · {review.relativePublishTimeDescription}</p>
 <p className="mt-3 whitespace-pre-wrap break-words text-gray-700">{review.text?.text||review.originalText?.text}</p>
 {safeUrl(review.googleMapsUri)&&<a className="text-blue-700 text-sm" href={safeUrl(review.googleMapsUri)} target="_blank" rel="noopener noreferrer">Read on Google Maps</a>}
 </article>)}</div>
 <div className="mt-5 text-sm text-gray-700">Google Maps {data.attributions?.map((a,i)=><span key={i}> · {safeUrl(a.providerUri)?<a href={safeUrl(a.providerUri)}>{a.provider}</a>:a.provider}</span>)}</div>
 {safeUrl(data.mapsUri)&&<a className="inline-block mt-3 text-blue-700 underline" href={safeUrl(data.mapsUri)} target="_blank" rel="noopener noreferrer">View all reviews on Google Maps</a>}
 </section>
}
