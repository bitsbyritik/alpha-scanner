import type { NextRequest } from 'next/server';

const BASE = 'https://public-api.birdeye.so';

function log(endpoint: string, start: number, ok: boolean) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Birdeye] ${endpoint} — ${Date.now() - start}ms — ${ok ? '✓ OK' : '✗ ERROR'}`);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params;
  const apiKey = process.env.BIRDEYE_API_KEY;

  if (!apiKey) {
    return Response.json({ data: null, isMock: true }, { status: 200 });
  }

  const start = Date.now();
  try {
    const res = await fetch(`${BASE}/defi/token_security?address=${address}`, {
      headers: {
        'x-api-key': apiKey,
        'x-chain': 'solana',
        'Content-Type': 'application/json',
      },
      next: { revalidate: 60 },
    });
    log(`/defi/token_security?address=${address}`, start, res.ok);

    if (!res.ok) throw new Error(`${res.status}`);
    const json = await res.json();
    return Response.json({ data: json?.data ?? null, isMock: false });
  } catch (err) {
    console.error(`[token-security/${address}] API error:`, err);
    return Response.json({ data: null, isMock: true });
  }
}
