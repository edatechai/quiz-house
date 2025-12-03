'use client';

import LeaderboardTable from '@/components/LeaderboardTable';
import { useGetLeaderboardQuery, useGetQuizTimeQuery } from '@/lib/features/game/gameSlice';
import Link from 'next/link';

export default function LeaderBoard() {
    const { data: leaderboardData, isLoading } = useGetLeaderboardQuery(10, {
        pollingInterval: 5000,
    });

    const { data: quizTimeData } = useGetQuizTimeQuery(undefined, {
        pollingInterval: 5000,
    });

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
                    <LeaderboardTable data={leaderboardData?.entries || []} isLoading={isLoading} />
                </div>
            </div>
        </div>
    );
}
