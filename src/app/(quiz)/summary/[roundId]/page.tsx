import RoundSummaryView, { RoundSummaryData } from '@/components/RoundSummaryView';

export const dynamic = 'force-dynamic';

async function getRoundSummary(roundIndex: number): Promise<RoundSummaryData | null> {
    try {
        const res = await fetch(`http://localhost:5000/api/game/summary/${roundIndex}`, {
            cache: 'no-store', // Ensure fresh data
        });

        if (!res.ok) {
            console.error(`Failed to fetch summary: ${res.status} ${res.statusText}`);
            return null;
        }

        const json = await res.json();
        return json.data;
    } catch (err) {
        console.error('Error fetching round summary:', err);
        return null;
    }
}

export default async function Summary({
    params,
}: {
    params: Promise<{ roundId: string }>;
}) {
    const { roundId } = await params;

    // Parse round index (round-1 -> 0)
    const roundNum = parseInt(roundId.split('-')[1] || '1', 10);
    const roundIndex = Math.max(0, roundNum - 1);

    const summary = await getRoundSummary(roundIndex);

    if (!summary) {
        return (
            <div className="grid place-items-center h-screen">
                <p className="text-xl text-red-500">Failed to load summary for Round {roundNum}</p>
            </div>
        );
    }

    return (
        <div className="grid place-items-center gap-[56px] py-10 min-h-screen bg-gray-50">
            <RoundSummaryView
                data={summary}
                roundNum={roundNum}
            />
        </div>
    );
}
