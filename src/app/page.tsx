"use client";

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, Target, Bell, Star, Search, 
  ArrowRight, RefreshCw, Plus, X, ExternalLink, AlertTriangle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { toast } from 'sonner';
import { format } from 'date-fns';

// Types
interface Coin {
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

interface Signal {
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

interface WatchlistItem {
  id: number;
  coinId: string;
  coinName: string;
  coinSymbol: string;
  imageUrl: string | null;
  notes: string | null;
  targetPrice: string | null;
  addedAt: string;
}

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  source: string;
  url: string | null;
  publishedAt: string;
  relatedCoins: string | null;
  sentiment: string;
}

interface CoinDetail {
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

interface ChartData {
  time: string;
  price: number;
  timestamp: number;
}

const TABS = ['Overview', 'Trending', 'Signals', 'Watchlist', 'News', 'Insights'] as const;
type Tab = typeof TABS[number];

export default function MemeRadar() {
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [coins, setCoins] = useState<Coin[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Modal states
  const [selectedCoin, setSelectedCoin] = useState<Coin | Signal | null>(null);
  const [coinDetail, setCoinDetail] = useState<CoinDetail | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  
  // Watchlist form
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  
  // Filters
  const [sortBy, setSortBy] = useState<'rank' | 'change' | 'volume'>('change');
  const [filterSignal, setFilterSignal] = useState<string>('all');

  // Fetch all data
  const fetchAllData = async (showToast = false) => {
    setRefreshing(true);
    try {
      // Fetch trending coins
      const coinsRes = await fetch('/api/coins');
      const coinsData = await coinsRes.json();
      if (coinsData.success) setCoins(coinsData.data);

      // Fetch signals
      const signalsRes = await fetch('/api/signals');
      const signalsData = await signalsRes.json();
      if (signalsData.success) setSignals(signalsData.data);

      // Fetch watchlist
      const wlRes = await fetch('/api/watchlist');
      const wlData = await wlRes.json();
      if (wlData.success) setWatchlist(wlData.data);

      // Fetch news
      const newsRes = await fetch('/api/news');
      const newsData = await newsRes.json();
      if (newsData.success) setNews(newsData.data);

      if (showToast) toast.success('Data refreshed successfully');
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to refresh data. Using cached values.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchAllData();
  }, []);

  // Auto refresh every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading && !refreshing) {
        fetchAllData(false);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [loading, refreshing]);

  // Search coins
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/coins?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    }
  };

  // Add to watchlist
  const addToWatchlist = async (coin: Coin | Signal, customNotes?: string) => {
    const notes = customNotes || `Monitoring for entry • ${new Date().toLocaleDateString()}`;
    const coinIdValue = 'id' in coin ? coin.id : (coin as Signal).coinId;
    
    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coinId: coinIdValue,
          coinName: coin.name,
          coinSymbol: coin.symbol,
          imageUrl: coin.image,
          notes,
        }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        toast.success(`${coin.name} added to watchlist`, {
          description: "You'll be notified of significant movements",
        });
        setWatchlist(prev => [data.data, ...prev]);
        setShowAddModal(false);
        setSearchQuery('');
        setSearchResults([]);
        
        // Switch to watchlist tab
        setTimeout(() => setActiveTab('Watchlist'), 300);
      } else {
        toast.error(data.error || 'Failed to add to watchlist');
      }
    } catch (error) {
      toast.error('Network error while adding to watchlist');
    }
  };

  // Remove from watchlist
  const removeFromWatchlist = async (id: number, name: string) => {
    try {
      const res = await fetch(`/api/watchlist?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      
      if (data.success) {
        setWatchlist(prev => prev.filter(item => item.id !== id));
        toast.success(`Removed ${name} from watchlist`);
      }
    } catch {
      toast.error('Failed to remove from watchlist');
    }
  };

  // Open coin detail modal
  const openCoinDetail = async (coin: Coin | Signal) => {
    const coinId = (coin as any).id || (coin as Signal).coinId;
    setSelectedCoin(coin);
    setModalLoading(true);
    setCoinDetail(null);
    setChartData([]);

    try {
      // Fetch detail
      const detailRes = await fetch(`/api/coin/${coinId}`);
      const detailData = await detailRes.json();
      
      if (detailData.success && detailData.data) {
        setCoinDetail(detailData.data);
      }

      // Fetch chart
      const chartRes = await fetch(`/api/coin/${coinId}/chart`);
      const chartDataRes = await chartRes.json();
      if (chartDataRes.success && chartDataRes.data) {
        setChartData(chartDataRes.data);
      }
    } catch (error) {
      // Fallback basic info
      console.error(error);
    } finally {
      setModalLoading(false);
    }
  };

  // Quick enter from signal
  const quickEnter = (signal: Signal) => {
    const coin = {
      id: signal.coinId,
      name: signal.name,
      symbol: signal.symbol,
      image: signal.image,
    } as Coin;
    
    addToWatchlist(coin, `ENTERING POSITION • Score: ${signal.score} • ${signal.reason}`);
  };

  // Filtered & sorted coins
  const sortedCoins = React.useMemo(() => {
    let result = [...coins];
    
    if (sortBy === 'change') {
      result.sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0));
    } else if (sortBy === 'volume') {
      result.sort((a, b) => (b.total_volume || 0) - (a.total_volume || 0));
    } else {
      result.sort((a, b) => (a.market_cap_rank || 999) - (b.market_cap_rank || 999));
    }
    
    return result;
  }, [coins, sortBy]);

  // Filtered signals
  const filteredSignals = React.useMemo(() => {
    if (filterSignal === 'all') return signals;
    return signals.filter(s => s.signalType === filterSignal);
  }, [signals, filterSignal]);

  // Format helpers
  const formatPrice = (price: number) => {
    if (price < 0.00001) return price.toExponential(2);
    if (price < 0.01) return price.toFixed(6);
    if (price < 1) return price.toFixed(4);
    return price.toFixed(2);
  };

  const formatMarketCap = (mc: number) => {
    if (mc >= 1e9) return `$${(mc / 1e9).toFixed(2)}B`;
    if (mc >= 1e6) return `$${(mc / 1e6).toFixed(2)}M`;
    return `$${(mc / 1e3).toFixed(1)}K`;
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1e9) return `$${(vol / 1e9).toFixed(1)}B`;
    if (vol >= 1e6) return `$${(vol / 1e6).toFixed(1)}M`;
    return `$${(vol / 1e3).toFixed(0)}K`;
  };

  const getChangeColor = (change: number) => {
    return change >= 0 ? 'text-emerald-400' : 'text-red-400';
  };

  const getSignalColor = (type: string) => {
    if (type === 'strong-buy') return 'signal-positive';
    if (type === 'momentum') return 'signal-positive';
    if (type === 'accumulation') return 'signal-warning';
    if (type === 'hot') return 'signal-positive';
    return 'signal-warning';
  };

  const getSignalIcon = (type: string) => {
    if (type.includes('buy') || type === 'momentum') return <TrendingUp className="w-4 h-4" />;
    return <Target className="w-4 h-4" />;
  };

  // Render Overview Tab
  const renderOverview = () => {
    const topGainers = [...coins].sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0)).slice(0, 5);
    const topVolume = [...coins].sort((a, b) => (b.total_volume || 0) - (a.total_volume || 0)).slice(0, 4);
    const totalMemeCap = coins.reduce((sum, c) => sum + (c.market_cap || 0), 0);
    const avgChange = coins.length > 0 
      ? coins.reduce((sum, c) => sum + (c.price_change_percentage_24h || 0), 0) / coins.length 
      : 0;

    return (
      <div className="space-y-8">
        {/* Hero Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Total Meme Market Cap</p>
                <p className="text-3xl font-semibold mt-1">{formatMarketCap(totalMemeCap)}</p>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl">
                <TrendingUp className="w-8 h-8 text-emerald-400" />
              </div>
            </div>
            <p className="text-xs text-emerald-400 mt-2">+{avgChange.toFixed(1)}% avg 24h</p>
          </div>
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Active Signals</p>
                <p className="text-3xl font-semibold mt-1">{signals.length}</p>
              </div>
              <div className="p-3 bg-yellow-500/10 rounded-xl">
                <Bell className="w-8 h-8 text-yellow-400" />
              </div>
            </div>
            <p className="text-xs text-yellow-400 mt-2">High confidence entries detected</p>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">In Watchlist</p>
                <p className="text-3xl font-semibold mt-1">{watchlist.length}</p>
              </div>
              <div className="p-3 bg-purple-500/10 rounded-xl">
                <Star className="w-8 h-8 text-purple-400" />
              </div>
            </div>
            <p className="text-xs text-purple-400 mt-2">Coins you're monitoring</p>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-zinc-400 text-sm">Latest News</p>
                <p className="text-3xl font-semibold mt-1">{news.length}</p>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-xl">
                <AlertTriangle className="w-8 h-8 text-blue-400" />
              </div>
            </div>
            <p className="text-xs text-blue-400 mt-2">May 2026 updates</p>
          </div>
        </div>

        {/* Top Gainers & High Volume */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Top Gainers
              </h3>
              <button onClick={() => setActiveTab('Trending')} className="text-emerald-400 text-sm flex items-center gap-1 hover:underline">
                View all <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-3">
              {topGainers.map((coin, idx) => (
                <div key={idx} onClick={() => openCoinDetail(coin)} className="flex items-center justify-between p-3 bg-zinc-950 rounded-lg cursor-pointer hover:bg-zinc-900">
                  <div className="flex items-center gap-3">
                    <img src={coin.image} alt={coin.name} className="coin-logo" />
                    <div>
                      <div className="font-medium">{coin.name}</div>
                      <div className="text-xs text-zinc-500">{coin.symbol.toUpperCase()}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono">${formatPrice(coin.current_price)}</div>
                    <div className={`${getChangeColor(coin.price_change_percentage_24h)} text-sm font-medium`}>
                      +{coin.price_change_percentage_24h?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Target className="w-5 h-5 text-yellow-400" /> High Volume Plays
              </h3>
              <button onClick={() => setActiveTab('Signals')} className="text-yellow-400 text-sm flex items-center gap-1 hover:underline">
                View signals <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-3">
              {topVolume.map((coin, idx) => (
                <div key={idx} onClick={() => openCoinDetail(coin)} className="flex items-center justify-between p-3 bg-zinc-950 rounded-lg cursor-pointer hover:bg-zinc-900">
                  <div className="flex items-center gap-3">
                    <img src={coin.image} alt={coin.name} className="coin-logo" />
                    <div>
                      <div className="font-medium">{coin.name}</div>
                      <div className="text-xs text-zinc-500">{formatVolume(coin.total_volume)} vol</div>
                    </div>
                  </div>
                  <div className="text-right text-sm text-emerald-400 font-medium">
                    {coin.price_change_percentage_24h > 0 ? '▲' : '▼'} {Math.abs(coin.price_change_percentage_24h).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card bg-gradient-to-br from-zinc-900 to-zinc-950 border-emerald-900/50">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold">Ready to enter a position?</h3>
              <p className="text-zinc-400 mt-1">Check the Signals tab for high-confidence opportunities or browse Trending coins.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setActiveTab('Signals')} className="px-6 py-3 bg-emerald-500 text-black font-medium rounded-xl flex items-center gap-2 hover:bg-emerald-400 transition">
                View Live Signals <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => setActiveTab('Watchlist')} className="px-6 py-3 border border-zinc-700 hover:bg-zinc-900 rounded-xl flex items-center gap-2">
                My Watchlist
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render Trending Tab
  const renderTrending = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Trending Meme Coins</h2>
          <p className="text-zinc-400">Real-time market data from CoinGecko • Refreshes every minute</p>
        </div>
        <div className="flex items-center gap-3">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-sm"
          >
            <option value="change">Sort by 24h Change</option>
            <option value="volume">Sort by Volume</option>
            <option value="rank">Sort by Market Cap</option>
          </select>
          <button 
            onClick={() => fetchAllData(true)} 
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950">
              <th className="text-left p-4 text-xs font-medium text-zinc-400 w-12">#</th>
              <th className="text-left p-4 text-xs font-medium text-zinc-400">Coin</th>
              <th className="text-right p-4 text-xs font-medium text-zinc-400">Price</th>
              <th className="text-right p-4 text-xs font-medium text-zinc-400">24h Change</th>
              <th className="text-right p-4 text-xs font-medium text-zinc-400">Volume</th>
              <th className="text-right p-4 text-xs font-medium text-zinc-400">Market Cap</th>
              <th className="p-4 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {sortedCoins.map((coin, index) => (
              <tr key={coin.id} className="table-row cursor-pointer" onClick={() => openCoinDetail(coin)}>
                <td className="p-4 text-zinc-500 font-mono text-sm">{coin.market_cap_rank || index + 1}</td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img src={coin.image} alt={coin.name} className="coin-logo" />
                    <div>
                      <div className="font-medium">{coin.name}</div>
                      <div className="text-xs text-zinc-500">{coin.symbol.toUpperCase()}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-right font-mono text-sm">${formatPrice(coin.current_price)}</td>
                <td className="p-4 text-right">
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getChangeColor(coin.price_change_percentage_24h)}`}>
                    {coin.price_change_percentage_24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {coin.price_change_percentage_24h?.toFixed(1)}%
                  </span>
                </td>
                <td className="p-4 text-right text-sm text-zinc-400 font-mono">{formatVolume(coin.total_volume)}</td>
                <td className="p-4 text-right text-sm text-zinc-400 font-mono">{formatMarketCap(coin.market_cap)}</td>
                <td className="p-4">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); openCoinDetail(coin); }}
                      className="px-3 py-1.5 text-xs border border-zinc-700 hover:bg-zinc-800 rounded-lg"
                    >
                      Details
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); addToWatchlist(coin); }}
                      className="px-3 py-1.5 text-xs bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Enter
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Render Signals Tab
  const renderSignals = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Live Trading Signals</h2>
        <p className="text-zinc-400 mt-1">AI-detected opportunities based on volume surges, momentum, and market activity. Updated in real-time.</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all', 'strong-buy', 'momentum', 'accumulation', 'hot'].map(type => (
          <button 
            key={type}
            onClick={() => setFilterSignal(type)}
            className={`px-4 py-1.5 text-sm rounded-full border transition ${filterSignal === type ? 'bg-white text-black border-white' : 'border-zinc-700 text-zinc-400 hover:text-white'}`}
          >
            {type === 'all' ? 'All Signals' : type.replace('-', ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredSignals.map((signal, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card border-l-4 border-emerald-500/70 hover:border-emerald-500 cursor-pointer group"
              onClick={() => openCoinDetail(signal)}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <img src={signal.image} alt={signal.name} className="coin-logo" />
                  <div>
                    <div className="font-semibold text-lg">{signal.name}</div>
                    <div className="text-sm text-zinc-500">{signal.symbol}</div>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 ${getSignalColor(signal.signalType)}`}>
                  {getSignalIcon(signal.signalType)}
                  {signal.signalType.toUpperCase()}
                </div>
              </div>

              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-3xl font-semibold font-mono">${formatPrice(signal.price)}</span>
                <span className={`text-lg ${getChangeColor(signal.change24h)}`}>
                  {signal.change24h > 0 ? '+' : ''}{signal.change24h.toFixed(1)}%
                </span>
              </div>

              <div className="space-y-2 text-sm text-zinc-400 mb-4">
                <div className="flex justify-between"><span>Volume</span><span className="font-mono text-white">{formatVolume(signal.volume)}</span></div>
                <div className="flex justify-between"><span>Market Cap</span><span className="font-mono text-white">{formatMarketCap(signal.marketCap)}</span></div>
              </div>

              <div className="bg-zinc-950 p-3 rounded-lg mb-4">
                <div className="text-xs text-zinc-400 mb-1">SIGNAL REASON</div>
                <div className="text-sm">{signal.reason}</div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={(e) => { e.stopPropagation(); quickEnter(signal); }}
                  className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-xl flex items-center justify-center gap-2 text-sm transition"
                >
                  <Target className="w-4 h-4" /> ENTER POSITION
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); openCoinDetail(signal); }}
                  className="px-5 py-2.5 border border-zinc-700 hover:bg-zinc-800 rounded-xl text-sm"
                >
                  Analyze
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredSignals.length === 0 && (
        <div className="text-center py-12 text-zinc-500">No signals match current filter. Try "All Signals".</div>
      )}
    </div>
  );

  // Render Watchlist
  const renderWatchlist = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">My Watchlist</h2>
          <p className="text-zinc-400">Coins you're monitoring for entry. Add notes and target prices.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)} 
          className="flex items-center gap-2 px-5 py-2.5 bg-white text-black rounded-xl font-medium hover:bg-zinc-200 transition"
        >
          <Plus className="w-4 h-4" /> Add New Coin
        </button>
      </div>

      {watchlist.length === 0 ? (
        <div className="card text-center py-16">
          <Star className="w-12 h-12 mx-auto text-zinc-700 mb-4" />
          <h3 className="text-xl font-medium mb-2">Your watchlist is empty</h3>
          <p className="text-zinc-400 max-w-sm mx-auto">Start monitoring by adding coins from Trending or Signals tab. You'll receive updates on volume and price movements.</p>
          <button onClick={() => setActiveTab('Trending')} className="mt-6 px-6 py-2.5 bg-emerald-500 text-black rounded-xl font-medium">Browse Trending Coins</button>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950 text-xs text-zinc-400">
                <th className="text-left p-5">Coin</th>
                <th className="text-left p-5">Notes / Target</th>
                <th className="text-right p-5">Added</th>
                <th className="w-28 p-5"></th>
              </tr>
            </thead>
            <tbody>
              {watchlist.map((item) => (
                <tr key={item.id} className="table-row">
                  <td className="p-5">
                    <div className="flex items-center gap-3">
                      {item.imageUrl && <img src={item.imageUrl} alt="" className="coin-logo" />}
                      <div>
                        <div className="font-medium">{item.coinName}</div>
                        <div className="font-mono text-xs text-zinc-500">{item.coinSymbol}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-5">
                    <div className="text-sm text-zinc-300 max-w-md">{item.notes}</div>
                    {item.targetPrice && <div className="text-xs text-emerald-400 mt-1">Target: ${item.targetPrice}</div>}
                  </td>
                  <td className="p-5 text-right text-xs text-zinc-500 font-mono">
                    {format(new Date(item.addedAt), 'MMM dd, HH:mm')}
                  </td>
                  <td className="p-5 text-right">
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => openCoinDetail({ id: item.coinId, name: item.coinName, symbol: item.coinSymbol, image: item.imageUrl || '' } as any)} className="text-xs px-3 py-1 border border-zinc-700 hover:bg-zinc-800 rounded">Analyze</button>
                      <button onClick={() => removeFromWatchlist(item.id, item.coinName)} className="text-xs px-3 py-1 text-red-400 hover:bg-red-950 border border-red-900/40 rounded">Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // Render News
  const renderNews = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Meme Coin News &amp; Insights</h2>
        <p className="text-zinc-400">Latest developments from May 2026 • Real-time sentiment analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {news.map((item, idx) => (
          <div key={idx} className="card group">
            <div className="flex items-center gap-2 mb-3">
              <div className={`px-2.5 py-0.5 text-[10px] uppercase tracking-widest rounded-full ${item.sentiment === 'positive' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                {item.sentiment}
              </div>
              <div className="text-xs text-zinc-500">{item.source}</div>
              <div className="text-xs text-zinc-500 ml-auto">{format(new Date(item.publishedAt), 'MMM dd')}</div>
            </div>
            <h3 className="font-semibold text-lg leading-tight mb-3 group-hover:text-emerald-400 transition">{item.title}</h3>
            <p className="text-sm text-zinc-400 line-clamp-3 mb-4">{item.summary}</p>
            
            <div className="flex items-center justify-between text-xs">
              <div className="text-emerald-400 font-mono">{item.relatedCoins}</div>
              {item.url && (
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-zinc-400 hover:text-white">
                  Read full <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Render Insights (based on research)
  const renderInsights = () => (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-3xl font-semibold">Market Insights: May 2026</h2>
        <p className="mt-2 text-lg text-zinc-400">Research-backed analysis on the current state of meme coin trends</p>
      </div>

      <div className="card">
        <div className="prose prose-invert max-w-none">
          <h3 className="text-emerald-400">✅ Meme Coin Trends Are Still Strong in May 2026</h3>
          <p>According to multiple market reports from late April to early May 2026, the meme coin sector continues to show significant momentum and is actively trading with new catalysts emerging.</p>
          
          <div className="my-6 p-4 bg-zinc-950 rounded-xl border border-zinc-800">
            <div className="text-sm font-medium mb-2 text-yellow-400">KEY FINDINGS FROM MAY 2026</div>
            <ul className="text-sm space-y-2 text-zinc-300">
              <li>• <strong>PEPE</strong> seeing massive holder growth (+37k addresses) and SEC ETF filing by Canary Capital</li>
              <li>• <strong>Pudgy Penguins (PENGU)</strong> confirmed breakout with strong volume and $0.013 target</li>
              <li>• <strong>7 new meme coins</strong> preparing for major CEX listings on KuCoin Alpha &amp; MEXC Innovation Zone</li>
              <li>• <strong>DOGE</strong> whales accumulating $330M — price testing critical $0.10 resistance</li>
              <li>• <strong>SkyAI</strong> exploded +1600% on AI narrative, leading aggressive meme plays</li>
              <li>• <strong>Solana &amp; Base</strong> remain dominant launchpads for new memes due to speed and low fees</li>
            </ul>
          </div>

          <h4 className="font-medium mt-8 mb-3">Top Coins to Watch Right Now</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            {['DOGE', 'PEPE', 'PENGU', 'BONK', 'WIF', 'SPX6900', 'BRETT', 'FARTCOIN'].map((c, i) => (
              <div key={i} className="px-4 py-2 bg-zinc-950 rounded-lg border border-zinc-800">{c}</div>
            ))}
          </div>

          <div className="mt-8 p-5 bg-emerald-950/40 border border-emerald-900 rounded-xl">
            <div className="flex gap-3 items-start">
              <AlertTriangle className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-emerald-400">Recommendation from MemeRadar</div>
                <p className="text-sm mt-1">Trends remain positive with multiple catalysts. Focus on coins with strong community metrics, volume surges, and upcoming listings. Use the Signals tab to find high-conviction entries. Always manage risk — meme coins are highly volatile.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Coin Detail Modal
  const renderCoinModal = () => {
    if (!selectedCoin) return null;

    const coinId = (selectedCoin as any).id || (selectedCoin as Signal).coinId;
    const name = selectedCoin.name;
    const symbol = selectedCoin.symbol;
    const price = (selectedCoin as any).current_price || (selectedCoin as Signal).price;

    return (
      <AnimatePresence>
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setSelectedCoin(null)}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            onClick={e => e.stopPropagation()}
            className="bg-zinc-900 border border-zinc-800 w-full max-w-3xl rounded-3xl overflow-hidden"
          >
            <div className="p-8">
              {/* Header */}
              <div className="flex justify-between items-start mb-8">
                <div className="flex items-center gap-4">
                  <img src={selectedCoin.image} alt={name} className="w-16 h-16 rounded-2xl border border-zinc-700" />
                  <div>
                    <div className="text-3xl font-semibold">{name}</div>
                    <div className="text-xl text-zinc-400 font-mono mt-0.5">{symbol}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-semibold font-mono tracking-tighter">${formatPrice(price)}</div>
                  <div className={`text-xl mt-1 font-medium ${getChangeColor((selectedCoin as any).price_change_percentage_24h || (selectedCoin as Signal).change24h)}`}>
                    {((selectedCoin as any).price_change_percentage_24h || (selectedCoin as Signal).change24h) > 0 ? '+' : ''}
                    {((selectedCoin as any).price_change_percentage_24h || (selectedCoin as Signal).change24h)?.toFixed(2)}%
                  </div>
                </div>
              </div>

              {/* Chart */}
              {chartData.length > 0 && (
                <div className="mb-8 bg-zinc-950 rounded-2xl p-6">
                  <div className="flex justify-between mb-4">
                    <div className="font-medium">7-Day Price History</div>
                    <div className="text-xs text-zinc-500">Powered by CoinGecko</div>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis dataKey="time" stroke="#52525b" />
                        <YAxis stroke="#52525b" domain={['auto', 'auto']} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }} 
                        />
                        <Line type="natural" dataKey="price" stroke="#22c55e" strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Project Info */}
              {coinDetail && coinDetail.description?.en && (
                <div className="mb-8">
                  <h4 className="font-semibold mb-3 text-lg">Project Overview</h4>
                  <p className="text-zinc-300 text-sm leading-relaxed line-clamp-4">{coinDetail.description.en}</p>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {coinDetail?.market_data && (
                  <>
                    <div className="bg-zinc-950 p-4 rounded-xl">
                      <div className="text-xs text-zinc-500">Market Cap</div>
                      <div className="font-mono text-xl mt-1">{formatMarketCap(coinDetail.market_data.market_cap.usd)}</div>
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-xl">
                      <div className="text-xs text-zinc-500">24h Volume</div>
                      <div className="font-mono text-xl mt-1">{formatVolume(coinDetail.market_data.total_volume.usd)}</div>
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-xl">
                      <div className="text-xs text-zinc-500">7d Change</div>
                      <div className={`font-mono text-xl mt-1 ${getChangeColor(coinDetail.market_data.price_change_percentage_7d)}`}>
                        {coinDetail.market_data.price_change_percentage_7d?.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-xl">
                      <div className="text-xs text-zinc-500">ATH / ATL</div>
                      <div className="font-mono text-xs mt-1 text-emerald-400">${formatPrice(coinDetail.market_data.ath.usd)}</div>
                      <div className="font-mono text-xs text-red-400">${formatPrice(coinDetail.market_data.atl.usd)}</div>
                    </div>
                  </>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => {
                    const coinForWatch = { 
                      id: coinId, name, symbol, 
                      image: selectedCoin.image,
                      current_price: price,
                      price_change_percentage_24h: (selectedCoin as any).price_change_percentage_24h || (selectedCoin as Signal).change24h
                    } as Coin;
                    addToWatchlist(coinForWatch);
                    setSelectedCoin(null);
                  }}
                  className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-2xl flex items-center justify-center gap-2 text-lg transition"
                >
                  <Target className="w-5 h-5" /> ADD TO WATCHLIST &amp; ENTER
                </button>
                <button onClick={() => setSelectedCoin(null)} className="px-8 py-4 border border-zinc-700 hover:bg-zinc-950 rounded-2xl text-lg">Close</button>
              </div>

              {coinDetail && (coinDetail.links.homepage[0] || coinDetail.links.twitter_screen_name) && (
                <div className="flex gap-4 justify-center mt-6 text-sm text-zinc-500">
                  {coinDetail.links.homepage[0] && <a href={coinDetail.links.homepage[0]} target="_blank" className="hover:text-white flex items-center gap-1">Website <ExternalLink className="w-3 h-3" /></a>}
                  {coinDetail.links.twitter_screen_name && <a href={`https://x.com/${coinDetail.links.twitter_screen_name}`} target="_blank" className="hover:text-white flex items-center gap-1">Twitter <ExternalLink className="w-3 h-3" /></a>}
                  {coinDetail.links.telegram_channel_identifier && <a href={`https://t.me/${coinDetail.links.telegram_channel_identifier}`} target="_blank" className="hover:text-white flex items-center gap-1">Telegram <ExternalLink className="w-3 h-3" /></a>}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  };

  // Add Coin Modal
  const renderAddModal = () => (
    <AnimatePresence>
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
            className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-8" onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between mb-6">
              <div>
                <h3 className="text-xl font-semibold">Add Coin to Watchlist</h3>
                <p className="text-sm text-zinc-400">Search and add any meme coin</p>
              </div>
              <button onClick={() => { setShowAddModal(false); setSearchQuery(''); setSearchResults([]); }}><X /></button>
            </div>

            <div className="relative">
              <input 
                type="text" 
                placeholder="Search coins (e.g. PEPE, BONK, PENGU...)" 
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-4 py-3 pl-11"
              />
              <Search className="w-4 h-4 absolute left-4 top-4 text-zinc-500" />
            </div>

            {searchResults.length > 0 && (
              <div className="mt-4 max-h-72 overflow-auto border border-zinc-800 rounded-xl bg-zinc-950">
                {searchResults.map((result, idx) => (
                  <div key={idx} onClick={() => addToWatchlist({ id: result.id, name: result.name, symbol: result.symbol, image: result.thumb } as any)} className="flex items-center gap-3 p-4 hover:bg-zinc-900 cursor-pointer border-b border-zinc-800 last:border-0">
                    <img src={result.thumb} alt="" className="w-8 h-8 rounded-full" />
                    <div className="flex-1">
                      <div>{result.name}</div>
                      <div className="text-xs text-zinc-500">{result.symbol}</div>
                    </div>
                    <button className="text-xs px-4 py-1 bg-emerald-500 text-black rounded">Add</button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 text-xs text-center text-zinc-500">Or quickly add popular ones from the Trending tab</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Navbar */}
      <nav className="border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-20">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center">
                <Target className="w-5 h-5 text-black" />
              </div>
              <div>
                <div className="font-semibold text-2xl tracking-tighter">MemeRadar</div>
                <div className="text-[9px] text-emerald-400 -mt-1">MAY 2026 EDITION</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            {TABS.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`tab ${activeTab === tab ? 'tab-active' : 'tab-inactive'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="hidden md:flex items-center gap-2 text-emerald-400 bg-emerald-950 px-3 py-1 rounded-full text-xs font-medium">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /> LIVE
            </div>
            <button 
              onClick={() => fetchAllData(true)} 
              className="flex items-center gap-2 px-4 py-2 border border-zinc-700 hover:bg-zinc-900 rounded-full text-xs"
              disabled={refreshing}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> SYNC
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 pt-10 pb-20">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="px-4 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-900/60 rounded-full">MAY 2026</div>
            <div className="text-xs text-zinc-500">Meme coin trends remain bullish • New listings incoming</div>
          </div>
          <h1 className="text-6xl font-semibold tracking-tighter">Monitor. Analyze. Enter.</h1>
          <p className="text-2xl text-zinc-400 mt-2 max-w-2xl">Real-time signals for meme coins with the best volume, news &amp; momentum momentum.</p>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-4" />
            <div className="text-lg text-zinc-400">Loading live market data...</div>
          </div>
        ) : (
          <>
            {activeTab === 'Overview' && renderOverview()}
            {activeTab === 'Trending' && renderTrending()}
            {activeTab === 'Signals' && renderSignals()}
            {activeTab === 'Watchlist' && renderWatchlist()}
            {activeTab === 'News' && renderNews()}
            {activeTab === 'Insights' && renderInsights()}
          </>
        )}
      </div>

      {/* Modals */}
      {renderCoinModal()}
      {renderAddModal()}

      {/* Footer */}
      <footer className="border-t border-zinc-800 py-8 text-center text-xs text-zinc-500">
        MemeRadar • Built for serious meme traders • Data via CoinGecko • Research shows strong momentum in May 2026
      </footer>
    </div>
  );
}
