import React from 'react';
import { Crown, Medal, Trophy } from 'lucide-react';

// Types for final standings data
export interface RankedTeam {
    rank: number;
    schoolId: string;
    schoolName: string;
    teamName: string;
    totalScore: number;
    roundsPlayed: number;
    tier: number;
}

export interface FinalStandingsData {
    champion: RankedTeam | null;
    runnersUp: RankedTeam[];
    fullRankings: RankedTeam[];
    totalTeams: number;
}

interface FinalStandingsViewProps {
    data: FinalStandingsData | null;
    loading?: boolean;
    error?: string | null;
}

export default function FinalStandingsView({ data, loading, error }: FinalStandingsViewProps) {
    if (loading) {
        return (
            <div className="grid place-items-center h-64">
                <p className="text-xl text-gray-500 animate-pulse">Loading final standings...</p>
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

    if (!data || !data.champion) {
        return (
            <div className="grid place-items-center h-64">
                <p className="text-xl text-gray-400">No standings data available yet.</p>
            </div>
        );
    }

    const { champion, runnersUp, fullRankings } = data;

    return (
        <div className="w-full">
            <header className="text-center space-y-[19px] mb-[52px]">
                <div>
                    <h1 className="text-[44px] font-changa-one text-edat-primary">
                        🏆 Final Standings
                    </h1>
                    <p className="text-edat-dark/50 font-segoe font-semibold">
                        EDAT Quiz Challenge - Competition Complete
                    </p>
                </div>
            </header>

            <div className="space-y-[52px] max-w-4xl mx-auto w-full px-4">

                {/* Champion Section */}
                <div className="bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-500 p-8 rounded-3xl shadow-2xl text-center transform hover:scale-[1.02] transition-transform">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4">
                        <Crown className="w-12 h-12 text-white fill-white" />
                    </div>
                    <p className="text-white/80 font-segoe font-bold text-lg uppercase tracking-widest mb-2">
                        🎉 EDAT Quiz Champion 🎉
                    </p>
                    <p className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-2">
                        {champion.schoolName}
                    </p>
                    <p className="text-xl text-white/90 font-segoe">{champion.teamName}</p>
                    <div className="mt-6 inline-flex items-center gap-3 bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full">
                        <Trophy className="w-6 h-6 text-white" />
                        <span className="text-2xl font-bold text-white font-mono">{champion.totalScore} pts</span>
                    </div>
                </div>

                {/* Runners-Up Section */}
                {runnersUp.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {runnersUp.map((team, idx) => (
                            <div
                                key={team.schoolId}
                                className={`p-6 rounded-2xl shadow-lg text-center ${idx === 0
                                        ? 'bg-gradient-to-br from-gray-300 to-gray-400' // Silver
                                        : 'bg-gradient-to-br from-amber-600 to-amber-700' // Bronze
                                    }`}
                            >
                                <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 backdrop-blur-sm rounded-full mb-3">
                                    <Medal className={`w-8 h-8 ${idx === 0 ? 'text-gray-700' : 'text-amber-900'}`} />
                                </div>
                                <p className="text-white/80 font-segoe font-bold text-sm uppercase tracking-wide mb-1">
                                    {idx === 0 ? '🥈 Runner-Up' : '🥉 Third Place'}
                                </p>
                                <p className="text-2xl font-bold text-white mb-1">{team.schoolName}</p>
                                <p className="text-white/80 text-sm">{team.teamName}</p>
                                <div className="mt-4 text-xl font-bold text-white font-mono">
                                    {team.totalScore} pts
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Full Rankings */}
                <div className="space-y-4">
                    <p className="text-edat-dark font-segoe font-bold text-xl uppercase tracking-wider">
                        📊 Complete Rankings
                    </p>
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 border-b">
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 w-16">Rank</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Team</th>
                                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                {fullRankings.slice(0, 20).map((team, idx) => (
                                    <tr
                                        key={team.schoolId}
                                        className={`border-b last:border-0 ${idx === 0 ? 'bg-yellow-50' :
                                                idx === 1 ? 'bg-gray-50' :
                                                    idx === 2 ? 'bg-amber-50' : ''
                                            }`}
                                    >
                                        <td className="px-4 py-3">
                                            <span className={`font-bold ${idx === 0 ? 'text-yellow-600' :
                                                    idx === 1 ? 'text-gray-600' :
                                                        idx === 2 ? 'text-amber-700' : 'text-gray-500'
                                                }`}>
                                                #{team.rank}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-gray-900">{team.schoolName}</p>
                                            <p className="text-sm text-gray-500">{team.teamName}</p>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <span className="font-bold text-edat-primary font-mono">
                                                {team.totalScore}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {fullRankings.length > 20 && (
                            <div className="px-4 py-3 bg-gray-50 text-center text-sm text-gray-500">
                                + {fullRankings.length - 20} more teams
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
