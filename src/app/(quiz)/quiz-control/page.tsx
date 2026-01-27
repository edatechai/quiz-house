'use client';

import { useState } from 'react';
import {
    useGetQuizStateQuery,
    useStartRoundMutation,
    useResetQuizMutation,
    useSystemWipeMutation,
    useLoginMutation,
    useUpdateQuizStateMutation,
    useGetOnlineUsersQuery,
    useForceLogoutMutation,
    useForceLogoutAllMutation,
    // LB-05: Announcement hooks (supports multiple)
    useGetAnnouncementQuery,
    usePublishAnnouncementMutation,
    useClearAnnouncementByIdMutation,
    useClearAllAnnouncementsMutation,
    useGetRoundSummaryQuery,
    useFinalizeRoundMutation,  // SUMM-04: Tier updates
    // SETTINGS: Settings hooks
    useGetSettingsQuery,
    useUpdateSettingsMutation,
    // QUESTIONS: Upload questions hook
    useUploadQuestionsMutation,
    // SUBMISSION: Submission status hook
    useGetSubmissionStatusQuery,
} from '@/lib/features/game/gameSlice';
import RoundSummaryView from '@/components/RoundSummaryView';
import Link from 'next/link';
import { useEffect } from 'react';

export default function QuizControl() {
    const [activeTab, setActiveTab] = useState<'control' | 'submissions' | 'announcements' | 'summaries' | 'settings' | 'questions'>('control');
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    // LB-05/LB-06: Announcement form state
    const [announcementMessage, setAnnouncementMessage] = useState('');
    const [announcementType, setAnnouncementType] = useState<'info' | 'warning' | 'urgent' | 'success'>('info');
    const [announcementDuration, setAnnouncementDuration] = useState(30);
    const [announcementPersistent, setAnnouncementPersistent] = useState(false); // LB-06: Non-dismissible flag





    const { data: quizState, isLoading: isStateLoading } = useGetQuizStateQuery(undefined, {
        pollingInterval: 5000,
    });
    const { data: onlineUsersData } = useGetOnlineUsersQuery(undefined, {
        pollingInterval: 3000,
    });
    const [startRound, { isLoading: isStartLoading }] = useStartRoundMutation();
    const [resetQuiz, { isLoading: isResetLoading }] = useResetQuizMutation();
    const [systemWipe, { isLoading: isWipeLoading }] = useSystemWipeMutation();
    const [login, { isLoading: isLoginLoading }] = useLoginMutation();
    const [updateQuizState, { isLoading: isUpdateLoading }] = useUpdateQuizStateMutation();
    const [forceLogout, { isLoading: isForceLogoutLoading }] = useForceLogoutMutation();
    const [forceLogoutAll, { isLoading: isForceLogoutAllLoading }] = useForceLogoutAllMutation();
    // LB-05: Announcement hooks (supports multiple)
    const { data: activeAnnouncements = [] } = useGetAnnouncementQuery(undefined, {
        pollingInterval: 5000,
    });
    const [publishAnnouncement, { isLoading: isPublishing }] = usePublishAnnouncementMutation();
    const [clearAnnouncementById, { isLoading: isClearingOne }] = useClearAnnouncementByIdMutation();
    const [clearAllAnnouncements, { isLoading: isClearingAll }] = useClearAllAnnouncementsMutation();
    // SUMM-04: Finalize round hook
    const [finalizeRound, { isLoading: isFinalizing }] = useFinalizeRoundMutation();
    // SETTINGS: Settings hooks
    const { data: settings, refetch: refetchSettings } = useGetSettingsQuery();
    const [updateSettings, { isLoading: isUpdatingSettings }] = useUpdateSettingsMutation();
    const [questionDurationInput, setQuestionDurationInput] = useState<number>(30);
    const [globalTimeLimitOverrideInput, setGlobalTimeLimitOverrideInput] = useState<number | null>(null);

    // QUESTIONS: Upload questions state
    const [uploadQuestions, { isLoading: isUploadingQuestions }] = useUploadQuestionsMutation();
    const [questionsFile, setQuestionsFile] = useState<File | null>(null);
    const [questionsData, setQuestionsData] = useState<{ metadata: any; questions: any[] } | null>(null);
    const [questionsError, setQuestionsError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [clearExisting, setClearExisting] = useState(true); // Default to true for override

    const loading = isStateLoading || isStartLoading || isResetLoading || isLoginLoading || isUpdateLoading;

    // Filter out AI teams from display
    const onlineUsers = onlineUsersData?.users?.filter(user => !user.isAITeam) || [];

    // SUBMISSION: Track submission status with round selector
    const [selectedSubmissionRound, setSelectedSubmissionRound] = useState<number | undefined>(undefined);
    const { data: submissionStatus } = useGetSubmissionStatusQuery(selectedSubmissionRound, {
        pollingInterval: activeTab === 'submissions' ? 3000 : 0, // Only poll when tab is active
    });

    // SETTINGS: Sync form state with fetched settings
    useEffect(() => {
        if (settings?.questionDuration) {
            setQuestionDurationInput(settings.questionDuration);
        }
        if (settings?.globalTimeLimitOverride !== undefined) {
            setGlobalTimeLimitOverrideInput(settings.globalTimeLimitOverride);
        }
    }, [settings]);

    // SETTINGS: Update settings handler
    const handleUpdateSettings = async () => {
        // Validate input values
        const durationValue = Number(questionDurationInput);
        const overrideValue = globalTimeLimitOverrideInput === null || globalTimeLimitOverrideInput === undefined
            ? null
            : Number(globalTimeLimitOverrideInput);

        console.log('Sending settings update with duration:', durationValue, 'override:', overrideValue);

        if (isNaN(durationValue) || durationValue < 5 || durationValue > 300) {
            alert('Question duration must be between 5 and 300 seconds');
            return;
        }

        if (overrideValue !== null && (isNaN(overrideValue) || overrideValue < 5 || overrideValue > 300)) {
            alert('Global time limit override must be between 5 and 300 seconds, or leave empty to disable');
            return;
        }

        try {
            await updateSettings({
                questionDuration: durationValue,
                globalTimeLimitOverride: overrideValue
            }).unwrap();
            setSuccessMessage('Settings updated successfully!');
            refetchSettings();
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to update settings:', err);
            alert('Failed to update settings');
        }
    };

    const handleStartRound = async (roundIndex: number) => {
        // Removed auto-login to prevent session race conditions. 
        // User should already be logged in to view this page.

        try {
            // 1. Start the round
            console.log(`[Admin] Starting Round ${roundIndex + 1} (roundIndex=${roundIndex})...`);
            await startRound(roundIndex).unwrap();
            console.log(`[Admin] Round ${roundIndex + 1} started successfully`);

            // Re-login to ensure session is valid for the next step
            // (In case startRound invalidated the session)
            console.log('Re-authenticating...');
            await login().unwrap();
            console.log('Re-authentication successful');

        } catch (err) {
            console.error('Failed to start round or re-authenticate:', err);
            alert('Failed to start round. Check console.');
            return;
        }

        try {
            // 2. Initialize questions for the round
            console.log(`[Admin] Waiting for server state to propagate for Round ${roundIndex + 1}...`);
            await new Promise(resolve => setTimeout(resolve, 1000));

            console.log(`[Admin] Initializing questions for Round ${roundIndex + 1}...`);
            await updateQuizState({
                roundIndex,
                questionIndex: 0,
                questionId: 'init' // Trigger fetch
            }).unwrap();
            console.log(`[Admin] Round ${roundIndex + 1} questions initialized successfully`);
        } catch (err: any) {
            console.error('Failed to initialize questions (updateQuizState):', err);

            // Try to extract meaningful error message
            let errorMessage = 'Unknown error';
            if (err?.data?.message) errorMessage = err.data.message;
            else if (err?.message) errorMessage = err.message;
            else if (err?.status) errorMessage = `Status ${err.status}`;
            else if (typeof err === 'string') errorMessage = err;
            else errorMessage = JSON.stringify(err);

            alert(`Round started, but failed to initialize questions: ${errorMessage}`);
        }
    };

    const handleReset = async () => {
        if (!confirm('Are you sure you want to reset all rounds? This will clear all progress.')) {
            return;
        }
        try {
            await login().unwrap();
            await resetQuiz().unwrap();
        } catch (err) {
            console.error('Failed to reset quiz:', err);
            alert('Failed to reset quiz');
        }
    };

    // NEW: System Wipe (Total Reset + Logout All)
    const handleSystemWipe = async () => {
        if (!confirm('🔥🔥🔥 DANGER: This will clear ALL quiz progress, scores, and FORCE LOGOUT all connected teams. This cannot be undone. Are you absolutely sure?')) {
            return;
        }
        try {
            await login().unwrap();
            const result = await systemWipe().unwrap();
            setSuccessMessage(`SYSTEM WIPE COMPLETE: ${result.loggedOutCount} teams logged out.`);
            setTimeout(() => setSuccessMessage(null), 5000);
        } catch (err) {
            console.error('Failed to wipe system:', err);
            alert('Failed to wipe system');
        }
    };

    // AUTH-07: Force logout a team
    const handleForceLogout = async (schoolId: string, schoolName: string) => {
        if (!confirm(`Are you sure you want to force logout "${schoolName}"? Their current session will be terminated immediately.`)) {
            return;
        }
        try {
            await forceLogout(schoolId).unwrap();
            setSuccessMessage(`Successfully logged out "${schoolName}"`);
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to force logout:', err);
            alert('Failed to force logout team');
        }
    };

    // NEW: Force logout ALL teams
    const handleForceLogoutAll = async () => {
        if (!confirm('Are you sure you want to force logout ALL connected teams? All active sessions will be terminated immediately.')) {
            return;
        }
        try {
            const result = await forceLogoutAll().unwrap();
            setSuccessMessage(`Successfully logged out ${result.data?.count || 0} team(s)`);
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to force logout all:', err);
            alert('Failed to force logout all teams');
        }
    };

    // LB-05/LB-06: Publish announcement handler
    const handlePublishAnnouncement = async () => {
        if (!announcementMessage.trim()) {
            alert('Please enter an announcement message');
            return;
        }
        try {
            await publishAnnouncement({
                message: announcementMessage.trim(),
                type: announcementType,
                durationSeconds: announcementDuration,
                persistent: announcementPersistent, // LB-06: Non-dismissible flag
            }).unwrap();
            setSuccessMessage('Announcement published successfully!');
            setAnnouncementMessage('');
            setAnnouncementPersistent(false); // Reset after publish
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to publish announcement:', err);
            alert('Failed to publish announcement');
        }
    };

    // LB-05: Clear specific announcement handler
    const handleClearAnnouncementById = async (id: string) => {
        try {
            await clearAnnouncementById(id).unwrap();
            setSuccessMessage('Announcement cleared');
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to clear announcement:', err);
            alert('Failed to clear announcement');
        }
    };

    // LB-05: Clear all announcements handler
    const handleClearAllAnnouncements = async () => {
        try {
            const result = await clearAllAnnouncements().unwrap();
            setSuccessMessage(`Cleared ${result.count || 0} announcement(s)`);
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            console.error('Failed to clear announcements:', err);
            alert('Failed to clear announcements');
        };
    };

    // SUMM-04: Finalize round handler
    const handleFinalizeRound = async (roundIndex: number) => {
        if (!confirm(`Finalize Round ${roundIndex + 1}? This will apply tier updates (promotions/demotions).`)) {
            return;
        }
        try {
            const result = await finalizeRound(roundIndex).unwrap();
            setSuccessMessage(`Round ${roundIndex + 1} finalized: ${result.data.promoted} promoted, ${result.data.demoted} demoted`);
            setTimeout(() => setSuccessMessage(null), 5000);
        } catch (err) {
            console.error('Failed to finalize round:', err);
            alert('Failed to finalize round');
        }
    };

    const rounds = [0, 1, 2, 3, 4]; // 5 rounds (0-indexed)

    // QUESTIONS: Handle file selection and parsing
    const handleFileSelect = async (file: File) => {
        setQuestionsError(null);
        setQuestionsFile(file);

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            // Validate structure
            if (!data.questions || !Array.isArray(data.questions)) {
                throw new Error('Invalid JSON structure: missing "questions" array');
            }

            if (data.questions.length === 0) {
                throw new Error('No questions found in the file');
            }

            setQuestionsData(data);
        } catch (err: any) {
            setQuestionsError(err.message || 'Failed to parse JSON file');
            setQuestionsFile(null);
            setQuestionsData(null);
        }
    };

    // QUESTIONS: Upload questions to backend
    const handleUploadQuestions = async () => {
        if (!questionsData) return;

        try {
            const result = await uploadQuestions({ ...questionsData, clearExisting }).unwrap();
            const deletedMsg = clearExisting && result.data?.deleted ? ` (${result.data.deleted} old questions removed)` : '';
            setSuccessMessage(`Successfully uploaded ${questionsData.questions.length} questions!${deletedMsg}`);
            setQuestionsFile(null);
            setQuestionsData(null);
            setTimeout(() => setSuccessMessage(null), 5000);
        } catch (err: any) {
            console.error('Failed to upload questions:', err);
            const errorMessage = err?.data?.message || err?.message || 'Failed to upload questions';
            setQuestionsError(errorMessage);
        }
    };

    // SUMM-01: Summary View State with real-time polling
    const [selectedSummaryRound, setSelectedSummaryRound] = useState(0);
    const { data: summaryData, isLoading: isSummaryLoading, error: summaryError } = useGetRoundSummaryQuery(selectedSummaryRound, {
        skip: activeTab !== 'summaries',
        pollingInterval: activeTab === 'summaries' ? 3000 : 0, // Poll every 3 seconds for real-time updates
    });

    return (
        <div className="w-full bg-gray-50 p-6 pb-12">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold mb-6 text-edat-primary">Quiz Round Control</h1>

                {/* Tab Navigation */}
                <div className="flex border-b border-gray-200 mb-6 bg-white rounded-t-lg px-4 pt-2 overflow-x-auto">
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'control'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('control')}
                    >
                        🎮 Game Control
                    </button>
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'submissions'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('submissions')}
                    >
                        📊 Submissions
                        {submissionStatus && (
                            <span className="ml-1 text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                                {submissionStatus.submittedCount}/{submissionStatus.totalUsers}
                            </span>
                        )}
                    </button>
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'announcements'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('announcements')}
                    >
                        📢 Announcements
                    </button>
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'summaries'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('summaries')}
                    >
                        📋 Round Summaries
                    </button>
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'settings'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('settings')}
                    >
                        ⚙️ Settings
                    </button>
                    <button
                        className={`py-3 px-6 font-semibold text-sm focus:outline-none transition-colors border-b-2 whitespace-nowrap ${activeTab === 'questions'
                            ? 'border-edat-primary text-edat-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        onClick={() => setActiveTab('questions')}
                    >
                        📝 Questions
                    </button>
                </div>

                {successMessage && (
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4 shadow-sm">
                        {successMessage}
                    </div>
                )}

                {/* Tab Content */}
                {activeTab === 'control' && (
                    <div className="space-y-6">
                        {/* Current Status */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-4">Current Status</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-gray-600">
                                        <strong>Current Round:</strong>{' '}
                                        {quizState?.currentRound !== undefined && quizState.currentRound >= 0
                                            ? `Round ${quizState.currentRound + 1}`
                                            : 'No round started'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-gray-600">
                                        <strong>Round Started:</strong>{' '}
                                        <span className={quizState?.roundStarted ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
                                            {quizState?.roundStarted ? 'Yes' : 'No'}
                                        </span>
                                    </p>
                                </div>
                                <div>
                                    <p className="text-gray-600">
                                        <strong>Quiz Active:</strong>{' '}
                                        <span className={quizState?.isActive ? 'text-green-600 font-bold' : 'text-gray-600'}>
                                            {quizState?.isActive ? 'Yes' : 'No'}
                                        </span>
                                    </p>
                                </div>
                                {quizState?.currentQuestion && (
                                    <div>
                                        <p className="text-gray-600">
                                            <strong>Current Question:</strong> {quizState.currentQuestionIndex + 1} /{' '}
                                            {quizState.totalQuestionsInRound}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Round Timer & Submission Status */}
                            {quizState?.roundStarted && (quizState?.roundTotalDuration ?? 0) > 0 && (
                                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                    <h3 className="font-semibold text-yellow-900 mb-2">
                                        🕐 Round {quizState.currentRound + 1} Progress
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-sm text-yellow-800">
                                                <strong>Round Time Remaining:</strong>{' '}
                                                <span className={`font-mono ${(quizState.roundTimeRemaining ?? 0) <= 30 ? 'text-red-600 font-bold' : ''}`}>
                                                    {Math.floor((quizState.roundTimeRemaining ?? 0) / 60)}:{((quizState.roundTimeRemaining ?? 0) % 60).toString().padStart(2, '0')}
                                                </span>
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-yellow-800">
                                                <strong>Submissions:</strong>{' '}
                                                {quizState.submittedCount ?? 0} / {onlineUsers.length} teams
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3 w-full bg-gray-200 rounded-full h-2.5">
                                        <div
                                            className="bg-green-600 h-2.5 rounded-full transition-all duration-300"
                                            style={{ width: `${onlineUsers.length > 0 ? ((quizState.submittedCount ?? 0) / onlineUsers.length) * 100 : 0}%` }}
                                        />
                                    </div>
                                    {(quizState.submittedCount ?? 0) === onlineUsers.length && onlineUsers.length > 0 && (
                                        <p className="mt-2 text-sm text-green-700 font-medium">✅ All teams have submitted!</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Round Controls */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-4">Start Rounds</h2>
                            <p className="text-sm text-gray-600 mb-4">
                                Click a button below to start the corresponding round. Players will not be able to proceed to the next round until you start it.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                {rounds.map((roundIndex) => {
                                    const isCurrentRound =
                                        quizState?.currentRound === roundIndex && quizState?.roundStarted;
                                    const isPastRound = quizState?.currentRound !== undefined &&
                                        quizState.currentRound > roundIndex;

                                    // Determine if this round can be started
                                    let canStartRound = false;
                                    if (roundIndex === 0) {
                                        // Round 1 can be started if no round is active
                                        canStartRound = quizState?.currentRound === -1 ||
                                            (quizState?.currentRound === 0 && !quizState?.roundStarted);
                                    } else {
                                        // Round N can ONLY be started if Round N-1 is completed
                                        // This enforces strict sequential progression
                                        const previousRoundIndex = roundIndex - 1;
                                        const currentRoundValue = quizState?.currentRound ?? -1;

                                        // Check if we're exactly on the previous round and it's completed
                                        if (currentRoundValue === previousRoundIndex) {
                                            // We're on the previous round, check if it's completed
                                            const totalQuestions = quizState?.totalQuestionsInRound || 5;
                                            const currentQuestionIndex = quizState?.currentQuestionIndex ?? -1;
                                            const isPreviousRoundActive = quizState?.roundStarted === true;

                                            // Round is completed if we're on or past the last question
                                            // AND we have at least some questions
                                            canStartRound = isPreviousRoundActive &&
                                                totalQuestions > 0 &&
                                                currentQuestionIndex >= totalQuestions - 1;
                                        }
                                        // If currentRound is less than previousRound, this round is NOT startable
                                        // (e.g., can't start Round 3 when we're still on Round 1)
                                    }

                                    const isDisabled = loading || isCurrentRound || !canStartRound;

                                    return (
                                        <div key={roundIndex} className="flex flex-col gap-2">
                                            <button
                                                onClick={() => handleStartRound(roundIndex)}
                                                disabled={isDisabled}
                                                className={`px-6 py-4 rounded-lg font-semibold transition-colors ${isCurrentRound
                                                    ? 'bg-green-500 text-white cursor-not-allowed'
                                                    : isPastRound
                                                        ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                                                        : isDisabled
                                                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                            : 'bg-edat-primary text-white hover:bg-blue-700'
                                                    }`}
                                            >
                                                {isCurrentRound
                                                    ? `Round ${roundIndex + 1} (Active)`
                                                    : isPastRound
                                                        ? `Round ${roundIndex + 1} (Completed)`
                                                        : `Start Round ${roundIndex + 1}`}
                                            </button>
                                            {isCurrentRound && (
                                                <div className="text-xs text-center text-green-600 font-medium">
                                                    Players can now play
                                                </div>
                                            )}
                                            {!isCurrentRound && !isPastRound && !canStartRound && roundIndex > 0 && (
                                                <div className="text-xs text-center text-orange-600 font-medium">
                                                    {quizState?.currentRound === roundIndex - 1 && quizState?.roundStarted
                                                        ? `Round ${roundIndex} in progress`
                                                        : `Complete Round ${roundIndex} first`}
                                                </div>
                                            )}
                                            {!isCurrentRound && !isPastRound && canStartRound && (
                                                <div className="text-xs text-center text-blue-600 font-medium">
                                                    Ready to start
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Instructions */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm text-blue-800">
                                <li>Start Round 1 to begin the quiz</li>
                                <li>Rounds must be started sequentially (1 → 2 → 3 → 4 → 5)</li>
                                <li>You cannot start Round N until Round N-1 is active</li>
                                <li>Players can only proceed to the next round after you start it</li>
                                <li>The active round is shown in green</li>
                                <li>Completed rounds are shown in gray</li>
                                <li>Disabled rounds show &quot;Complete Round X first&quot;</li>
                            </ul>
                        </div>

                        {/* Session Management */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold">Session Management</h2>
                                <button
                                    onClick={handleForceLogoutAll}
                                    disabled={isForceLogoutAllLoading || onlineUsers.length === 0}
                                    className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-md hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isForceLogoutAllLoading ? 'Logging out all...' : '🚪 Log Out All Teams'}
                                </button>
                            </div>
                            <p className="text-sm text-gray-600 mb-4">
                                View online teams and manage their sessions. Force logout will immediately terminate a team&apos;s session.
                            </p>

                            {onlineUsers.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    <p>No teams currently online</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="bg-gray-50 border-b">
                                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">School Name</th>
                                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">School ID</th>
                                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Region</th>
                                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Current Score</th>
                                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                                                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {onlineUsers.map((user, index) => (
                                                <tr
                                                    key={user.schoolId}
                                                    className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                                                >
                                                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                                        {user.schoolName}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-600">
                                                        {user.schoolId}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-600">
                                                        {user.region || '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-600">
                                                        {user.currentScore || 0}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                            <span className="w-2 h-2 mr-1.5 bg-green-500 rounded-full animate-pulse"></span>
                                                            Online
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <button
                                                            onClick={() => handleForceLogout(user.schoolId, user.schoolName)}
                                                            disabled={isForceLogoutLoading}
                                                            className="px-3 py-1.5 bg-red-500 text-white text-sm rounded-md hover:bg-red-600 disabled:bg-red-300 disabled:cursor-not-allowed transition-colors"
                                                        >
                                                            {isForceLogoutLoading ? 'Logging out...' : 'Force Logout'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <div className="mt-4 text-xs text-gray-500">
                                <p>• Teams are automatically logged out after 20 minutes of inactivity</p>
                                <p>• Force logout will immediately invalidate the team&apos;s session on their device</p>
                            </div>
                        </div>

                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <h3 className="font-semibold text-red-900 mb-2">Danger Zone:</h3>
                            <p className="text-sm text-red-700 mb-3">
                                Reset all rounds and clear all quiz progress. This action cannot be undone.
                            </p>
                            <div className="flex flex-wrap gap-4">
                                <button
                                    onClick={handleReset}
                                    disabled={loading || isResetLoading}
                                    className="px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 disabled:bg-orange-300 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isResetLoading ? 'Resetting...' : 'Reset All Rounds'}
                                </button>

                                <button
                                    onClick={handleSystemWipe}
                                    disabled={loading || isWipeLoading}
                                    className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isWipeLoading ? 'Wiping System...' : '🔥 Total System Wipe (Reset + Logout All)'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'submissions' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                            <h2 className="text-xl font-semibold text-black">📊 Team Submission Status</h2>

                            {/* Round Selector */}
                            <div className="flex bg-gray-100 rounded-lg p-1 overflow-x-auto">
                                {[0, 1, 2, 3, 4].map((idx) => {
                                    const viewingRound = submissionStatus?.viewingRound ?? submissionStatus?.currentRound ?? 0;
                                    const isSelected = selectedSubmissionRound === idx || (selectedSubmissionRound === undefined && viewingRound === idx);
                                    const isPastRound = idx < (submissionStatus?.currentRound ?? 0);
                                    const isCurrentRound = idx === (submissionStatus?.currentRound ?? 0);

                                    return (
                                        <button
                                            key={idx}
                                            onClick={() => setSelectedSubmissionRound(idx)}
                                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${isSelected
                                                ? 'bg-white text-edat-primary shadow'
                                                : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            Round {idx + 1}
                                            {isPastRound && <span className="text-[10px] bg-gray-200 px-1 rounded text-gray-500">Done</span>}
                                            {isCurrentRound && <span className="text-[10px] bg-green-100 px-1 rounded text-green-700">Now</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-6">
                            Track which schools have submitted their answers. Viewing Round {(submissionStatus?.viewingRound ?? 0) + 1}
                            {submissionStatus?.viewingRound !== submissionStatus?.currentRound && (
                                <span className="text-orange-600 ml-1">(past round)</span>
                            )}
                        </p>

                        {/* Summary Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                                <p className="text-2xl font-bold text-green-700">{submissionStatus?.submittedCount ?? 0}</p>
                                <p className="text-sm text-green-600">Submitted</p>
                            </div>
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                                <p className="text-2xl font-bold text-orange-700">{(submissionStatus?.totalUsers ?? 0) - (submissionStatus?.submittedCount ?? 0)}</p>
                                <p className="text-sm text-orange-600">Pending</p>
                            </div>
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                                <p className="text-2xl font-bold text-blue-700">{submissionStatus?.totalUsers ?? 0}</p>
                                <p className="text-sm text-blue-600">Total Teams</p>
                            </div>
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                                <p className="text-2xl font-bold text-gray-700">
                                    {submissionStatus?.totalUsers ? Math.round((submissionStatus.submittedCount / submissionStatus.totalUsers) * 100) : 0}%
                                </p>
                                <p className="text-sm text-gray-600">Complete</p>
                            </div>
                        </div>

                        {/* Progress bar */}
                        <div className="mb-6">
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                    className="bg-green-500 h-3 rounded-full transition-all duration-500"
                                    style={{ width: `${submissionStatus?.totalUsers ? (submissionStatus.submittedCount / submissionStatus.totalUsers) * 100 : 0}%` }}
                                />
                            </div>
                        </div>

                        {/* Two-column layout for submitted vs pending */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Submitted Teams */}
                            <div className="border border-green-200 rounded-lg bg-green-50">
                                <div className="p-4 border-b border-green-200 bg-green-100 rounded-t-lg">
                                    <h3 className="font-semibold text-green-800 flex items-center gap-2">
                                        ✅ Submitted ({submissionStatus?.users?.filter(u => u.hasSubmitted).length || 0})
                                    </h3>
                                </div>
                                <div className="p-4 max-h-96 overflow-y-auto">
                                    <div className="space-y-2">
                                        {submissionStatus?.users?.filter(u => u.hasSubmitted).map(user => (
                                            <div key={user.schoolId} className="flex items-center justify-between p-2 bg-white rounded border border-green-100">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">{user.schoolName}</p>
                                                    <p className="text-xs text-gray-500">{user.region || 'No region'}</p>
                                                </div>
                                                <div className="text-right ml-2">
                                                    <p className="text-sm font-semibold text-green-700">{user.answerCount} ans</p>
                                                    <p className="text-xs text-gray-400">{user.totalScore} pts</p>
                                                </div>
                                            </div>
                                        ))}
                                        {(!submissionStatus?.users || submissionStatus.users.filter(u => u.hasSubmitted).length === 0) && (
                                            <p className="text-center text-green-600 py-4 italic">No submissions yet</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Pending Teams */}
                            <div className="border border-orange-200 rounded-lg bg-orange-50">
                                <div className="p-4 border-b border-orange-200 bg-orange-100 rounded-t-lg">
                                    <h3 className="font-semibold text-orange-800 flex items-center gap-2">
                                        ⏳ Pending ({submissionStatus?.users?.filter(u => !u.hasSubmitted).length || 0})
                                    </h3>
                                </div>
                                <div className="p-4 max-h-96 overflow-y-auto">
                                    <div className="space-y-2">
                                        {submissionStatus?.users?.filter(u => !u.hasSubmitted).map(user => (
                                            <div key={user.schoolId} className="flex items-center justify-between p-2 bg-white rounded border border-orange-100">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">{user.schoolName}</p>
                                                    <p className="text-xs text-gray-500">{user.region || 'No region'}</p>
                                                </div>
                                                <div className="text-right ml-2">
                                                    <p className="text-xs text-gray-400">{user.totalScore} pts total</p>
                                                </div>
                                            </div>
                                        ))}
                                        {(!submissionStatus?.users || submissionStatus.users.filter(u => !u.hasSubmitted).length === 0) && (
                                            <p className="text-center text-orange-600 py-4 italic">All teams have submitted! 🎉</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'announcements' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4 text-black">📢 Broadcast Announcement</h2>
                        <p className="text-sm text-black mb-4">
                            Send announcements to all participant devices. Messages appear as banners on their screens.
                        </p>

                        {/* Active Announcements List */}
                        {activeAnnouncements.length > 0 && (
                            <div className="mb-4 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold uppercase text-black">
                                        Active Announcements ({activeAnnouncements.length}):
                                    </span>
                                    <button
                                        onClick={handleClearAllAnnouncements}
                                        disabled={isClearingAll}
                                        className="px-3 py-1 bg-red-500 text-white text-xs rounded-md hover:bg-red-600 disabled:bg-gray-300"
                                    >
                                        {isClearingAll ? 'Clearing...' : 'Clear All'}
                                    </button>
                                </div>
                                {activeAnnouncements.map((announcement) => (
                                    <div
                                        key={announcement.id}
                                        className={`p-3 rounded-lg flex items-center justify-between ${announcement.type === 'warning' ? 'bg-yellow-100 border border-yellow-400' :
                                            announcement.type === 'urgent' ? 'bg-red-100 border border-red-400' :
                                                announcement.type === 'success' ? 'bg-green-100 border border-green-400' :
                                                    'bg-blue-100 border border-blue-400'
                                            }`}
                                    >
                                        <div className="flex items-center gap-2 flex-1">
                                            {announcement.persistent && (
                                                <span className="text-xs bg-gray-800 text-white px-1.5 py-0.5 rounded" title="Non-dismissible">🔒</span>
                                            )}
                                            <p className="font-medium text-gray-900">{announcement.message}</p>
                                        </div>
                                        <button
                                            onClick={() => handleClearAnnouncementById(announcement.id)}
                                            disabled={isClearingOne}
                                            className="ml-3 px-3 py-1 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700 disabled:bg-gray-300"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Announcement Form */}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-black mb-1">Message</label>
                                <textarea
                                    value={announcementMessage}
                                    onChange={(e) => setAnnouncementMessage(e.target.value)}
                                    placeholder="Enter your announcement message..."
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-edat-primary focus:border-edat-primary placeholder:text-black text-black"
                                    rows={2}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-black mb-1">Type</label>
                                    <select
                                        value={announcementType}
                                        onChange={(e) => setAnnouncementType(e.target.value as 'info' | 'warning' | 'urgent' | 'success')}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-edat-primary text-black"
                                    >
                                        <option value="info">ℹ️ Info (Blue)</option>
                                        <option value="success">✅ Success (Green)</option>
                                        <option value="warning">⚠️ Warning (Yellow)</option>
                                        <option value="urgent">🚨 Urgent (Red)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-black mb-1">Duration (seconds)</label>
                                    <input
                                        type="number"
                                        value={announcementDuration}
                                        onChange={(e) => setAnnouncementDuration(Number(e.target.value))}
                                        min={10}
                                        max={300}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-edat-primary text-black"
                                    />
                                </div>
                            </div>

                            {/* LB-06: Persistent checkbox */}
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="announcementPersistent"
                                    checked={announcementPersistent}
                                    onChange={(e) => setAnnouncementPersistent(e.target.checked)}
                                    className="w-4 h-4 text-edat-primary border-gray-300 rounded focus:ring-edat-primary"
                                />
                                <label htmlFor="announcementPersistent" className="text-sm text-black">
                                    🔒 <strong>Persistent</strong> - Users cannot dismiss this announcement (only Quiz Master can clear it)
                                </label>
                            </div>

                            <button
                                onClick={handlePublishAnnouncement}
                                disabled={isPublishing || !announcementMessage.trim()}
                                className="w-full px-6 py-3 bg-edat-primary text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                            >
                                {isPublishing ? 'Publishing...' : '📢 Publish Announcement'}
                            </button>
                        </div>
                    </div>
                )}

                {activeTab === 'summaries' && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-6 flex flex-col md:flex-row justify-between items-start md:items-center text-black gap-4">
                                📋 Round Summaries
                                <div className="flex bg-gray-100 rounded-lg p-1 overflow-x-auto max-w-full">
                                    {rounds.map((idx) => {
                                        // Determine status
                                        const currentRound = quizState?.currentRound ?? -1;
                                        const isCompleted = idx < currentRound;
                                        const isActive = idx === currentRound;

                                        return (
                                            <button
                                                key={idx}
                                                onClick={() => setSelectedSummaryRound(idx)}
                                                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${selectedSummaryRound === idx
                                                    ? 'bg-white text-edat-primary shadow'
                                                    : 'text-gray-500 hover:text-gray-700'
                                                    }`}
                                            >
                                                Round {idx + 1}
                                                {isCompleted && <span className="text-[10px] bg-gray-200 px-1.5 rounded text-gray-600">Done</span>}
                                                {isActive && <span className="text-[10px] bg-green-100 px-1.5 rounded text-green-700">Active</span>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </h2>
                            <p className="text-sm text-gray-600 mb-6">
                                View the summary for any round. Summaries for completed rounds show the final results.
                                Active rounds show real-time scores.
                            </p>

                            <div className="border rounded-xl bg-gray-50/50 p-4">
                                <RoundSummaryView
                                    data={summaryData}
                                    roundNum={selectedSummaryRound + 1}
                                    loading={isSummaryLoading}
                                    error={summaryError ? 'Failed to load summary' : null}
                                />
                            </div>

                            {/* SUMM-04: Finalize Round Button */}
                            <div className="mt-6 flex flex-col md:flex-row gap-4 items-center justify-between border-t pt-6">
                                <div className="text-sm text-gray-600">
                                    <strong>Finalize Round:</strong> Apply tier updates (promote top 3, demote bottom 3)
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => handleFinalizeRound(selectedSummaryRound)}
                                        disabled={isFinalizing}
                                        className="px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isFinalizing ? 'Finalizing...' : `Finalize Round ${selectedSummaryRound + 1}`}
                                    </button>
                                    <Link
                                        href="/final-standings"
                                        className="px-4 py-2 bg-edat-primary text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                                    >
                                        🏆 View Final Standings
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4 text-black">⚙️ Quiz Settings</h2>
                        <p className="text-sm text-gray-600 mb-6">
                            Configure quiz parameters. Changes take effect immediately for the next question.
                        </p>

                        <div className="space-y-6">
                            {/* Question Duration */}
                            <div className="border rounded-lg p-4 bg-gray-50">
                                <label className="block text-sm font-medium text-gray-900 mb-2">
                                    Question Duration (seconds)
                                </label>
                                <p className="text-xs text-gray-500 mb-3">
                                    How long participants have to answer each question. Valid range: 5-300 seconds.
                                </p>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="number"
                                        value={questionDurationInput}
                                        onChange={(e) => setQuestionDurationInput(Number(e.target.value))}
                                        min={5}
                                        max={300}
                                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-edat-primary text-black"
                                    />
                                    <span className="text-sm text-gray-600">
                                        Current: <strong>{settings?.questionDuration || 30}</strong> seconds
                                    </span>
                                </div>
                            </div>

                            {/* Global Time Limit Override */}
                            <div className="border rounded-lg p-4 bg-gray-50">
                                <label className="block text-sm font-medium text-gray-900 mb-2">
                                    Global Time Limit Override (seconds)
                                </label>
                                <p className="text-xs text-gray-500 mb-3">
                                    Override time limit for ALL questions. Leave empty to use each question's individual timeLimit. Valid range: 5-300 seconds.
                                </p>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="number"
                                        value={globalTimeLimitOverrideInput === null ? '' : globalTimeLimitOverrideInput}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setGlobalTimeLimitOverrideInput(value === '' ? null : Number(value));
                                        }}
                                        placeholder="Leave empty to disable"
                                        min={5}
                                        max={300}
                                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-edat-primary text-black"
                                    />
                                    <span className="text-sm text-gray-600">
                                        Current: <strong>{settings?.globalTimeLimitOverride ? `${settings.globalTimeLimitOverride}s (override active)` : 'Disabled (using question timeLimit)'}</strong>
                                    </span>
                                </div>
                            </div>

                            {/* Save Button */}
                            <button
                                onClick={handleUpdateSettings}
                                disabled={isUpdatingSettings}
                                className="px-6 py-3 bg-edat-primary text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                            >
                                {isUpdatingSettings ? 'Saving...' : '💾 Save Settings'}
                            </button>
                        </div>
                    </div>
                )}

                {activeTab === 'questions' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4 text-black">📝 Upload Quiz Questions</h2>
                        <p className="text-sm text-gray-600 mb-6">
                            Upload a JSON file containing quiz questions. The file should include metadata and an array of questions.
                        </p>

                        {/* File Upload Area */}
                        <div
                            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${isDragging
                                ? 'border-edat-primary bg-blue-50'
                                : questionsFile
                                    ? 'border-green-400 bg-green-50'
                                    : 'border-gray-300 hover:border-gray-400'
                                }`}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const file = e.dataTransfer.files[0];
                                if (file && file.type === 'application/json') {
                                    handleFileSelect(file);
                                } else {
                                    setQuestionsError('Please upload a valid JSON file');
                                }
                            }}
                        >
                            {questionsFile ? (
                                <div className="space-y-2">
                                    <div className="text-green-600 text-4xl">✅</div>
                                    <p className="font-medium text-gray-900">{questionsFile.name}</p>
                                    <p className="text-sm text-gray-500">
                                        {(questionsFile.size / 1024).toFixed(2)} KB
                                    </p>
                                    <button
                                        onClick={() => {
                                            setQuestionsFile(null);
                                            setQuestionsData(null);
                                            setQuestionsError(null);
                                        }}
                                        className="text-sm text-red-600 hover:text-red-700 underline"
                                    >
                                        Remove file
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="text-gray-400 text-4xl">📁</div>
                                    <p className="font-medium text-gray-700">
                                        Drag and drop your JSON file here
                                    </p>
                                    <p className="text-sm text-gray-500">or</p>
                                    <label className="inline-block px-4 py-2 bg-edat-primary text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
                                        Browse Files
                                        <input
                                            type="file"
                                            accept=".json,application/json"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleFileSelect(file);
                                            }}
                                        />
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Error Message */}
                        {questionsError && (
                            <div className="mt-4 p-3 bg-red-100 border border-red-400 rounded-lg text-red-700">
                                ❌ {questionsError}
                            </div>
                        )}

                        {/* Preview Section */}
                        {questionsData && (
                            <div className="mt-6 space-y-4">
                                {/* Metadata */}
                                <div className="bg-gray-50 rounded-lg p-4 border">
                                    <h3 className="font-semibold text-gray-900 mb-3">📊 Metadata</h3>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <div className="bg-white p-3 rounded-lg border">
                                            <p className="text-gray-500">Title</p>
                                            <p className="font-medium text-gray-900">
                                                {questionsData.metadata?.title || 'N/A'}
                                            </p>
                                        </div>
                                        <div className="bg-white p-3 rounded-lg border">
                                            <p className="text-gray-500">Total Questions</p>
                                            <p className="font-bold text-2xl text-edat-primary">
                                                {questionsData.questions?.length || 0}
                                            </p>
                                        </div>
                                        {questionsData.metadata?.categories && (
                                            <>
                                                {Object.entries(questionsData.metadata.categories).map(([key, value]) => (
                                                    <div key={key} className="bg-white p-3 rounded-lg border">
                                                        <p className="text-gray-500 text-xs capitalize">
                                                            {key.replace(/_/g, ' ')}
                                                        </p>
                                                        <p className="font-semibold text-gray-900">{String(value)}</p>
                                                    </div>
                                                ))}
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Questions Preview */}
                                <div className="bg-gray-50 rounded-lg p-4 border">
                                    <h3 className="font-semibold text-gray-900 mb-3">
                                        📋 Questions Preview (First 5)
                                    </h3>
                                    <div className="space-y-3 max-h-80 overflow-y-auto">
                                        {questionsData.questions?.slice(0, 5).map((q, idx) => (
                                            <div key={q.id || idx} className="bg-white p-3 rounded-lg border">
                                                <div className="flex items-start gap-2">
                                                    <span className="bg-edat-primary text-white text-xs px-2 py-1 rounded font-mono">
                                                        {q.id || `Q${idx + 1}`}
                                                    </span>
                                                    <span className="bg-gray-200 text-gray-700 text-xs px-2 py-1 rounded capitalize">
                                                        {q.type?.replace(/_/g, ' ') || 'Unknown'}
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-gray-900 font-medium line-clamp-2">
                                                    {q.question}
                                                </p>
                                                <div className="mt-2 flex flex-wrap gap-2">
                                                    {q.options?.map((opt: any) => (
                                                        <span
                                                            key={opt.letter}
                                                            className={`text-xs px-2 py-1 rounded ${opt.score === 10
                                                                ? 'bg-green-100 text-green-700'
                                                                : 'bg-gray-100 text-gray-600'
                                                                }`}
                                                        >
                                                            {opt.letter}: {opt.text?.substring(0, 30)}
                                                            {opt.text?.length > 30 ? '...' : ''}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                        {questionsData.questions?.length > 5 && (
                                            <p className="text-center text-sm text-gray-500 py-2">
                                                ... and {questionsData.questions.length - 5} more questions
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Override Checkbox */}
                                <label className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={clearExisting}
                                        onChange={(e) => setClearExisting(e.target.checked)}
                                        className="w-5 h-5 text-yellow-600 rounded focus:ring-yellow-500"
                                    />
                                    <div>
                                        <span className="font-medium text-gray-900">⚠️ Override all existing questions</span>
                                        <p className="text-xs text-gray-500">
                                            {clearExisting
                                                ? 'All existing questions will be deleted before uploading new ones'
                                                : 'New questions will be added/updated alongside existing ones'}
                                        </p>
                                    </div>
                                </label>

                                {/* Upload Button */}
                                <button
                                    onClick={handleUploadQuestions}
                                    disabled={isUploadingQuestions}
                                    className="w-full px-6 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-lg"
                                >
                                    {isUploadingQuestions ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <span className="animate-spin">⏳</span> Uploading...
                                        </span>
                                    ) : (
                                        `📤 Upload ${questionsData.questions?.length || 0} Questions`
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
