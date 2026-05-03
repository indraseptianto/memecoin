import { db } from "@/db";
import { news } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    let items = await db.select().from(news).orderBy(desc(news.publishedAt)).limit(12);
    
    // Seed initial news if empty
    if (items.length === 0) {
      const seedNews = [
        {
          title: "PEPE Tests Key Resistance, Potential 20% Rally Ahead",
          summary: "On-chain data shows PEPE's unique holder addresses jumped by 37,000 since mid-April 2026. Canary Capital filed an S-1 with the SEC for a spot PEPE ETF.",
          source: "CoinMarketCap",
          url: "https://coinmarketcap.com",
          publishedAt: new Date("2026-05-01"),
          relatedCoins: "PEPE",
          sentiment: "positive",
        },
        {
          title: "Pudgy Penguins (PENGU) Confirms Breakout, Eyes $0.013 Target",
          summary: "PENGU printed a clean breakout on daily chart. Volume spiked sharply during breakout. Strong community and NFT ecosystem momentum continue in May 2026.",
          source: "BeInCrypto",
          url: "https://beincrypto.com",
          publishedAt: new Date("2026-04-29"),
          relatedCoins: "PENGU",
          sentiment: "positive",
        },
        {
          title: "7 Meme Coins Set to Explode with Major Exchange Listings in May 2026",
          summary: "MEME, MACMINI on KuCoin Alpha, Kuvi on MEXC Innovation Zone. Pepeto, APEMARS, Little Pepe, PENGU also in focus. Strong early metrics including presale funding and DEX volumes.",
          source: "HOKA News",
          url: "https://www.hokanews.com",
          publishedAt: new Date("2026-05-02"),
          relatedCoins: "MEME,PENGU",
          sentiment: "positive",
        },
        {
          title: "Dogecoin Whales Accumulate $330M as Bulls Position for Breakout",
          summary: "Large investors acquired approximately $330 million in DOGE. Price testing $0.10 barrier. Transaction volume climbing toward $800M.",
          source: "Crypto Economy",
          url: "https://crypto-economy.com",
          publishedAt: new Date("2026-05-01"),
          relatedCoins: "DOGE",
          sentiment: "positive",
        },
        {
          title: "SkyAI Surges 1600% as AI Meme Narrative Heats Up",
          summary: "SkyAI leads aggressive facet of market with parabolic rise. AI agents integrated into blockchain narrative driving high-velocity gains.",
          source: "BeInCrypto",
          url: "https://beincrypto.com",
          publishedAt: new Date("2026-04-30"),
          relatedCoins: "SKYAI",
          sentiment: "positive",
        },
        {
          title: "Solana and Base Ecosystems Dominate New Meme Coin Launches",
          summary: "Lower transaction costs and scalability make Solana and Base the go-to chains for new meme tokens. Tight-knit communities and viral marketing strategies driving traction.",
          source: "Bitrue",
          url: "https://www.bitrue.com",
          publishedAt: new Date("2026-04-28"),
          relatedCoins: "BONK,WIF",
          sentiment: "neutral",
        },
        {
          title: "Meme Coins Continue Momentum into May 2026 Despite Volatility",
          summary: "DOGE, SHIB, PEPE, FLOKI, BONK remain top by market cap. New AI-themed meme coins and crossovers with established IP like Pudgy Penguins gaining traction.",
          source: "CryptoNews",
          url: "https://cryptonews.com",
          publishedAt: new Date("2026-05-02"),
          relatedCoins: "DOGE,SHIB,PEPE",
          sentiment: "positive",
        },
      ];

      await db.insert(news).values(seedNews);
      items = await db.select().from(news).orderBy(desc(news.publishedAt)).limit(12);
    }
    
    return Response.json({ success: true, data: items });
  } catch (error) {
    return Response.json({ success: false, error: "Failed to fetch news" }, { status: 500 });
  }
}