import { observeClinicRequest } from '@/lib/clinic-observability.mjs';
import { googleDriveSetup } from '@/lib/clinic-google-drive-setup.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export async function GET(request: Request) { return observeClinicRequest(request,'google-drive-setup',()=>googleDriveSetup(request)); }
export async function POST(request: Request) { return observeClinicRequest(request,'google-drive-setup',()=>googleDriveSetup(request)); }
