import { db } from "@/db";
import { trackedCoins } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface CoinMarketData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h: number;
  market_cap_rank: number;
}

export interface CoinDetail {
  id: string;
  name: string;
  symbol: string;
  image: { large: string };
  description: { en: string };
  market_data: {
    current_price: { usd: number };
    market_cap: { usd: number };
    total_volume: { usd: number };
    price_change_percentage_24h: number;
    price_change_percentage_7d: number;
    ath: { usd: number };
    atl: { usd: number };
  };
  links: {
    homepage: string[];
    twitter_screen_name: string;
    telegram_channel_identifier: string;
  };
}

export async function fetchTrendingMemeCoins(limit: number = 30): Promise<CoinMarketData[]> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=meme-token&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false&price_change_percentage=24h`,
      { next: { revalidate: 60 } } // Cache 1 min
    );
    
    if (!res.ok) throw new Error("Failed to fetch from CoinGecko");
    
    const data: CoinMarketData[] = await res.json();
    
    // Cache top coins to DB for faster access
    await Promise.all(
      data.slice(0, 15).map(async (coin) => {
        try {
          await db
            .insert(trackedCoins)
            .values({
              coinId: coin.id,
              name: coin.name,
              symbol: coin.symbol.toUpperCase(),
              image: coin.image,
              lastPrice: coin.current_price.toString(),
              lastMarketCap: coin.market_cap?.toString() || "0",
              lastVolume: coin.total_volume?.toString() || "0",
              priceChange24h: coin.price_change_percentage_24h?.toString() || "0",
            })
            .onConflictDoUpdate({
              target: trackedCoins.coinId,
              set: {
                lastPrice: coin.current_price.toString(),
                lastMarketCap: coin.market_cap?.toString() || "0",
                lastVolume: coin.total_volume?.toString() || "0",
                priceChange24h: coin.price_change_percentage_24h?.toString() || "0",
                updatedAt: new Date(),
              },
            });
        } catch (e) {
          // Ignore cache errors
        }
      })
    );
    
    return data;
  } catch (error) {
    console.error("CoinGecko fetch error:", error);
    // Fallback to DB cached data
    const cached = await db.select().from(trackedCoins).limit(limit);
    return cached.map((c) => ({
      id: c.coinId,
      symbol: c.symbol.toLowerCase(),
      name: c.name,
      image: c.image || "",
      current_price: Number(c.lastPrice),
      market_cap: Number(c.lastMarketCap),
      total_volume: Number(c.lastVolume),
      price_change_percentage_24h: Number(c.priceChange24h),
      market_cap_rank: 0,
    }));
  }
}

export async function fetchCoinDetail(coinId: string): Promise<CoinDetail | null> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`,
      { next: { revalidate: 120 } }
    );
    
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error("Coin detail fetch error:", error);
    return null;
  }
}

export async function fetchCoinChart(coinId: string, days: number = 7) {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`,
      { next: { revalidate: 300 } }
    );
    
    if (!res.ok) return null;
    const data = await res.json();
    return data.prices.map(([timestamp, price]: [number, number]) => ({
      time: new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      price: price,
      timestamp,
    }));
  } catch (error) {
    console.error("Chart fetch error:", error);
    return null;
  }
}

export async function searchCoins(query: string) {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.coins.filter((c: any) => c.market_cap_rank).slice(0, 10);
  } catch {
    return [];
  }
}