import { headers } from 'next/headers';

type D1Value = string | number | null;
type D1Result<T> = { success: boolean; results: T[] };
type D1Response<T> = { success: boolean; result?: D1Result<T>[] };

// Server-only: importing next/headers prevents use in client components.
export async function queryD1<T = Record<string, unknown>>(sql: string, params: D1Value[] = []): Promise<T[]> {
  await headers();
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const database = process.env.CLOUDFLARE_DATABASE_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !database || !token) throw new Error('D1 configuration missing');
  const response = await fetch(
    'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(account) + '/d1/database/' + encodeURIComponent(database) + '/query',
    { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ sql, params }), cache: 'no-store', signal: AbortSignal.timeout(10000) }
  );
  if (!response.ok) throw new Error('D1 request failed');
  const data = await response.json() as D1Response<T>;
  if (!data.success || !data.result?.[0]?.success) throw new Error('D1 query failed');
  return data.result[0].results;
}
