import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { fetchStocks } from '../api/assetApi';
import type { Stock } from '../api/assetApi';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// Extended Stock type to track trend for animation
export interface LiveStock extends Stock {
  trend?: 'up' | 'down' | 'neutral';
  changeAmount?: number; // 전날 대비 변동액 (원)
}

interface MarketContextType {
  stocks: LiveStock[];
  refreshStocks: () => Promise<void>;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
  console.log("📊 MarketProvider 초기화 시작");
  const [liveStocks, setLiveStocks] = useState<LiveStock[]>([]);
  const stompClientRef = useRef<Client | null>(null);
  const isLoadingRef = useRef(false); // 로딩 중복 방지

  // Fetch initial stocks
  const loadStocks = async () => {
    // 이미 로딩 중이면 스킵 (중복 방지)
    if (isLoadingRef.current) {
      console.log("⚠️ 이미 종목 로딩 중, 스킵");
      return;
    }

    isLoadingRef.current = true;
    console.log("📈 종목 초기 로딩 시작...");

    try {
      const stocks = await fetchStocks();
      console.log("📈 종목 로딩 완료:", stocks.length, "개");
      const initialLiveStocks = stocks.map(s => ({ ...s, trend: 'neutral' as const }));
      setLiveStocks(initialLiveStocks);
    } finally {
      isLoadingRef.current = false;
    }
  };

  useEffect(() => {
    loadStocks();
  }, []);

  // WebSocket Connection for Real-time Stock Updates
  useEffect(() => {
    console.log("🔌 Connecting to Stock WebSocket...");
    const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws/ragohaltte';
    const socketFactory = () => new SockJS(WS_URL);

    const client = new Client({
      webSocketFactory: socketFactory,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log("✅ Market WebSocket Connected!");

        // Subscribe to /topic/assets for real-time stock updates
        client.subscribe('/topic/assets', (message) => {
          try {
            const assets = JSON.parse(message.body);
            console.log("📊 종목 데이터 수신:", assets);

            setLiveStocks(prevStocks => {
              // Merge logic: keep existing stocks and update only changed ones
              const updatedStocks = [...prevStocks];

              assets.forEach((asset: any) => {
                const assetId = asset.assetId?.toString() || asset.id?.toString();
                const newPrice = asset.currentPrice || asset.price;

                // Skip if no valid price (unlisted stock or no data)
                if (!newPrice || newPrice === 0) {
                  console.log(`⚠️ Skipping asset ${asset.name} - no valid price`);
                  return;
                }

                const index = updatedStocks.findIndex(s => s.id === assetId);
                const oldPrice = index >= 0 ? updatedStocks[index].price : newPrice;

                const updatedStock: LiveStock = {
                  id: assetId || '',
                  name: asset.name || (index >= 0 ? updatedStocks[index].name : ''),
                  logo: "📈",
                  price: newPrice,
                  change: asset.changeRate || asset.change || 0,
                  changeAmount: asset.changeAmount || 0,
                  roi: 0,
                  trend: newPrice > oldPrice ? 'up' : newPrice < oldPrice ? 'down' : 'neutral'
                };

                if (index >= 0) {
                  // Update existing stock
                  updatedStocks[index] = updatedStock;
                } else {
                  // Add new stock
                  updatedStocks.push(updatedStock);
                }
              });

              return updatedStocks;
            });
          } catch (e) {
            console.error("Failed to parse stock update", e);
          }
        });
      },
      onStompError: (frame) => {
        console.error('Stock WebSocket error:', frame.headers['message']);
      },
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (client) {
        console.log("Disconnecting Stock WebSocket...");
        client.deactivate();
      }
    };
  }, []);

  return (
    <MarketContext.Provider value={{ stocks: liveStocks, refreshStocks: loadStocks }}>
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
