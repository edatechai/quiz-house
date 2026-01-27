import React from 'react';
import { Crown, TriangleIcon } from 'lucide-react';

// Define types for summary data (shared)
export interface TeamScore {
    schoolId: string;
    schoolName: string;
    teamName: string;
    roundScore: number;
    totalScore: number;
    rank: number;
}

export interface RoundSummaryData {
    roundIndex: number;
    totalTeams: number;
    rankings: TeamScore[];
    mvp: TeamScore | null;
    promotions: TeamScore[];
    demotions: TeamScore[];
}

interface RoundSummaryViewProps {
    data: RoundSummaryData | null;
    roundNum: number;
    loading?: boolean;
    error?: string | null;
}

export default function RoundSummaryView({ data, roundNum, loading, error }: RoundSummaryViewProps) {
    if (loading) {
        return (
            <div className="grid place-items-center h-64">
                <p className="text-xl text-gray-500 animate-pulse">Loading summary data...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="grid place-items-center h-64">
                <p className="text-xl text-red-500">{error}</p>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="grid place-items-center h-64">
                <p className="text-xl text-gray-400">No summary data available.</p>
            </div>
        );
    }

    const { mvp, promotions, demotions } = data;

    return (
        <div className="w-full">
            <header className="text-center space-y-[19px] mb-[52px]">
                <div>
                    <h1 className="text-[44px] font-changa-one text-edat-primary">
                        Edat Quiz
                    </h1>
                    <p className="text-edat-dark/50 font-segoe font-semibold">
                        Quiz Challenge Competition
                    </p>
                </div>
                <h2 className="text-xl text-edat-dark/50 font-segoe font-semibold">
                    Round {roundNum} Summary
                </h2>
            </header>

            <div className="space-y-[52px] max-w-4xl mx-auto w-full px-4">

                {/* Promotions Section (Top Performers) */}
                <div className="space-y-7">
                    <p className="text-[#03B799] font-segoe font-bold text-xl uppercase tracking-wider">🌟 Top Performers (Promotions)</p>
                    {promotions.length > 0 ? (
                        <div className="border-3 border-[#03b799] lg:px-[47px] lg:py-[40px] p-6 font-sf-pro font-semibold lg:text-2xl rounded-4xl space-y-5 bg-white shadow-sm">
                            {promotions.map((team) => (
                                <div key={team.schoolId} className="flex justify-between items-center text-[#03B799] border-b last:border-0 border-gray-100 pb-2 last:pb-0">
                                    <p className="flex gap-3 items-center">
                                        <TriangleIcon className="fill-[#03b799] stroke-none w-6 h-6" />
                                        <span className="text-edat-dark text-lg md:text-xl">
                                            {team.schoolName} - {team.teamName}
                                        </span>
                                    </p>
                                    <p className="font-mono">{team.roundScore} pts</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-gray-400 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                            No promotions this round
                        </div>
                    )}
                </div>

                {/* Demotions Section (Bottom Performers) */}
                <div className="space-y-7">
                    <p className="text-[#FF0000] font-segoe font-bold text-xl uppercase tracking-wider">🔻 Needs Improvement (Demotions)</p>
                    {demotions.length > 0 ? (
                        <div className="border-3 border-[#FF0000] lg:px-[47px] lg:py-[40px] p-6 font-sf-pro font-semibold lg:text-2xl rounded-4xl space-y-5 bg-white shadow-sm">
                            {demotions.map((team) => (
                                <div key={team.schoolId} className="flex justify-between items-center text-[#FF0000] border-b last:border-0 border-gray-100 pb-2 last:pb-0">
                                    <p className="flex gap-3 items-center">
                                        <TriangleIcon className="fill-[#FF0000] stroke-none rotate-180 w-6 h-6" />
                                        <span className="text-edat-dark text-lg md:text-xl">
                                            {team.schoolName} - {team.teamName}
                                        </span>
                                    </p>
                                    <p className="font-mono">{team.roundScore} pts</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-gray-400 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                            No demotions to show
                        </div>
                    )}
                </div>

                {/* Round MVP */}
                {mvp ? (
                    <div className="bg-edat-primary lg:px-10 lg:py-6 p-6 flex flex-col md:flex-row items-center justify-between gap-6 rounded-2xl font-sf-pro shadow-lg transform hover:scale-[1.02] transition-transform">
                        <div className="space-y-2 text-center md:text-left">
                            <p className="font-segoe font-bold text-xl text-blue-100 uppercase tracking-widest">🏆 Round MVP</p>
                            <p className="lg:text-4xl text-2xl font-bold text-white tracking-tight">
                                {mvp.schoolName}
                            </p>
                            <p className="text-blue-100 text-lg">{mvp.teamName}</p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm border border-white/20 lg:p-6 p-4 flex gap-4 items-center font-sf-pro text-white rounded-xl min-w-[180px] justify-center">
                            <Crown className="w-8 h-8 text-yellow-300 fill-yellow-300" />
                            <span className="text-3xl font-bold font-mono">{mvp.roundScore}</span>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-10">
                        <p className="text-gray-500 italic">No MVP data available yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
