import { createContext, useContext, useState, useRef, useEffect, type ReactNode } from 'react';
import AgoraRTC, { type IAgoraRTCClient, type ILocalVideoTrack, type ILocalAudioTrack } from 'agora-rtc-sdk-ng';
import { broadcastApi } from '../api/broadcastApi';
import { useUser } from './UserContext';

interface BroadcastContextType {
    agoraClient: IAgoraRTCClient | null;
    isBroadcasting: boolean;
    localVideoTrack: ILocalVideoTrack | null;
    localAudioTrack: ILocalAudioTrack | null;
    startBroadcast: (title: string) => Promise<void>;
    stopBroadcast: () => Promise<void>;
    streamLogId: number | null;
    showRankingDropAlert: boolean;
    closeRankingDropAlert: () => void;
}

const BroadcastContext = createContext<BroadcastContextType | undefined>(undefined);

export function BroadcastProvider({ children }: { children: ReactNode }) {
    const { user, refreshUser } = useUser();

    // State
    const [agoraClient, setAgoraClient] = useState<IAgoraRTCClient | null>(null);
    const [isBroadcasting, setIsBroadcasting] = useState(false);
    const [streamLogId, setStreamLogId] = useState<number | null>(null);
    const [showRankingDropAlert, setShowRankingDropAlert] = useState(false);

    // Refs
    const localVideoTrackRef = useRef<ILocalVideoTrack | null>(null);
    const localAudioTrackRef = useRef<ILocalAudioTrack | null>(null);
    const heartbeatInterval = useRef<ReturnType<typeof setInterval> | null>(null);

    // Initialize Agora Client (Re-create on User Change)
    useEffect(() => {
        if (!user.nickname) return;


        // Agora SDK 로그 레벨 설정 (ERROR만 표시)
        AgoraRTC.setLogLevel(3); // 0: DEBUG, 1: INFO, 2: WARNING, 3: ERROR, 4: NONE

        const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
        setAgoraClient(client);

        return () => {

            if (client) {
                client.leave().catch(err => console.warn("Leave failed during cleanup", err));
                client.removeAllListeners();
            }
        };
    }, [user.nickname]);

    // Prevent Accidental Refresh/Leave while Broadcasting
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isBroadcasting) {
                // Standard way to trigger browser's confirmation dialog
                e.preventDefault();
                e.returnValue = '절대 새로고침 금지! 새로고침 시 방송이 종료될 수 있습니다.';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isBroadcasting]);

    const startBroadcast = async (title: string) => {
        if (!agoraClient || !user.nickname) return;

        // Local variables to hold tracks before assignment to refs
        let createdVideoTrack: ILocalVideoTrack | null = null;
        let createdAudioTrack: ILocalAudioTrack | null = null;

        try {
            await agoraClient.setClientRole("host");

            // 1. Get Screen Tracks
            const screenTracks = await AgoraRTC.createScreenVideoTrack({
                encoderConfig: "1080p_1",
                optimizationMode: "detail",
                screenSourceType: "screen",
            }, "auto");


            if (Array.isArray(screenTracks)) {
                createdVideoTrack = screenTracks[0];
                createdAudioTrack = screenTracks[1];
            } else {
                createdVideoTrack = screenTracks;
            }

            // 2. Start API
            const response = await broadcastApi.startBroadcast({
                userId: user.id,
                title: title
            });

            setStreamLogId(response.streamLogId);

            // 3. Join Agora
            const myInfo = await broadcastApi.getBroadcastInfo(user.nickname);
            const appId = myInfo.appId;

            if (!appId) throw new Error("AppID missing");

            await agoraClient.join(appId, response.channelName, response.token, response.uid);

            // 4. Publish
            if (createdAudioTrack) {
                await agoraClient.publish([createdVideoTrack, createdAudioTrack]);
            } else {
                await agoraClient.publish([createdVideoTrack]);
            }

            // Success: Assign to global refs
            localVideoTrackRef.current = createdVideoTrack;
            localAudioTrackRef.current = createdAudioTrack;

            // Handle Track End (Stop Sharing button)
            createdVideoTrack.on("track-ended", () => {
                stopBroadcast();
            });

            setIsBroadcasting(true);

            // 5. Start Heartbeat
            runHeartbeat(user.nickname);

        } catch (err: any) {
            console.error("Failed to start broadcast context:", err);
            // Cleanup tracks if created
            if (createdVideoTrack) {
                createdVideoTrack.close();
            }
            if (createdAudioTrack) {
                createdAudioTrack.close();
            }

            // Also nullify refs just in case
            localVideoTrackRef.current = null;
            localAudioTrackRef.current = null;

            throw err;
        }
    };

    const stopBroadcast = async () => {
        try {
            setIsBroadcasting(false);

            if (heartbeatInterval.current) {
                clearInterval(heartbeatInterval.current);
                heartbeatInterval.current = null;
            }

            if (agoraClient) {
                // Unpublish before leaving
                if (localVideoTrackRef.current) await agoraClient.unpublish();

                // Close tracks
                if (localVideoTrackRef.current) {
                    localVideoTrackRef.current.close();
                    localVideoTrackRef.current = null;
                }
                if (localAudioTrackRef.current) {
                    localAudioTrackRef.current.close();
                    localAudioTrackRef.current = null;
                }

                await agoraClient.leave();
            }

            // API Call
            if (streamLogId) {
                await broadcastApi.stopBroadcast({
                    userId: user.id,
                    streamLogId: streamLogId,
                    totalViewers: 0,
                    peakViewers: 0
                });
                setStreamLogId(null);

                // Reward might have been given, refresh user balance
                refreshUser();
            }

        } catch (err) {
            console.error("Error stopping broadcast context:", err);
        }
    };

    const runHeartbeat = (nickname: string) => {
        if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);

        heartbeatInterval.current = setInterval(async () => {
            try {
                await broadcastApi.sendHeartbeat(nickname);
            } catch (err: any) {
                console.error("Heartbeat failed", err);
                if (err.response && err.response.status === 403) {
                    // Ranking Drop!
                    console.warn("Ranking dropped! Broadcast permission revoked.");
                    stopBroadcast();
                    setShowRankingDropAlert(true);
                }
            }
        }, 30000);
    };

    const closeRankingDropAlert = () => setShowRankingDropAlert(false);

    return (
        <BroadcastContext.Provider value={{
            agoraClient,
            isBroadcasting,
            localVideoTrack: localVideoTrackRef.current,
            localAudioTrack: localAudioTrackRef.current,
            startBroadcast,
            stopBroadcast,
            streamLogId,
            showRankingDropAlert,
            closeRankingDropAlert
        }}>
            {children}

            {/* Global Alert Modal for Ranking Drop */}
            {showRankingDropAlert && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="bg-white border-4 border-red-600 p-8 shadow-2xl max-w-md text-center relative">
                        {/* Warning Icon */}
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-red-600 text-white font-bold px-4 py-1 border-2 border-white animate-pulse">
                            ⚠️ WARNING
                        </div>

                        <h2 className="text-2xl font-bold text-red-600 mb-4 mt-2">방송 종료</h2>
                        <div className="text-gray-800 mb-6 space-y-2 text-sm leading-relaxed">
                            <p>랭킹 <span className="font-bold text-red-600 text-base">TOP 3</span>에서 밀려났습니다.</p>
                            <p>수익률을 올려 다시 방송 권한을 획득하세요!</p>
                        </div>

                        <div className="bg-gray-100 p-3 mb-6 border-2 border-dashed border-gray-300 text-xs text-gray-500">
                            * 방송 시간에 대한 보상은 정상적으로 지급되었습니다.
                        </div>

                        <button
                            onClick={closeRankingDropAlert}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all"
                        >
                            확인
                        </button>
                    </div>
                </div>
            )}
        </BroadcastContext.Provider>
    );
}

export function useBroadcast() {
    const context = useContext(BroadcastContext);
    if (!context) {
        throw new Error("useBroadcast must be used within a BroadcastProvider");
    }
    return context;
}
