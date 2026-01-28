import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import AgoraRTC, { type IAgoraRTCClient, type ILocalVideoTrack, type ILocalAudioTrack } from "agora-rtc-sdk-ng";
import { NewsFeed } from "../components/NewsFeed";
import { RetroCard } from "../components/ui/RetroCard";
import { ArrowLeft, Video, Zap } from "lucide-react";
import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";
import { broadcastApi } from "../api/broadcastApi";

export function StreamingPage() {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const decodedUserId = userId ? decodeURIComponent(userId) : "User";
    const { stocks, isMarketOpen } = useMarket();
    const { user } = useUser();

    // Numeric ID for API calls
    const currentNumericUserId = user.id;

    // Broadcaster State
    const isBroadcaster = location.state?.isBroadcaster || false;
    const [isBroadcasting, setIsBroadcasting] = useState(user.isStreaming || false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [streamLogId, setStreamLogId] = useState<number | null>(null);

    // Agora State
    const [agoraClient, setAgoraClient] = useState<IAgoraRTCClient | null>(null);
    const localVideoTrackRef = useRef<ILocalVideoTrack | null>(null);
    const localAudioTrackRef = useRef<ILocalAudioTrack | null>(null);

    // Refs for playback
    const videoRef = useRef<HTMLDivElement>(null); // Local preview (broadcaster)
    const remoteVideoRef = useRef<HTMLDivElement>(null); // Remote playback container (viewer)

    const heartbeatInterval = useRef<ReturnType<typeof setInterval> | null>(null);

    // Initialize Agora Client
    useEffect(() => {
        const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
        setAgoraClient(client);

        return () => {
            // Cleanup handled in specific effects or start/stop logic
            // Ideally we leave/close client here if we want strict cleanup on unmount
            if (client.connectionState === 'CONNECTED' || client.connectionState === 'CONNECTING') {
                client.leave();
            }
        };
    }, []);

    // Viewer Logic: Join Stream
    useEffect(() => {
        if (isBroadcaster || !decodedUserId || !agoraClient) return;

        let joined = false;

        const joinStream = async () => {
            try {
                // Set Role: Audience
                await agoraClient.setClientRole("audience");

                // 1. Get Broadcast Info (Credentials)
                const info = await broadcastApi.getBroadcastInfo(decodedUserId, currentNumericUserId);

                if (!info.isLive || !info.token || !info.channelName) {
                    console.log("Stream is not live or credentials missing");
                    return;
                }

                // 2. Join Agora Channel
                console.log(`Joining Agora Channel: AppID=${info.appId}, Channel=${info.channelName}, UID=${info.uid}`);
                // BACKEND generates a random UID bound to the token. We MUST use it.
                await agoraClient.join(info.appId!, info.channelName, info.token, info.uid);
                console.log("Joined Agora Channel as Viewer");

                // 3. Register Join with Backend (Stats)
                await broadcastApi.joinViewer(decodedUserId, user.nickname);
                joined = true;

                // 4. Listen for Remote Users (for users who join AFTER us)
                agoraClient.on("user-published", async (user, mediaType) => {
                    console.log(`user-published event: uid=${user.uid}, mediaType=${mediaType}`);
                    await agoraClient.subscribe(user, mediaType);
                    console.log("Subscribed to remote user:", user.uid);

                    if (mediaType === "video") {
                        // Play video in container
                        if (remoteVideoRef.current) {
                            // Clear previous content if any (optional)
                            remoteVideoRef.current.innerHTML = "";
                            user.videoTrack?.play(remoteVideoRef.current);
                            console.log("Playing video from user:", user.uid);
                        }
                    }
                    if (mediaType === "audio") {
                        user.audioTrack?.play();
                    }
                });

                agoraClient.on("user-unpublished", (user) => {
                    console.log("Remote user unpublished:", user.uid);
                    // Cleanup if needed
                });

                // 5. IMPORTANT: Subscribe to users who are ALREADY in the channel
                // This handles the case where broadcaster joined before viewer
                const remoteUsers = agoraClient.remoteUsers;
                console.log(`Found ${remoteUsers.length} remote users already in channel`);

                for (const remoteUser of remoteUsers) {
                    console.log(`Checking remote user ${remoteUser.uid}:`, {
                        hasVideo: remoteUser.hasVideo,
                        hasAudio: remoteUser.hasAudio
                    });

                    if (remoteUser.hasVideo) {
                        await agoraClient.subscribe(remoteUser, "video");
                        console.log("Subscribed to existing user's video:", remoteUser.uid);
                        if (remoteVideoRef.current) {
                            remoteVideoRef.current.innerHTML = "";
                            remoteUser.videoTrack?.play(remoteVideoRef.current);
                            console.log("Playing video from existing user:", remoteUser.uid);
                        }
                    }

                    if (remoteUser.hasAudio) {
                        await agoraClient.subscribe(remoteUser, "audio");
                        console.log("Subscribed to existing user's audio:", remoteUser.uid);
                        remoteUser.audioTrack?.play();
                    }
                }

            } catch (err: any) {
                console.error("Failed to join stream as viewer:", err);
                if (err.response) {
                    console.error("Server Error Details:", err.response.data);
                    console.error("Status:", err.response.status);
                }
            }
        };

        joinStream();

        return () => {
            if (joined && decodedUserId) {
                broadcastApi.leaveViewer(decodedUserId, user.nickname).catch(e => console.error("Leave failed", e));
            }
            if (agoraClient) {
                agoraClient.leave();
                agoraClient.removeAllListeners();
            }
        };
    }, [isBroadcaster, decodedUserId, agoraClient, currentNumericUserId]);

    // Fix for Black Screen: Play local video when state updates and DIV exists
    useEffect(() => {
        if (isBroadcasting && localVideoTrackRef.current && videoRef.current) {
            console.log("State updated. Playing local video track now.");
            // Ensure container is clear
            videoRef.current.innerHTML = "";
            localVideoTrackRef.current.play(videoRef.current);
        }
    }, [isBroadcasting]);


    const startBroadcast = async () => {
        if (!agoraClient) return;
        try {
            // Set Role: Host
            await agoraClient.setClientRole("host");

            // 1. Create Audio/Video Tracks (Screen Share) FIRST
            // This shows the screen share dialog. If user cancels, we throw error BEFORE calling backend.
            const screenTracks = await AgoraRTC.createScreenVideoTrack({
                encoderConfig: "1080p_1",
                optimizationMode: "detail",
                screenSourceType: "screen",
            }, "auto");

            // User confirmed screen share! Now we can proceed with backend API.
            let response;
            let appId;
            try {
                // 2. Start API Call (only after screen share is confirmed)
                response = await broadcastApi.startBroadcast({
                    userId: currentNumericUserId,
                    title: `${user.nickname}'s Stream`
                });
                console.log("Broadcast credentials received:", response);
                setStreamLogId(response.streamLogId);

                // 3. Get AppID
                const myInfo = await broadcastApi.getBroadcastInfo(user.nickname);
                appId = myInfo.appId;
                if (!appId) throw new Error("AppID not found");

                // 4. Join Agora Channel
                console.log(`Broadcaster Joining: AppID=${appId}, Channel=${response.channelName}, UID=${response.uid}`);
                await agoraClient.join(appId, response.channelName, response.token, response.uid);
            } catch (apiError) {
                // If backend/agora fails, close the screen tracks we just created
                if (Array.isArray(screenTracks)) {
                    screenTracks.forEach(track => track.close());
                } else {
                    screenTracks.close();
                }
                throw apiError; // Re-throw to outer catch
            }

            // screenTracks is either track or [track, track]. 
            // It returns `ILocalVideoTrack | [ILocalVideoTrack, ILocalAudioTrack]`

            let videoTrack: ILocalVideoTrack;
            let audioTrack: ILocalAudioTrack | null = null;

            if (Array.isArray(screenTracks)) {
                videoTrack = screenTracks[0];
                audioTrack = screenTracks[1];
            } else {
                videoTrack = screenTracks;
            }

            localVideoTrackRef.current = videoTrack;
            // localAudioTrackRef.current = audioTrack; // Need type cast if different audio type

            // 4. Publish
            if (audioTrack) {
                await agoraClient.publish([videoTrack, audioTrack]);
            } else {
                await agoraClient.publish([videoTrack]);
            }

            // 5. Play Local Preview
            // videoTrack.play(element); 
            // If using videoRef (video tag), Agora works on DIV typically. 
            // But we can play it.
            // I'll use `videoTrack.play(videoRef.current)` if videoRef is a DIV? 
            // Agora SDK `play` takes `HTMLElement` (div usually) and creates `<video>` inside it.
            // My UI has `<video ref={videoRef} ... />`. This is for direct `srcObject`.
            // Agora controls the video element.
            // So if I use Agora, I should use a DIV container for local preview too.
            // I will change `<video ref={videoRef}>` to `<div ref={videoRef}>`.

            // But wait, the existing UI code uses `<video>`. 
            // I will just use `videoTrack.play(videoRef.current)` if I change Ref type.
            // Or better: `videoTrack.play(element)`.

            // I will modify JSX to use <div> for Agora container.

            // Handle track stop (browser "Stop Sharing" button)
            videoTrack.on("track-ended", () => {
                stopBroadcast(response.streamLogId);
            });

            // 5. Play Local Preview
            // MOVED TO useEffect: We must wait for 'isBroadcasting' state to render the DIV first.
            setIsBroadcasting(true);
            setShowConfirm(false);



            // 6. Heartbeat
            heartbeatInterval.current = setInterval(() => {
                broadcastApi.sendHeartbeat(user.nickname).catch(e => console.error("Heartbeat failed", e));
            }, 30000);

        } catch (err: any) {
            console.error("Error starting broadcast:", err);

            // If user canceled screen share, don't show error (it's expected)
            if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
                console.log("User canceled screen share");
                return; // Silent return, no alert
            }

            // For other errors, show alert and cleanup
            alert("BROADCAST ERROR: " + (err.message || "See Console"));

            // Cleanup: If we started broadcast on backend but failed later, stop it
            if (streamLogId) {
                stopBroadcast(streamLogId);
            }
        }
    };

    const stopBroadcast = async (logId: number | null) => {
        try {
            // Stop logic
            setIsBroadcasting(false);

            if (heartbeatInterval.current) {
                clearInterval(heartbeatInterval.current);
                heartbeatInterval.current = null;
            }

            // Unpublish and Close Tracks
            if (agoraClient && localVideoTrackRef.current) {
                await agoraClient.unpublish();

                localVideoTrackRef.current.close();
                localVideoTrackRef.current = null;

                if (localAudioTrackRef.current) {
                    localAudioTrackRef.current.close();
                    localAudioTrackRef.current = null;
                }

                await agoraClient.leave();
            }

            // Clear Preview
            if (videoRef.current) {
                videoRef.current.innerHTML = "";
            }

            // API Call
            if (logId) {
                await broadcastApi.stopBroadcast({
                    userId: currentNumericUserId,
                    streamLogId: logId,
                    totalViewers: 0,
                    peakViewers: 0
                });
                console.log("Broadcast stopped via API");
            }
            setStreamLogId(null);
        } catch (err) {
            console.error("Error stopping broadcast:", err);
        }
    };

    return (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[260px_1fr_320px] gap-4 min-h-0 pb-2">
            {/* Left Sidebar: News Feed (Persistent) */}
            <div className="h-full min-h-0 hidden md:block">
                <NewsFeed />
            </div>

            {/* Center: Live Stream Player */}
            <div className="h-full min-h-0 flex flex-col gap-4">

                {/* Video Player & Broadcaster Logic */}
                <RetroCard
                    variant="terminal"
                    title={
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/')}
                                className="flex items-center gap-2 bg-white px-2 py-1 border-2 border-black shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none transition-all font-pixel text-sm hover:bg-gray-50 text-black"
                            >
                                <ArrowLeft size={14} /> BACK_TO_BASE
                            </button>
                            <span>STREAM: {decodedUserId}</span>
                        </div>
                    }
                    className="flex-1 min-h-0 border-red-500"
                >
                    <div className="h-full bg-black relative flex flex-col">
                        {/* Video Area */}
                        <div className="flex-1 flex items-center justify-center bg-[#1a1a1a] relative overflow-hidden group">

                            {/* BROADCASTER MODE */}
                            {isBroadcaster ? (
                                <>
                                    {!isBroadcasting ? (
                                        <div className="flex flex-col items-center gap-6 z-20">
                                            {showConfirm ? (
                                                <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0_rgba(0,0,0,0.5)] text-center animate-in fade-in zoom-in duration-200">
                                                    <h3 className="font-pixel text-xl mb-4">START BROADCAST?</h3>
                                                    <div className="flex gap-4 justify-center">
                                                        <button
                                                            onClick={startBroadcast}
                                                            className="bg-green-500 hover:bg-green-600 text-white font-pixel text-lg px-6 py-2 border-b-4 border-green-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            YES
                                                        </button>
                                                        <button
                                                            onClick={() => setShowConfirm(false)}
                                                            className="bg-gray-500 hover:bg-gray-600 text-white font-pixel text-lg px-6 py-2 border-b-4 border-gray-700 active:border-b-0 active:translate-y-1"
                                                        >
                                                            NO
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setShowConfirm(true)}
                                                    className="group relative"
                                                >
                                                    <div className="absolute inset-0 bg-red-600 blur-xl opacity-50 group-hover:opacity-100 transition-opacity animate-pulse"></div>
                                                    <div className="relative bg-red-500 hover:bg-red-600 text-white font-pixel text-3xl px-8 py-4 border-[4px] border-white shadow-[0_0_20px_rgba(239,68,68,0.6)] active:scale-95 transition-all flex items-center gap-3">
                                                        <div className="w-4 h-4 bg-white rounded-full animate-bounce"></div>
                                                        START BROADCAST
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            {/* Local Preview Container (Changed to DIV for Agora) */}
                                            <div ref={videoRef} className="absolute inset-0 w-full h-full bg-black" />

                                            <div className="absolute top-4 left-4 bg-red-600 text-white px-2 py-1 font-pixel text-sm rounded animate-pulse z-20 shadow-lg">
                                                ● ON AIR
                                            </div>
                                            {/* Stop Button */}
                                            <button
                                                onClick={() => {
                                                    stopBroadcast(streamLogId);
                                                }}
                                                className="absolute bottom-6 right-6 bg-gray-900/80 hover:bg-red-600 text-white font-pixel px-4 py-2 border-2 border-white/20 hover:border-white transition-all z-20 backdrop-blur-sm"
                                            >
                                                STOP BROADCAST
                                            </button>
                                        </>
                                    )}
                                </>
                            ) : (
                                /* VIEWER MODE */
                                <>
                                    {/* Remote Video Container */}
                                    <div ref={remoteVideoRef} className="absolute inset-0 w-full h-full bg-black z-0">
                                        {/* Fallback waiting UI if empty? Agora handles it by inserting video. 
                                            We can show loading state if not playing. */}
                                    </div>

                                    {/* Only show "Establishing Uplink" if no video yet? 
                                        Actually we can just overlay UI and let video play behind or on top. 
                                        Agora creates a div inside remoteVideoRef. 
                                    */}

                                    {/* Overlay UI */}
                                    <div className="absolute top-4 left-4 bg-black/50 text-white px-2 py-1 font-pixel text-sm rounded border border-white/20 z-10 pointer-events-none">
                                        🔴 REC
                                    </div>
                                    <div className="absolute top-4 right-4 bg-red-600 text-white px-2 py-1 font-pixel text-sm rounded animate-pulse z-10 pointer-events-none">
                                        LIVE
                                    </div>

                                    {/* Controls */}
                                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform z-20">
                                        <div className="flex items-center gap-4">
                                            <button className="text-white hover:text-green-400"><Video size={24} /></button>
                                            <div className="flex-1 h-1 bg-gray-700 rounded-full overflow-hidden">
                                                <div className="w-full h-full bg-red-500"></div>
                                            </div>
                                            <span className="text-white font-pixel text-sm">LIVE</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </RetroCard>
            </div>

            {/* Right Sidebar: Dual Section */}
            <div className="h-full min-h-0 flex flex-col gap-4">

                {/* Top: Global Stock List (Scrollable) */}
                <div className="flex-1 min-h-0 bg-white border-2 border-[#818CF8] p-3 shadow-lg flex flex-col gap-3 rounded-t-xl rounded-b-none">

                    {/* Header */}
                    <div className="bg-[#E0E7FF] border-2 border-[#818CF8] px-2 py-1 rounded-t-lg font-pixel font-bold text-[#3730A3] flex items-center gap-2 -mt-3 -mx-3 mb-0 border-b-2 border-x-0 border-t-0 rounded-none shrink-0">
                        <Zap size={16} className="text-[#F59E0B]" /> MARKET_WATCH
                    </div>
                    {/* List */}
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar -mr-1 pr-1">
                        {stocks.map(stock => (
                            <div key={stock.id} className="flex items-center justify-between p-2 border-b border-dashed border-gray-200 last:border-0 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">{stock.logo}</span>
                                    <div className="flex flex-col">
                                        <span className="font-pixel text-sm font-bold truncate max-w-[80px]">{stock.name}</span>
                                        <span className="text-[10px] text-gray-500">{stock.id}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="font-pixel text-base">{stock.price.toLocaleString()}</span>
                                    {isMarketOpen ? (
                                        <span className={`font-pixel text-sm ${stock.change >= 0 ? "text-red-500" : "text-blue-500"}`}>
                                            {stock.change}%
                                        </span>
                                    ) : (
                                        <span className="font-pixel text-[10px] bg-gray-100 text-gray-500 px-1 rounded border border-gray-200 whitespace-nowrap">
                                            CLOSED
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Divider */}
                <div className="h-1 bg-gradient-to-r from-transparent via-[#F72585] to-transparent opacity-50"></div>

                {/* Bottom: Mini Trading Console */}
                <div className="flex-1 min-h-0 flex flex-col">
                    <MiniTradingConsole />
                </div>

            </div>
        </div>
    );
}

// Mini Trading Console Component
function MiniTradingConsole() {
    const { stocks } = useMarket();
    const { user, trade } = useUser();

    // Default quantity check, using empty string for convenient typing
    const [selectedStockId, setSelectedStockId] = useState<string>(stocks[0]?.id || "s1");
    const [quantity, setQuantity] = useState<number | ''>('');
    const [mode, setMode] = useState<'BUY' | 'SELL'>('BUY');

    const selectedStock = stocks.find(s => s.id === selectedStockId) || stocks[0];
    const portfolioItem = user.portfolio?.find(p => p.stockId === selectedStockId);
    const currentHolding = portfolioItem?.quantity || 0;

    const numericQty = quantity === '' ? 0 : quantity;
    const totalCost = selectedStock ? selectedStock.price * numericQty : 0;

    // Helper: Format KRW with "만" unit rule
    const formatKRW = (amount: number) => {
        if (amount >= 10_000) {
            const man = Math.floor(amount / 10_000);
            return `${man.toLocaleString()}만`;
        }
        return `₩${amount.toLocaleString()}`;
    };

    // Helper: Get max purchasable quantity
    const maxBuy = selectedStock ? Math.floor(user.balance / selectedStock.price) : 0;

    // Auto-clamp input based on mode
    const handleQuantityChange = (val: string) => {
        if (val === '') {
            setQuantity('');
            return;
        }
        const parsed = parseInt(val);
        if (isNaN(parsed) || parsed < 0) return;

        let clamped = parsed;
        if (mode === 'BUY') {
            if (clamped > maxBuy) clamped = maxBuy;
        } else {
            if (clamped > currentHolding) clamped = currentHolding;
        }
        setQuantity(clamped);
    };

    // Mode Toggle Logic
    const handleModeClick = (targetMode: 'BUY' | 'SELL') => {
        if (mode !== targetMode) {
            setMode(targetMode);
            setQuantity('');
        }
    };

    // Execute Trade Logic
    const handleExecute = () => {
        if (!numericQty || numericQty <= 0) return;

        if (mode === 'BUY') {
            if (user.balance < totalCost) {
                alert("INSUFFICIENT FUNDS");
                return;
            }
            trade(selectedStockId, selectedStock.name, numericQty, true, selectedStock.price);
            alert(`BOUGHT ${numericQty} ${selectedStock.name}`);
        } else {
            if (currentHolding < numericQty) {
                alert("INSUFFICIENT SHARES");
                return;
            }
            trade(selectedStockId, selectedStock.name, numericQty, false, selectedStock.price);
            alert(`SOLD ${numericQty} ${selectedStock.name}`);
        }
        setQuantity('');
    };

    if (!selectedStock) return null;

    // dynamic styles based on mode
    const borderColor = mode === 'BUY' ? 'border-blue-500' : 'border-red-500';
    const bgColor = mode === 'BUY' ? 'bg-blue-50' : 'bg-red-50';
    const textColor = mode === 'BUY' ? 'text-blue-600' : 'text-red-600';

    return (
        <div className={`flex-1 bg-white ${borderColor} border-2 p-1 shadow-lg flex flex-col gap-1.5 rounded-t-lg rounded-b-none overflow-hidden transition-colors duration-300 relative`}>
            {/* Terminal Inset Frame */}
            <div className="absolute inset-0.5 border border-black/5 pointer-events-none rounded z-0"></div>

            {/* Header */}
            <div className={`relative z-10 ${bgColor} ${borderColor} border-b px-2 py-0.5 flex items-center gap-2 font-pixel font-bold ${textColor} text-xs`}>
                <Zap size={12} className={mode === 'BUY' ? "text-blue-500" : "text-red-500"} />
                <span className="tracking-wider">QUICK_TRADE</span>
                <div className="flex-1"></div>
                <div className={`w-1.5 h-1.5 rounded-full ${mode === 'BUY' ? 'bg-blue-500 animate-pulse' : 'bg-red-500 animate-pulse'}`}></div>
            </div>

            {/* Stock Selector */}
            <div className="relative z-10 px-1 pt-0.5">
                <select
                    value={selectedStockId}
                    onChange={(e) => {
                        setSelectedStockId(e.target.value);
                        setQuantity('');
                    }}
                    className="w-full font-pixel text-xs p-0 pl-1 border border-gray-300 focus:border-black focus:outline-none bg-white h-7 shadow-sm"
                >
                    {stocks.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                    ))}
                </select>
            </div>

            {/* Buttons (Mode Toggles Only) */}
            <div className="relative z-10 grid grid-cols-2 gap-2 px-1">
                {/* BUY BUTTON */}
                <button
                    onClick={() => handleModeClick('BUY')}
                    className={`
                        py-1 font-pixel text-base flex items-center justify-center transition-all relative group rounded-sm
                        ${mode === 'BUY'
                            ? 'bg-blue-500 text-white border-b-2 border-blue-700 active:border-b-0 active:translate-y-[2px] shadow-sm'
                            : 'bg-gray-100 text-gray-400 border-b-2 border-gray-200 hover:bg-gray-200'
                        }
                    `}
                >
                    {mode === 'BUY' && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full"></span>}
                    BUY
                </button>

                {/* SELL BUTTON */}
                <button
                    onClick={() => handleModeClick('SELL')}
                    className={`
                        py-1 font-pixel text-base flex items-center justify-center transition-all relative group rounded-sm
                        ${mode === 'SELL'
                            ? 'bg-red-500 text-white border-b-2 border-red-700 active:border-b-0 active:translate-y-[2px] shadow-sm'
                            : 'bg-gray-100 text-gray-400 border-b-2 border-gray-200 hover:bg-gray-200'
                        }
                    `}
                >
                    {mode === 'SELL' && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full"></span>}
                    SELL
                </button>
            </div>

            {/* Info Display (Holding / Balance) */}
            <div className="relative z-10 grid grid-cols-2 gap-2 px-1">
                {/* HOLDING */}
                <div className={`flex flex-col items-end p-1 rounded-sm border ${mode === 'SELL' ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'} transition-colors`}>
                    <span className="font-pixel text-[9px] text-gray-500 uppercase leading-none mb-0.5">Holding</span>
                    <span className={`font-pixel font-bold leading-none ${mode === 'SELL' ? 'text-lg text-red-600' : 'text-sm text-gray-800'}`}>
                        {currentHolding.toLocaleString()}
                    </span>
                </div>

                {/* BALANCE */}
                <div className={`flex flex-col items-end p-1 rounded-sm border ${mode === 'BUY' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100'} transition-colors`}>
                    <span className="font-pixel text-[9px] text-gray-500 uppercase leading-none mb-0.5">Balance</span>
                    <span className={`font-pixel font-bold leading-none ${mode === 'BUY' ? 'text-lg text-blue-600' : 'text-sm text-gray-800'}`}>
                        {formatKRW(user.balance)}
                    </span>
                </div>
            </div>

            {/* Action Zone: QTY & TOTAL & EXECUTE */}
            <div className="relative z-10 px-1 flex flex-col gap-1 mt-auto mb-0">

                {/* Combined Row: QTY & TOT */}
                <div className="grid grid-cols-2 gap-1 h-8">
                    {/* QTY Input */}
                    <div className={`flex items-center gap-0 border ${mode === 'BUY' ? 'border-blue-300' : 'border-red-300'} bg-white p-0.5 rounded-sm h-full`}>
                        <div className="px-1 font-pixel text-[10px] font-bold text-gray-400 shrink-0">QTY</div>
                        <div className="w-px h-3 bg-gray-200 mx-1 shrink-0"></div>
                        <input
                            type="number"
                            min="1"
                            placeholder="0"
                            value={quantity}
                            onChange={(e) => handleQuantityChange(e.target.value)}
                            className="flex-1 font-pixel text-sm p-0 text-right focus:outline-none min-w-0"
                        />
                        <button
                            onClick={() => {
                                if (mode === 'BUY') setQuantity(maxBuy > 0 ? maxBuy : 1);
                                else setQuantity(currentHolding > 0 ? currentHolding : 1);
                            }}
                            className={`
                                ml-1 px-1 py-0 text-[9px] font-pixel font-bold hover:opacity-80 transition-opacity rounded bg-gray-100 shrink-0
                                ${mode === 'BUY' ? 'text-blue-500' : 'text-red-500'}
                            `}
                        >
                            MAX
                        </button>
                    </div>

                    {/* TOT Display */}
                    <div className={`flex items-center gap-0 border ${mode === 'BUY' ? 'border-blue-300' : 'border-red-300'} bg-gray-50 p-0.5 rounded-sm h-full`}>
                        <div className="px-1 font-pixel text-[10px] font-bold text-gray-400 shrink-0">TOT</div>
                        <div className="w-px h-3 bg-gray-200 mx-1 shrink-0"></div>
                        <div className={`flex-1 font-pixel text-sm font-bold text-right p-0 ${mode === 'BUY' ? 'text-blue-600' : 'text-red-600'} truncate`}>
                            {formatKRW(totalCost)}
                        </div>
                    </div>
                </div>

                {/* Row 3: EXECUTE Button */}
                <button
                    onClick={handleExecute}
                    disabled={!numericQty || numericQty <= 0}
                    className={`
                        w-full py-1.5 font-pixel text-base font-bold text-white rounded-sm shadow-sm
                        transition-all flex items-center justify-center gap-2
                        ${mode === 'BUY'
                            ? 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-blue-300'
                            : 'bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:bg-red-300'
                        }
                        disabled:cursor-not-allowed disabled:shadow-none
                    `}
                >
                    {mode === 'BUY' ? 'BUY NOW' : 'SELL NOW'}
                </button>
            </div>

            <style>{`
                .no-spinner::-webkit-inner-spin-button, 
                .no-spinner::-webkit-outer-spin-button { 
                    -webkit-appearance: none; 
                    margin: 0; 
                }
                .agora-video-player {
                    object-fit: contain !important;
                }
            `}</style>
        </div>
    );
}
