'use client';

import { useState } from 'react';
import {
    useGetQuizStateQuery,
    useStartRoundMutation,
    useResetQuizMutation,
    useLoginMutation,
    useUpdateQuizStateMutation,
    useGetOnlineUsersQuery,
    useForceLogoutMutation,
} from '@/lib/features/game/gameSlice';

export default function QuizControl() {
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    
    const { data: quizState, isLoading: isStateLoading } = useGetQuizStateQuery(undefined, {
        pollingInterval: 5000,
    });
    const { data: onlineUsersData } = useGetOnlineUsersQuery(undefined, {
        pollingInterval: 3000,
    });
    const [startRound, { isLoading: isStartLoading }] = useStartRoundMutation();
    const [resetQuiz, { isLoading: isResetLoading }] = useResetQuizMutation();
    const [login, { isLoading: isLoginLoading }] = useLoginMutation();
    const [updateQuizState, { isLoading: isUpdateLoading }] = useUpdateQuizStateMutation();
    const [forceLogout, { isLoading: isForceLogoutLoading }] = useForceLogoutMutation();

    const loading = isStateLoading || isStartLoading || isResetLoading || isLoginLoading || isUpdateLoading;
    
    // Filter out AI teams from display
    const onlineUsers = onlineUsersData?.users?.filter(user => !user.isAITeam) || [];

    const handleStartRound = async (roundIndex: number) => {
        try {
            // 1. Auto-login as admin (seamless)
            await login().unwrap();

            // 2. Start the round
            await startRound(roundIndex).unwrap();

            // 3. Initialize questions for the round
            await updateQuizState({
                roundIndex,
                questionIndex: 0,
                questionId: 'init' // Trigger fetch
            }).unwrap();

        } catch (err) {
            console.error('Failed to start round. Error details:', JSON.stringify(err, null, 2));
            if (err && typeof err === 'object' && 'data' in err) {
                console.error('Server error message:', (err as any).data);
            }
            alert('Failed to start round. Check console for details.');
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

    const rounds = [0, 1, 2, 3, 4]; // 5 rounds (0-indexed)

    return (
        <div className="w-full bg-gray-50 p-6 pb-12">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold mb-6 text-edat-primary">Quiz Round Control</h1>

                {successMessage && (
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                        {successMessage}
                    </div>
                )}

                {/* Current Status */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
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
                </div>

                {/* Round Controls */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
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
                                // Round N can be started if:
                                // 1. Current round is already past this round (currentRound >= roundIndex)
                                // 2. OR current round is exactly the previous round and it's completed
                                const previousRoundIndex = roundIndex - 1;
                                const currentRoundValue = quizState?.currentRound ?? -1;

                                // If we're already on or past this round, it can be started
                                if (currentRoundValue >= roundIndex) {
                                    canStartRound = true;
                                } else if (currentRoundValue === previousRoundIndex) {
                                    // We're on the previous round, check if it's completed
                                    const totalQuestions = quizState?.totalQuestionsInRound || 5;
                                    const currentQuestionIndex = quizState?.currentQuestionIndex ?? -1;
                                    const isPreviousRoundActive = quizState?.roundStarted === true;

                                    // Round is completed if we're on or past the last question
                                    canStartRound = isPreviousRoundActive &&
                                        currentQuestionIndex >= totalQuestions - 1;
                                }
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
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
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

                {/* AUTH-07: Session Management */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                    <h2 className="text-xl font-semibold mb-4">Session Management</h2>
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

                {/* Reset Button */}
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-6">
                    <h3 className="font-semibold text-red-900 mb-2">Danger Zone:</h3>
                    <p className="text-sm text-red-700 mb-3">
                        Reset all rounds and clear all quiz progress. This action cannot be undone.
                    </p>
                    <button
                        onClick={handleReset}
                        disabled={loading}
                        className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed transition-colors"
                    >
                        {loading ? 'Resetting...' : 'Reset All Rounds'}
                    </button>
                </div>
            </div>
        </div>
    );
}
