import { store } from '@/lib/clinic-store.mjs';
import { createClinicHealthProbe, clinicHealthResponse, observeClinicRequest } from '@/lib/clinic-observability.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Read a synthetic non-patient key only. A successful query checks the real data adapter;
// errors produce 503 without revealing database details. No record is created or changed.
const probe = createClinicHealthProbe(async () => {
  const db = await store();
  await db.get('health_probe', 'clinic-health-readiness-v1');
});

export async function GET(request: Request) {
  return observeClinicRequest(request, 'system-health', async () => clinicHealthResponse(await probe()));
}
