import axiosClient from './axiosConfig';

export interface NewsItem {
    id: string;
    headline: string;
    timestamp: string;
    isNew: boolean;
    sector?: string;
}

export interface NewsResponse {
    id: number;
    title: string;
    content: string;
    marketDate: string;
    assetName: string;
    fluctuationRate: number;
    assetId?: number;
    sector?: string;
}

/**
 * Fetch initial news list
 * GET /api/news
 */
export const fetchNews = async (): Promise<NewsItem[]> => {
    try {
        const response = await axiosClient.get<{ success: boolean; data: { news: NewsResponse[] } }>('/news');

        if (!response.data.success || !response.data.data.news) {
            return [];
        }

        return response.data.data.news.map(news => ({
            id: news.id.toString(),
            headline: news.title,
            timestamp: new Date(news.marketDate).toLocaleDateString(),
            isNew: false,
            assetId: news.assetId,
            sector: news.sector
        }));
    } catch (error) {
        console.error('❌ Failed to fetch news:', error);
        return [];
    }
};

/**
 * Fetch recent news (last N days from game date)
 * GET /api/news/recent?days=7
 */
export const fetchRecentNews = async (days: number = 7): Promise<NewsItem[]> => {
    try {
        const response = await axiosClient.get<NewsResponse[]>(`/news/recent?days=${days}`);

        return response.data.map(news => ({
            id: news.id.toString(),
            headline: news.title,
            timestamp: new Date(news.marketDate).toLocaleDateString(),
            isNew: false,
            assetId: news.assetId,
            sector: news.sector
        }));
    } catch (error) {
        console.error('❌ Failed to fetch recent news:', error);
        return [];
    }
};
