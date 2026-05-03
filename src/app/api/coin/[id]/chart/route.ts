import { NextRequest } from "next/server";
import { fetchCoinChart } from "@/lib/coingecko";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const days = searchParams.get("days") || "7";

  try {
    const chart = await fetchCoinChart(id, parseInt(days));
    return Response.json({ success: true, data: chart });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to fetch chart data" }, { status: 500 });
  }
}