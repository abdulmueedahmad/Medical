import {store} from '@/lib/clinic-store.mjs';
import {runPaymentNotificationCron} from '@/lib/clinic-payment-notifications.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(request:Request){
 return runPaymentNotificationCron(request,{getStore:store});
}
