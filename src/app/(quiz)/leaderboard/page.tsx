'use client';

import LeaderboardTable from '@/components/LeaderboardTable';
import { useGetLeaderboardQuery, useGetQuizTimeQuery, useGetRoundQuestionsQuery, useGetQuizStateQuery } from '@/lib/features/game/gameSlice';
import Link from 'next/link';
import { useState } from 'react';
import { Brain } from 'lucide-react';
import LLMRationaleModal from '@/components/LLMRationaleModal';

export default function LeaderBoard() {
    const { data: leaderboardData, isLoading } = useGetLeaderboardQuery(10, {
        pollingInterval: 5000,
    });

    const { data: quizTimeData } = useGetQuizTimeQuery(undefined, {
        pollingInterval: 5000,
    });

    // State for LLM Rationale Modal
    const [isRationaleModalOpen, setIsRationaleModalOpen] = useState(false);
    const [selectedRound, setSelectedRound] = useState(0);

    // Fetch questions for the selected round when modal is open
    const { data: roundQuestions, isFetching: isQuestionsLoading } = useGetRoundQuestionsQuery(selectedRound, {
        skip: !isRationaleModalOpen
    });

    const { data: quizState } = useGetQuizStateQuery(undefined, {
        pollingInterval: 5000,
    });

    // Determine which rounds have been run (are accessible)
    // If roundStarted is true, currentRound is accessible
    // If roundStarted is false but currentRound > 0, previous rounds are accessible
    // If currentRound is -1 (inactive), show all rounds (assuming game finished) or none?
    // User said "for now there is no round yet so nothing should be there".
    // Safe bet: show up to currentRound if roundStarted, or currentRound - 1 if not.
    // If inactive (-1), and we have leaderboard data, maybe we show nothing until started?
    // Actually, usually inactive means "Waiting to start" OR "Finished".
    // But "no round yet" implies start.

    // Let's rely on: if currentRound == -1, max = -1 (none).
    // If currentRound >= 0, max = currentRound.
    // However, if we just started the app, currentRound might be -1.
    // If the game finished, we typically want to see everything.
    // But based on user request: "no round yet so nothing should be there".

    const maxAccessibleRound = quizState?.currentRound ?? -1;
    const hasAnyRoundRun = maxAccessibleRound >= 0 && (quizState?.roundStarted || maxAccessibleRound > 0);

    const topScore = leaderboardData?.entries?.[0]?.totalScore || 10893;

    // Calculate time from quiz time data
    const formatTime = () => {
        if (!quizTimeData?.isActive || !quizTimeData?.remainingTime) {
            return '00:00:00';
        }

        const remainingMs = quizTimeData.remainingTime;
        const totalSeconds = Math.floor(remainingMs / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const centiseconds = Math.floor((remainingMs % 1000) / 10);

        const mins = String(minutes).padStart(2, '0');
        const secs = String(seconds).padStart(2, '0');
        const centis = String(centiseconds).padStart(2, '0');
        return `${mins}:${secs}:${centis}`;
    };

    return (
        <div className="fixed inset-0 w-screen h-screen bg-white overflow-hidden">
            <div className="w-full h-full max-w-[1920px] mx-auto px-4 lg:px-8 py-2 lg:py-3 flex flex-col">
                {/* Header Section - Ultra Compact */}
                <header className="text-center mb-2 flex-shrink-0">
                    <div className="mb-0.5">
                        <h1 className="text-2xl lg:text-3xl xl:text-4xl font-changa-one text-edat-primary leading-tight">
                            Edat Quiz
                        </h1>
                        <p className="text-sm lg:text-base text-edat-dark/70 font-segoe font-semibold">
                            Quiz Challenge Competition
                        </p>
                    </div>
                    <h2 className="text-base lg:text-lg xl:text-xl text-edat-dark font-segoe font-bold">
                        Edat Quiz Challenge 2026 - Live Leader Board
                    </h2>
                </header>

                {/* Stats Section - Ultra Compact */}
                <div className="mb-2 flex flex-col lg:flex-row gap-2 flex-shrink-0">
                    {/* Top 10 Section */}
                    <div className="flex items-center justify-between bg-white border-2 border-edat-primary rounded-lg px-3 py-1.5 lg:px-4 lg:py-2 shadow-sm">
                        <span className="text-edat-primary font-sf-pro text-lg lg:text-xl font-bold">
                            Top 10
                        </span>
                        <div className="flex items-center gap-2">
                            <div className="w-px h-5 bg-gray-300"></div>
                            <div className="bg-edat-primary text-white rounded-full px-3 lg:px-4 py-1 lg:py-1.5 font-sf-pro font-bold text-base lg:text-lg shadow-sm tabular-nums">
                                {formatTime()}
                            </div>
                        </div>
                    </div>

                    {/* Machine Benchmark Section */}
                    <div className="flex-1 bg-edat-primary text-white rounded-lg px-3 lg:px-6 py-1.5 lg:py-2 shadow-sm flex items-center justify-between">
                        <p className="font-sf-pro text-sm lg:text-base font-bold uppercase tracking-wide">
                            Machine Benchmark
                        </p>
                        <p className="font-sf-pro text-2xl lg:text-3xl xl:text-4xl font-black">
                            {topScore} <span className="text-sm lg:text-base font-bold">pts</span>
                        </p>
                    </div>



                    {/* Navigation to Quiz */}
                    <Link
                        href="/quiz/round-1/question/1"
                        className="bg-green-600 hover:bg-green-700 text-white rounded-lg px-4 lg:px-6 py-1.5 lg:py-2 shadow-sm flex items-center justify-center font-sf-pro font-bold text-sm lg:text-base transition-colors"
                    >
                        View Quiz
                    </Link>

                    {/* Navigation to Quiz Control */}
                    <Link
                        href="/quiz-control"
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 lg:px-6 py-1.5 lg:py-2 shadow-sm flex items-center justify-center font-sf-pro font-bold text-sm lg:text-base transition-colors"
                    >
                        Control Rounds
                    </Link>
                </div>

                {/* Table Section - Takes remaining space, no scroll */}
                <div className="flex-1 min-h-0 overflow-hidden">
                    <LeaderboardTable
                        data={leaderboardData?.entries || []}
                        isLoading={isLoading}
                        actions={
                            maxAccessibleRound >= 0 ? (
                                <div className="bg-edat-primary rounded-lg px-3 py-2 shadow-md flex items-center justify-between gap-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                                        <p className="font-sf-pro text-white font-bold text-sm lg:text-base">
                                            Latest AI Insights Available
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {/* Round Selector for Rationale */}
                                        <div className="flex bg-white/10 rounded-lg p-1 backdrop-blur-sm">
                                            {[0, 1, 2, 3, 4]
                                                .filter(r => r <= maxAccessibleRound)
                                                .map((r) => (
                                                    <button
                                                        key={r}
                                                        onClick={() => {
                                                            setSelectedRound(r);
                                                            setIsRationaleModalOpen(true);
                                                        }}
                                                        className={`px-3 py-0.5 rounded-md text-sm font-bold transition-all ${selectedRound === r && isRationaleModalOpen
                                                            ? 'bg-white text-edat-primary shadow-sm'
                                                            : 'text-white/70 hover:bg-white/20 hover:text-white'
                                                            }`}
                                                    >
                                                        R{r + 1}
                                                    </button>
                                                ))}
                                        </div>

                                        <button
                                            onClick={() => {
                                                if (selectedRound > maxAccessibleRound) {
                                                    setSelectedRound(maxAccessibleRound);
                                                }
                                                setIsRationaleModalOpen(true);
                                            }}
                                            className="bg-white hover:bg-gray-100 text-edat-primary rounded-lg px-4 py-1.5 shadow-sm flex items-center gap-2 font-sf-pro font-bold text-sm transition-colors"
                                        >
                                            <Brain className="w-4 h-4" />
                                            View Analysis
                                        </button>
                                    </div>
                                </div>
                            ) : null
                        }
                    />
                </div>
            </div>

            {/* AI Rationale Modal */}
            <LLMRationaleModal
                isOpen={isRationaleModalOpen}
                onClose={() => setIsRationaleModalOpen(false)}
                roundIndex={selectedRound}
                questions={roundQuestions || []}
                isLoading={isQuestionsLoading}
            />
        </div>
    );
}
