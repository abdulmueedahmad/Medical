import { NextResponse } from 'next/server';
import { queryD1 } from '../../../utils/d1';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const rows = await queryD1<{ ok: number }>('SELECT 1 AS ok');
    if (rows[0]?.ok !== 1) throw new Error('Unexpected result');
    return NextResponse.json({ connected: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ connected: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
