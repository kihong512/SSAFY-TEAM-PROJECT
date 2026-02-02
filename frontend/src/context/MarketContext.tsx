import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { fetchStocks, getStockEmojiByNameAndSector } from '../api/assetApi';
import type { Stock } from '../api/assetApi';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// Extended Stock type to track trend for animation
export interface LiveStock extends Stock {
  trend?: 'up' | 'down' | 'neutral';
  changeAmount?: number; // 전날 대비 변동액 (원)
  isActive?: boolean;
}

interface MarketContextType {
  stocks: LiveStock[];
  refreshStocks: () => Promise<void>;
  gameDate: Date;
  isMarketOpen: boolean;
  gameSpeed: number;
  initialCapital: number;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
  console.log("📊 MarketProvider 초기화 시작");
  // Game Date State (Global)
  const [gameDate, setGameDate] = useState<Date>(new Date('2023-01-01'));
  const [gameSpeed, setGameSpeed] = useState<number>(26); // Default 26 seconds
  const [initialCapital, setInitialCapital] = useState<number>(10000000); // Default 10M

  // Initialize stocks from localStorage cache
  const [liveStocks, setLiveStocks] = useState<LiveStock[]>(() => {
    const cached = localStorage.getItem('cached_stocks');
    if (cached) {
      try {
        const parsedStocks = JSON.parse(cached);
        console.log("📦 Using cached stocks:", parsedStocks.length, "items");
        return parsedStocks;
      } catch (e) {
        console.error("Failed to parse cached stocks", e);
        return [];
      }
    }
    return [];
  });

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

      // Save to localStorage
      localStorage.setItem('cached_stocks', JSON.stringify(initialLiveStocks));
    } finally {
      isLoadingRef.current = false;
    }
  };



  // Fetch initial game status (Capital, Speed, etc)
  useEffect(() => {
    const fetchGameStatus = async () => {
      try {
        const response = await fetch('/api/admin/game/status');
        if (response.ok) {
          const data = await response.json();
          console.log("🎮 Initial Game Status:", data);
          if (data.initialCapital) setInitialCapital(data.initialCapital);
          if (data.gameSpeed) setGameSpeed(data.gameSpeed);
          if (data.gameDate) setGameDate(new Date(data.gameDate));
        }
      } catch (e) {
        console.error("Failed to fetch game status", e);
      }
    };
    fetchGameStatus();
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

        // 1. Subscribe to /topic/assets for real-time stock updates
        client.subscribe('/topic/assets', (message) => {
          try {
            const assets = JSON.parse(message.body);
            // console.log("📊 종목 데이터 수신:", assets);

            setLiveStocks(prevStocks => {
              // Merge logic: keep existing stocks and update only changed ones
              const updatedStocks = [...prevStocks];

              assets.forEach((asset: any) => {
                const assetId = asset.assetId?.toString() || asset.id?.toString();
                const newPrice = asset.currentPrice || asset.price;

                // Skip if no valid price (unlisted stock or no data)
                if (!newPrice || newPrice === 0) {
                  // console.log(`⚠️ Skipping asset ${asset.name} - no valid price`);
                  return;
                }

                const index = updatedStocks.findIndex(s => s.id === assetId);
                const oldPrice = index >= 0 ? updatedStocks[index].price : newPrice;

                const updatedStock: LiveStock = {
                  id: assetId || '',
                  name: asset.name || (index >= 0 ? updatedStocks[index].name : ''),
                  logo: getStockEmojiByNameAndSector(
                    asset.name || (index >= 0 ? updatedStocks[index].name : ''),
                    asset.sector // 섹터 기반 로고 매핑
                  ),
                  price: newPrice,
                  change: asset.changeRate || asset.change || 0,
                  changeAmount: asset.changeAmount || 0,
                  roi: 0,
                  trend: newPrice > oldPrice ? 'up' : newPrice < oldPrice ? 'down' : 'neutral',
                  isNew: asset.isNew !== undefined ? asset.isNew : (index >= 0 ? updatedStocks[index].isNew : false),
                  isActive: asset.isActive !== undefined ? asset.isActive : (index >= 0 ? updatedStocks[index].isActive : true) // Default true if missing
                };

                if (index >= 0) {
                  // Update existing stock
                  updatedStocks[index] = updatedStock;
                } else {
                  // Add new stock
                  updatedStocks.push(updatedStock);
                }
              });

              // Update localStorage with latest data
              localStorage.setItem('cached_stocks', JSON.stringify(updatedStocks));

              return updatedStocks;
            });
          } catch (e) {
            console.error("Failed to parse stock update", e);
          }
        });

        // 2. Subscribe to /topic/game-date
        client.subscribe('/topic/game-date', (message) => {
          try {
            const dateStr = message.body; // "2023-01-02"
            if (dateStr && dateStr.trim() !== "") {
              setGameDate(new Date(dateStr));
            } else {
              console.warn("📅 Received empty/null game date");
              setGameDate(new Date(NaN)); // Triggers "Closed" logic
            }
          } catch (e) {
            console.error("Failed to parse game date", e);
            setGameDate(new Date(NaN));
          }
        });

        // 3. Subscribe to /topic/game-status (Speed & State)
        client.subscribe('/topic/game-status', (message) => {
          try {
            const status = JSON.parse(message.body);
            console.log("⚙️ Game Status Update:", status);
            if (status.gameSpeed) {
              setGameSpeed(status.gameSpeed);
            }
            if (status.initialCapital) {
              setInitialCapital(status.initialCapital);
            }
            if (status.gameDate) {
              setGameDate(new Date(status.gameDate));
            } else {
              setGameDate(new Date(NaN));
            }
          } catch (e) {
            console.error("Failed to parse game status", e);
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

  const [isMarketOpen, setIsMarketOpen] = useState(true);

  // Check if market is open whenever gameDate or liveStocks changes
  useEffect(() => {
    console.log('🔍 Market Open Check:', {
      gameDate,
      gameDateValid: gameDate && !isNaN(gameDate.getTime()),
      day: gameDate?.getDay(),
      stocksCount: liveStocks.length,
      sampleStocks: liveStocks.slice(0, 3).map(s => ({ name: s.name, isActive: s.isActive }))
    });

    // 1. If date is null or invalid, treat as Closed (휴장)
    if (!gameDate || isNaN(gameDate.getTime())) {
      console.log('❌ Market Closed: Invalid game date');
      setIsMarketOpen(false);
      return;
    }

    const day = gameDate.getDay();
    // 2. 0: Sunday, 6: Saturday - Weekend is Closed
    if (day === 0 || day === 6) {
      console.log('❌ Market Closed: Weekend (day=' + day + ')');
      setIsMarketOpen(false);
      return;
    }

    // 3. Check if any stock is actively trading
    if (liveStocks.length === 0) {
      console.log('❌ Market Closed: No stocks loaded yet');
      setIsMarketOpen(false);
      return;
    }

    // isActive 필드 사용 (undefined면 true로 간주 = 개장)
    // WebSocket은 isActive 전송, REST API는 전송 안함 → undefined = 개장으로 가정
    const activeStocks = liveStocks.filter(s => s.isActive !== false);
    const anyActiveStock = activeStocks.length > 0;

    console.log('📊 Active Stock Check:', {
      total: liveStocks.length,
      active: activeStocks.length,
      anyActive: anyActiveStock
    });

    if (!anyActiveStock) {
      console.log('❌ Market Closed: No active stocks (all isActive === false)');
      setIsMarketOpen(false);
      return;
    }

    // Default to Open if none of the closure conditions are met
    console.log('✅ Market Open!');
    setIsMarketOpen(true);
  }, [gameDate, liveStocks]);

  return (
    <MarketContext.Provider value={{ stocks: liveStocks, refreshStocks: loadStocks, gameDate, isMarketOpen, gameSpeed, initialCapital }}>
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
