import axiosClient from './axiosConfig';
import type { ChatMessage } from '../types';

interface ChatResponse {
    assetId: number;
    sender: string;
    content: string;
    timestamp: string;
}

export const fetchChatHistory = async (stockId: string): Promise<ChatMessage[]> => {
    try {
        // stockId is string 's1', but backend likely expects number.
        // Assuming stockId is convertible to number or handles string.

        const response = await axiosClient.get<ChatResponse[]>(`/chat/stocks/${stockId}/messages`);

        return response.data.map(msg => ({
            id: `msg-${Math.random()}`, // Backend doesn't return ID? ChatMessage entity has ID but Response DTO might not.
            sender: msg.sender,
            content: msg.content,
            timestamp: new Date(msg.timestamp).toLocaleTimeString(),
            assetId: msg.assetId,
            rank: 0, // Fallback
            level: 1 // Fallback
        }));
    } catch (error) {
        console.error("Failed to fetch chat history", error);
        return [];
    }
};
