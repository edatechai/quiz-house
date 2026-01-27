import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
    reducerPath: 'api',
    baseQuery: fetchBaseQuery({
        // use remote backend for production 
        //baseUrl: 'https://ai.edatech.ai/quiz',
        baseUrl: 'https://ai.edatech.ai/quiz/',
        prepareHeaders: (headers) => {
            return headers;
        },
        credentials: 'include',
    }),
    endpoints: (builder) => ({

        // getQuizState: builder.query({
        //     query: () => '/quiz-state',
        //     providesTags: ['QuizState'],
        // }),
        // getLeaderboard: builder.query({
        //     query: () => '/leaderboard',
        //     providesTags: ['Leaderboard'],
        // }),
        // getOnlineUsers: builder.query({
        //     query: () => '/online-users',
        //     providesTags: ['OnlineUsers'],
        // }),
        // getAnnouncement: builder.query({
        //     query: () => '/announcement',
        //     providesTags: ['Announcement'],
        // }),
    }),
    tagTypes: ['QuizState', 'Leaderboard', 'OnlineUsers', 'Announcement'],
});
