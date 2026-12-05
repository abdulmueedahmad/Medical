import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
export async function GET() {
  const key = process.env.CLINIC_GOOGLE_PLACES_API_KEY;
  const place = process.env.CLINIC_GOOGLE_PLACE_ID;
  // Explicit owner opt-in avoids unexpected billable Google requests.
  if (process.env.CLINIC_GOOGLE_REVIEWS_ENABLED !== '1' || !key || !place || !/^[A-Za-z0-9_-]{8,256}$/.test(place)) {
    return NextResponse.json({ available: false }, { headers });
  }
  try {
    const response = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(place), {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews,attributions' },
      cache: 'no-store', signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return NextResponse.json({ available: false }, { status: 503, headers });
    const data = await response.json();
    return NextResponse.json({ available: true, rating: data.rating, total: data.userRatingCount, mapsUri: data.googleMapsUri, reviews: Array.isArray(data.reviews) ? data.reviews : [], attributions: Array.isArray(data.attributions) ? data.attributions : [] }, { headers });
  } catch {
    return NextResponse.json({ available: false }, { status: 503, headers });
  }
}
