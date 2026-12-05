import { useState, useCallback, useEffect } from 'react';

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  service: string;
  verified: boolean;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ReviewFormData {
  name: string;
  email: string;
  phone: string;
  service: string;
  rating: number;
  comment: string;
}

export const useReviews = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const refresh = useCallback(async()=>{let offset:number|null=0;const items:Review[]=[];while(offset!==null){const r: Response=await fetch('/api/clinic/reviews?offset='+offset,{cache:'no-store'});if(!r.ok)throw Error('Unable to load reviews');const d: { reviews: Review[]; nextOffset?: number | null }=await r.json();items.push(...d.reviews);offset=d.nextOffset??null;}setReviews(items);},[]);
  useEffect(()=>{refresh().catch(()=>{});const timer=setInterval(()=>refresh().catch(()=>{}),30000);return()=>clearInterval(timer);},[refresh]);
  const addReview=useCallback(async(data:ReviewFormData)=>{setIsSubmitting(true);try {const r: Response=await fetch('/api/clinic/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,consent:true})});const result=await r.json();if(!r.ok)throw Error(result.error);if(result.review?.status==='approved')setReviews(old=>[result.review,...old.filter(x=>x.id!==result.review.id)]);return true;}catch(e){alert(e instanceof Error?e.message:'Review failed');return false;}finally{setIsSubmitting(false);}},[]);
  const getStats=useCallback(()=>{const ratingCounts={5:0,4:0,3:0,2:0,1:0};reviews.forEach(r=>ratingCounts[r.rating as keyof typeof ratingCounts]++);return {totalReviews:reviews.length,averageRating:reviews.length?reviews.reduce((a,r)=>a+r.rating,0)/reviews.length:0,ratingCounts};},[reviews]);
  return {reviews,allReviews:reviews,isSubmitting,addReview,getStats,approveReview:(_id:string)=>{},getPendingReviews:()=>[]};
};
