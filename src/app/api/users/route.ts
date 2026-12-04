import {NextResponse} from 'next/server';
function denied(){return NextResponse.json({error:'Patient records are restricted to the secure doctor workspace.'},{status:403,headers:{'Cache-Control':'no-store'}})}
export {denied as GET,denied as POST,denied as PUT,denied as DELETE};
