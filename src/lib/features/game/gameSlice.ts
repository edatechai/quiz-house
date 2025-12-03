import { apiSlice } from '../api/apiSlice';

export interface LeaderboardEntry {
    schoolId: string;
    schoolName: string;
    teamName: string;
    totalScore: number;
    roundsPlayed: number;
    lastSubmissionAt?: string;
    isOnline: boolean;
}

export interface LeaderboardResponse {
    data: {
        count: number;
        entries: LeaderboardEntry[];
    };
}

export interface QuizTimeResponse {
    data: {
        isActive: boolean;
        remainingTime: number;
        startTime: number | null;
        duration: number;
    };
}

export interface QuizStateResponse {
    data: {
        currentRound: number;
        currentQuestionIndex: number;
        currentQuestion: {
            id: string;
            question: string;
            questionType: string;
            options: Array<{
                id: string;
                label: string;
                text: string;
                correctness: number;
            }>;
        } | null;
        totalQuestionsInRound: number;
        isActive: boolean;
        roundStarted: boolean;
        questionTimeRemaining: number;
        roundComplete?: boolean;
    };
}

export interface SubmitAnswerResponse {
    message: string;
    data: {
        selectedOption: string;
        correctnessScore: number;
        allocatedTime: number;
        timeTaken: number;
        remainingTime: number;
        calculatedScore: number;
        formula: string;
        roundScore: number;
        totalScore: number;
        isCorrect: boolean;
    };
}

// AUTH-07: Online Users types
export interface OnlineUser {
    schoolId: string;
    schoolName: string;
    coordinatorEmail?: string;
    region?: string;
    lastActivity: number;
    currentScore: number;
    lastScore: number;
    isOnline: boolean;
    isAITeam?: boolean;
}

export interface OnlineUsersResponse {
    data: {
        count: number;
        users: OnlineUser[];
        threshold: number;
    };
}

export const gameSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getLeaderboard: builder.query<LeaderboardResponse['data'], number | void>({
            query: (limit = 100) => `/api/game/leaderboard?limit=${limit}`,
            transformResponse: (response: LeaderboardResponse) => response.data,
            providesTags: ['Leaderboard'],
        }),
        getQuizTime: builder.query<QuizTimeResponse['data'], void>({
            query: () => '/api/game/quiz-time',
            transformResponse: (response: QuizTimeResponse) => response.data,
        }),
        getQuizState: builder.query<QuizStateResponse['data'], void>({
            query: () => '/api/game/quiz-state',
            transformResponse: (response: QuizStateResponse) => response.data,
            providesTags: ['QuizState'],
        }),
        startRound: builder.mutation<void, number>({
            query: (roundIndex) => ({
                url: '/api/game/round/start',
                method: 'POST',
                body: { roundIndex },
            }),
            invalidatesTags: ['QuizState'],
        }),
        updateQuizState: builder.mutation<void, { roundIndex: number; questionIndex: number; questionId?: string }>({
            query: (body) => ({
                url: '/api/game/quiz-state',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['QuizState'],
        }),
        login: builder.mutation<void, void>({
            query: () => ({
                url: '/api/auth/qr-login',
                method: 'POST',
                body: {
                    type: 'school_login',
                    schoolId: 'admin',
                    schoolName: 'Admin',
                    coordinatorEmail: 'admin@edat.com',
                },
            }),
        }),
        resetQuiz: builder.mutation<void, void>({
            query: () => ({
                url: '/api/game/reset',
                method: 'POST',
            }),
            invalidatesTags: ['QuizState', 'Leaderboard'],
        }),
        submitAnswer: builder.mutation<SubmitAnswerResponse['data'], { schoolId: string; schoolName: string; selectedOptionId: string }>({
            query: (body) => ({
                url: '/api/game/answer',
                method: 'POST',
                body,
            }),
            transformResponse: (response: SubmitAnswerResponse) => response.data,
            invalidatesTags: ['Leaderboard'],
        }),
        // AUTH-07: Admin endpoints for session management
        getOnlineUsers: builder.query<OnlineUsersResponse['data'], void>({
            query: () => '/api/auth/admin/online-users',
            transformResponse: (response: OnlineUsersResponse) => response.data,
            providesTags: ['OnlineUsers'],
        }),
        forceLogout: builder.mutation<{ message: string }, string>({
            query: (schoolId) => ({
                url: `/api/auth/admin/force-logout/${schoolId}`,
                method: 'POST',
            }),
            invalidatesTags: ['OnlineUsers'],
        }),
    }),
});

export const {
    useGetLeaderboardQuery,
    useGetQuizTimeQuery,
    useGetQuizStateQuery,
    useStartRoundMutation,
    useUpdateQuizStateMutation,
    useLoginMutation,
    useResetQuizMutation,
    useSubmitAnswerMutation,
    useGetOnlineUsersQuery,
    useForceLogoutMutation,
} = gameSlice;
