import { handle } from '@/lib/clinic-api.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{action:string}> };
async function dispatch(request: Request, context: Context) { return handle(request,(await context.params).action); }
export { dispatch as GET, dispatch as POST, dispatch as PATCH };
