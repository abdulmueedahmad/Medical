import { handle } from '@/lib/clinic-api.mjs';
import { observeClinicRequest } from '@/lib/clinic-observability.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{action:string}> };
async function dispatch(request: Request, context: Context) {
  const { action } = await context.params;
  return observeClinicRequest(request, action, () => handle(request, action));
}
export { dispatch as GET, dispatch as POST, dispatch as PATCH };
