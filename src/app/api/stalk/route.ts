import { NextResponse, type NextRequest } from 'next/server';
import { PLATFORMS } from '../../../config/platforms';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const UPSTREAM = 'https://api.nexray.loc.cc';
const UPSTREAM_TIMEOUT_MS = 12_000;

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'cache-control': 'no-store' } });
}

/**
 * Thin proxy: GET /api/stalk?platform={id}&username={name}
 * Forwards to the exact Nexray endpoint: {UPSTREAM}/detail/stalker/{platform}?username={name}
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const platformId = searchParams.get('platform') ?? '';
  const username = (searchParams.get('username') ?? '').trim();

  const platform = PLATFORMS.find((p) => p.id === platformId);
  if (!platform) return fail('Unsupported platform.', 400);
  if (!username || username.length > 100) return fail('Invalid username.', 400);

  const url = `${UPSTREAM}${platform.endpoint}?username=${encodeURIComponent(username)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal, cache: 'no-store', headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36', accept: 'application/json' } });
    const body = await res.text();
    const isJson = (res.headers.get('content-type') ?? '').includes('json');
    return new NextResponse(body, {
      status: res.status,
      headers: {
        'content-type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (err) {
    if (controller.signal.aborted) return fail('The upstream API timed out.', 504);
    return fail(err instanceof Error ? 'Could not reach the upstream API.' : 'Upstream error.', 502);
  } finally {
    clearTimeout(timer);
  }
}
