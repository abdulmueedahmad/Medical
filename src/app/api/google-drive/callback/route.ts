import { googleDriveSetup } from '@/lib/clinic-google-drive-setup.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export async function GET(request: Request) { return googleDriveSetup(request); }
export async function POST(request: Request) { return googleDriveSetup(request); }
