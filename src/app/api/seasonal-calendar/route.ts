import {fetchConfirmedMonthStarts} from '@/lib/clinic-islamic-greeting.mjs';

// Anonymous same-origin public calendar. Do not forward visitor headers, credentials or data.
export async function GET(){
 const calendar=await fetchConfirmedMonthStarts();
 return Response.json(calendar,{headers:{
  'Cache-Control':calendar.feedReachable?'public, max-age=0, s-maxage=900, stale-while-revalidate=300':'public, max-age=0, s-maxage=60',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow'
 }});
}
