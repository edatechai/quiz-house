import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
    reducerPath: 'api',
    baseQuery: fetchBaseQuery({
        baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
        prepareHeaders: (headers) => {
            return headers;
        },
        credentials: 'include',
    }),
    endpoints: (builder) => ({}),
    tagTypes: ['QuizState', 'Leaderboard', 'OnlineUsers'],
});
