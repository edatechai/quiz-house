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
        // Batch submission tracking
        roundStartTime?: number | null;
        roundTotalDuration?: number;
        roundTimeRemaining?: number;
        submittedCount?: number;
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
        getRoundQuestions: builder.query<Array<{
            id: string;
            question: string;
            questionType: string;
            options: Array<{
                id: string;
                label: string;
                text: string;
                correctness: number;
            }>;
            timeLimit: number;
            llm_response: string | null;
            llm_rationale: string | null;
            llm_correctness: number | null;
            llm_response_time: number | null;
            llm_score: number | null;
        }>, number>({
            query: (roundIndex) => `/api/game/questions?round=${roundIndex}&limit=5`,
            transformResponse: (response: { data: { questions: any[] } }) => response.data.questions,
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
        forceLogoutAll: builder.mutation<{ message: string; data: { count: number } }, void>({
            query: () => ({
                url: '/api/auth/admin/force-logout-all',
                method: 'POST',
            }),
            invalidatesTags: ['OnlineUsers'],
        }),
        systemWipe: builder.mutation<{ message: string; loggedOutCount: number }, void>({
            query: () => ({
                url: '/api/game/system-wipe',
                method: 'POST',
            }),
            invalidatesTags: ['QuizState', 'Leaderboard', 'OnlineUsers'],
        }),
        // LB-05/LB-06: Announcement endpoints (supports multiple, with persistence)
        getAnnouncement: builder.query<Array<{
            id: string;
            message: string;
            type: string;
            timestamp: number;
            expiresAt: number;
            persistent?: boolean; // LB-06: Non-dismissible flag
        }>, void>({
            query: () => '/api/game/announcement',
            transformResponse: (response: { data: any }) => response.data ?? [],
            providesTags: ['Announcement'],
        }),
        publishAnnouncement: builder.mutation<{ message: string; data: any }, { message: string; type?: string; durationSeconds?: number; persistent?: boolean }>({
            query: (body) => ({
                url: '/api/game/announcement',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Announcement'],
        }),
        clearAnnouncementById: builder.mutation<{ message: string; success?: boolean }, string>({
            query: (id) => ({
                url: `/api/game/announcement?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Announcement'],
        }),
        clearAllAnnouncements: builder.mutation<{ message: string; count?: number }, void>({
            query: () => ({
                url: '/api/game/announcement',
                method: 'DELETE',
            }),
            invalidatesTags: ['Announcement'],
        }),
        // SUMM-01: Round Summary endpoint
        getRoundSummary: builder.query<any, number>({
            query: (roundIndex) => `/api/game/summary/${roundIndex}`,
            transformResponse: (response: { data: any }) => response.data,
        }),
        // SUMM-04: Finalize round (apply tier updates)
        finalizeRound: builder.mutation<{ message: string; data: any }, number>({
            query: (roundIndex) => ({
                url: '/api/game/round/finalize',
                method: 'POST',
                body: { roundIndex },
            }),
            invalidatesTags: ['Leaderboard'],
        }),
        // SUMM-05: Get final standings
        getFinalStandings: builder.query<any, void>({
            query: () => '/api/game/final-standings',
            transformResponse: (response: { data: any }) => response.data,
            providesTags: ['Leaderboard'],
        }),
        // SETTINGS: Get quiz settings
        getSettings: builder.query<{ questionDuration: number; globalTimeLimitOverride: number | null }, void>({
            query: () => '/api/game/settings',
            transformResponse: (response: { data: { questionDuration: number; globalTimeLimitOverride: number | null } }) => response.data,
        }),
        // SETTINGS: Update quiz settings
        updateSettings: builder.mutation<{ questionDuration: number; globalTimeLimitOverride: number | null }, { questionDuration: number; globalTimeLimitOverride?: number | null }>({
            query: (body) => ({
                url: '/api/game/settings',
                method: 'POST',
                body,
            }),
            transformResponse: (response: { data: { questionDuration: number; globalTimeLimitOverride: number | null } }) => response.data,
        }),
        // QUESTIONS: Upload quiz questions
        uploadQuestions: builder.mutation<{ message: string; data: { count: number; deleted?: number } }, { metadata: any; questions: any[]; clearExisting?: boolean }>({
            query: (body) => ({
                url: '/api/game/questions',
                method: 'POST',
                body,
            }),
        }),
        // SUBMISSION: Get submission status for all teams
        getSubmissionStatus: builder.query<{
            currentRound: number;
            viewingRound: number;
            roundStarted: boolean;
            submittedCount: number;
            totalUsers: number;
            users: Array<{
                schoolId: string;
                schoolName: string;
                region: string | null;
                totalScore: number;
                hasSubmitted: boolean;
                submittedAt: number | null;
                answerCount: number;
            }>;
        }, number | void>({
            query: (round) => round !== undefined ? `/api/game/submission-status?round=${round}` : '/api/game/submission-status',
            transformResponse: (response: { data: any }) => response.data,
        }),
    }),
});

export const {
    useGetLeaderboardQuery,
    useGetQuizTimeQuery,
    useGetRoundQuestionsQuery,
    useGetQuizStateQuery,
    useStartRoundMutation,
    useUpdateQuizStateMutation,
    useLoginMutation,
    useResetQuizMutation,
    useSystemWipeMutation,
    useSubmitAnswerMutation,
    useGetOnlineUsersQuery,
    useForceLogoutMutation,
    useForceLogoutAllMutation,
    // LB-05: Announcement hooks (supports multiple)
    useGetAnnouncementQuery,
    usePublishAnnouncementMutation,
    useClearAnnouncementByIdMutation,
    useClearAllAnnouncementsMutation,
    useGetRoundSummaryQuery,
    // SUMM-04/05: Summary hooks
    useFinalizeRoundMutation,
    useGetFinalStandingsQuery,
    // SETTINGS: Settings hooks
    useGetSettingsQuery,
    useUpdateSettingsMutation,
    // QUESTIONS: Upload questions hook
    useUploadQuestionsMutation,
    // SUBMISSION: Submission status hook
    useGetSubmissionStatusQuery,
} = gameSlice;
