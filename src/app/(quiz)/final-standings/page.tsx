'use client';

import FinalStandingsView, { FinalStandingsData } from '@/components/FinalStandingsView';
import { useGetFinalStandingsQuery } from '@/lib/features/game/gameSlice';

export default function FinalStandingsPage() {
    const { data: standings, isLoading, isError } = useGetFinalStandingsQuery(undefined, {
        pollingInterval: 5000,
    });

    if (isLoading) {
        return (
            <div className="grid place-items-center h-screen">
                <p className="text-xl text-gray-500">Loading final standings...</p>
            </div>
        );
    }

    if (isError || !standings) {
        return (
            <div className="grid place-items-center h-screen">
                <p className="text-xl text-red-500">Failed to load final standings</p>
            </div>
        );
    }

    return (
        <div className="grid place-items-center gap-[56px] py-10 min-h-screen bg-gradient-to-b from-gray-50 to-white">
            <FinalStandingsView data={standings as FinalStandingsData} />
        </div>
    );
}
