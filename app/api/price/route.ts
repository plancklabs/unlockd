import { NextRequest, NextResponse } from "next/server";

const CACHE_TTL = 60 * 1000;
let cached: { data: Record<string, { usd: number }>; timestamp: number } | null = null;

export async function GET(request: NextRequest) {
  const ids = request.nextUrl.searchParams.get("ids");
  if (!ids) {
    return NextResponse.json({ error: "Missing ids parameter" }, { status: 400 });
  }

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return NextResponse.json(cached.data);
  }

  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;

    const headers: Record<string, string> = {};
    const apiKey = process.env.COINGECKO_API_KEY;
    if (apiKey) {
      headers["x-cg-demo-api-key"] = apiKey;
    }

    const res = await fetch(url, { headers });
    const data = await res.json();

    cached = { data, timestamp: Date.now() };

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch price data" },
      { status: 502 }
    );
  }
}
