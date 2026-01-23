import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { fetchStocks } from '../api/assetApi';
import type { Stock } from '../api/assetApi';

// Extended Stock type to track trend for animation
export interface LiveStock extends Stock {
  trend?: 'up' | 'down' | 'neutral';
}

interface MarketContextType {
  stocks: LiveStock[];
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
  // Initialize with empty array
  const [liveStocks, setLiveStocks] = useState<LiveStock[]>([]);

  // Store base prices for reliable Change % calculation (Day Start Price)
  const basePrices = useRef<Record<string, number>>({});

  // Fetch initial stocks
  useEffect(() => {
    const initStocks = async () => {
      const stocks = await fetchStocks();
      const initialLiveStocks = stocks.map(s => ({ ...s, trend: 'neutral' as const }));
      setLiveStocks(initialLiveStocks);

      // Set base prices
      initialLiveStocks.forEach(s => {
        basePrices.current[s.id] = s.price / (1 + s.change / 100);
      });
    };
    initStocks();
  }, []);

  // Polling for updates (Simulated fluctuation on top of base data for now, 
  // or could be replaced by re-fetching if backend updates frequently)
  useEffect(() => {
    if (liveStocks.length === 0) return;

    const interval = setInterval(() => {
      setLiveStocks(prevStocks => {
        return prevStocks.map(stock => {
          // Fluctuation: ±0.1% to ±0.5%
          // Random volatility between 0.001 (0.1%) and 0.005 (0.5%)
          const volatility = (Math.random() * (0.005 - 0.001) + 0.001);
          const direction = Math.random() > 0.5 ? 1 : -1;
          const percentChange = volatility * direction;

          const newPrice = Math.floor(stock.price * (1 + percentChange));
          const basePrice = basePrices.current[stock.id] || stock.price; // fallback

          // Calc new total change % based on original base price
          const totalChange = ((newPrice - basePrice) / basePrice) * 100;

          const isUp = newPrice > stock.price;
          const isDown = newPrice < stock.price;

          return {
            ...stock,
            price: newPrice,
            change: parseFloat(totalChange.toFixed(2)),
            trend: isUp ? 'up' : isDown ? 'down' : 'neutral'
          };
        });
      });
    }, 1000); // 1.0s update

    return () => clearInterval(interval);
  }, [liveStocks.length > 0]); // Dependency on existence of stocks

  return (
    <MarketContext.Provider value={{ stocks: liveStocks }}>
      {children}
    </MarketContext.Provider>
  );
}

export function useMarket() {
  const context = useContext(MarketContext);
  if (context === undefined) {
    throw new Error('useMarket must be used within a MarketProvider');
  }
  return context;
}
