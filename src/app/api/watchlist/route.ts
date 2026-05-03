import { db } from "@/db";
import { watchlist } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest } from "next/server";

const USER_ID = "demo-user";

export async function GET() {
  try {
    const items = await db
      .select()
      .from(watchlist)
      .where(eq(watchlist.userId, USER_ID))
      .orderBy(watchlist.addedAt);
    
    return Response.json({ success: true, data: items });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to fetch watchlist" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { coinId, coinName, coinSymbol, imageUrl, notes, targetPrice } = body;

    if (!coinId || !coinName || !coinSymbol) {
      return Response.json({ success: false, error: "Missing required fields" }, { status: 400 });
    }

    // Check if already exists
    const existing = await db
      .select()
      .from(watchlist)
      .where(and(eq(watchlist.userId, USER_ID), eq(watchlist.coinId, coinId)));

    if (existing.length > 0) {
      return Response.json({ success: false, error: "Coin already in watchlist" }, { status: 409 });
    }

    const [newItem] = await db
      .insert(watchlist)
      .values({
        userId: USER_ID,
        coinId,
        coinName,
        coinSymbol: coinSymbol.toUpperCase(),
        imageUrl,
        notes: notes || "Monitoring for entry point",
        targetPrice: targetPrice || null,
      })
      .returning();

    return Response.json({ success: true, data: newItem });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to add to watchlist" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return Response.json({ success: false, error: "Missing id" }, { status: 400 });
    }

    await db
      .delete(watchlist)
      .where(and(eq(watchlist.userId, USER_ID), eq(watchlist.id, parseInt(id))));

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to remove from watchlist" }, { status: 500 });
  }
}