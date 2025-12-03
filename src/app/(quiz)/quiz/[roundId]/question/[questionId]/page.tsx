import QuestionPageClient from './QuestionPageClient';

export function generateStaticParams() {
    // Pre-generate common routes for static export
    const rounds = ['round-1', 'round-2', 'round-3', 'round-4', 'round-5'];
    const questions = Array.from({ length: 100 }, (_, i) => String(i + 1));

    const params: { roundId: string; questionId: string }[] = [];
    for (const roundId of rounds) {
        for (const questionId of questions) {
            params.push({ roundId, questionId });
        }
    }
    return params;
}

export default async function QuestionPage({
    params,
}: {
    params: Promise<{ roundId: string; questionId: string }>;
}) {
    const { roundId, questionId } = await params;
    return <QuestionPageClient roundId={roundId} questionId={questionId} />;
}
