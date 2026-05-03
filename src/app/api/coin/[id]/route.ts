import { NextRequest } from "next/server";
import { fetchCoinDetail } from "@/lib/coingecko";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const detail = await fetchCoinDetail(id);
    return Response.json({ success: true, data: detail });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to fetch coin details" }, { status: 500 });
  }
}