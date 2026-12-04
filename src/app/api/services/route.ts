import {NextResponse} from 'next/server';
// Services are static public content; this legacy endpoint never persisted changes.
const headers={'Cache-Control':'no-store'};
function get(){return NextResponse.json({error:'Service information is available on the clinic website.'},{status:410,headers})}
function denied(){return NextResponse.json({error:'Service changes are not supported by this endpoint.'},{status:405,headers:{...headers,Allow:'GET'}})}
export {get as GET,denied as POST,denied as PUT,denied as PATCH,denied as DELETE};
