import { db } from "@/db";
import { trackedCoins } from "@/db/schema";
import { fetchTrendingMemeCoins } from "@/lib/coingecko";

export interface Signal {
  coinId: string;
  name: string;
  symbol: string;
  image: string;
  price: number;
  change24h: number;
  volume: number;
  marketCap: number;
  signalType: string;
  reason: string;
  score: number;
}

export async function GET() {
  try {
    const coins = await fetchTrendingMemeCoins(25);
    
    const signals: Signal[] = coins
      .map((coin) => {
        const change = coin.price_change_percentage_24h || 0;
        const volume = coin.total_volume || 0;
        const mc = coin.market_cap || 0;
        
        let signalType = "neutral";
        let reason = "";
        let score = 0;
        
        // Volume surge detection
        if (volume > 50000000 && change > 5) {
          signalType = "strong-buy";
          reason = "High volume surge + positive price action";
          score = 85 + Math.min(15, Math.floor(change));
        } 
        // Strong momentum
        else if (change > 15) {
          signalType = "momentum";
          reason = "Explosive 24h price momentum";
          score = 75 + Math.min(20, Math.floor(change / 2));
        } 
        // Volume building
        else if (volume > 20000000 && change > 0) {
          signalType = "accumulation";
          reason = "Strong volume with price holding gains";
          score = 65;
        }
        // Hot community play
        else if (change > 8 && mc < 500000000) {
          signalType = "hot";
          reason = "Mid-cap with strong community momentum";
          score = 60;
        }
        
        if (signalType === "neutral" && change > 3) {
          signalType = "watch";
          reason = "Moderate upward movement";
          score = 45;
        }
        
        return {
          coinId: coin.id,
          name: coin.name,
          symbol: coin.symbol.toUpperCase(),
          image: coin.image,
          price: coin.current_price,
          change24h: change,
          volume,
          marketCap: mc,
          signalType,
          reason,
          score: Math.min(99, Math.max(30, score)),
        };
      })
      .filter((s) => s.signalType !== "neutral" || s.change24h > 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    return Response.json({ success: true, data: signals });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to generate signals" }, { status: 500 });
  }
}