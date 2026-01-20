import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { STOCKS } from '../data/mockData';
import type { Stock } from '../data/mockData';

// Extended Stock type to track trend for animation
export interface LiveStock extends Stock {
  trend?: 'up' | 'down' | 'neutral';
}

interface MarketContextType {
  stocks: LiveStock[];
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
  // Initialize with Bitcoin + Props logic (replicated from TradingFloor)
  const [liveStocks, setLiveStocks] = useState<LiveStock[]>(() => {
    // Data-level handling: Remove "Anti Gravity" and "Bitcoin"
    const cleanStocks = STOCKS.filter(s =>
      s.id !== "anti-gravity" &&
      s.name.toLowerCase() !== "anti gravity" &&
      s.id !== "btc" &&
      s.name.toLowerCase() !== "bitcoin"
    );
    return cleanStocks.map(s => ({ ...s, trend: 'neutral' }));
  });

  // Store base prices for reliable Change % calculation (Day Start Price)
  const basePrices = useRef<Record<string, number>>({});

  // Init base prices once on mount
  useEffect(() => {
    if (Object.keys(basePrices.current).length === 0) {
      liveStocks.forEach(s => {
        basePrices.current[s.id] = s.price / (1 + s.change / 100);
      });
    }
  }, []); // Run once

  useEffect(() => {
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
  }, []);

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
