import { NextRequest } from "next/server";
import { fetchTrendingMemeCoins, searchCoins } from "@/lib/coingecko";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");

  try {
    if (search) {
      const results = await searchCoins(search);
      return Response.json({ success: true, results });
    }

    const coins = await fetchTrendingMemeCoins(35);
    return Response.json({ success: true, data: coins });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to fetch coins" }, { status: 500 });
  }
}