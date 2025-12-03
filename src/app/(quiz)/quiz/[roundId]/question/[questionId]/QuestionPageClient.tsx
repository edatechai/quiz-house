'use client';

import { useGetQuizStateQuery, useUpdateQuizStateMutation, useLoginMutation, useSubmitAnswerMutation } from '@/lib/features/game/gameSlice';
import QuizQuestion from '@/components/QuizQuestion';
import QuizResult from '@/components/QuizResult';
import { useState, useEffect, useRef } from 'react';

interface ScoreResult {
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
}

interface QuestionPageClientProps {
    roundId: string;
    questionId: string;
}

export default function QuestionPageClient({
    roundId,
    questionId,
}: QuestionPageClientProps) {
    const { data: quizState, isLoading } = useGetQuizStateQuery(undefined, {
        pollingInterval: 3000,
    });
    const [updateQuizState] = useUpdateQuizStateMutation();
    const [login] = useLoginMutation();
    const [submitAnswer, { isLoading: isSubmitting }] = useSubmitAnswerMutation();

    const [selectedAnswer, setSelectedAnswer] = useState<string>('');
    const [showResult, setShowResult] = useState(false);
    const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
    const [lastSubmittedQuestionId, setLastSubmittedQuestionId] = useState<string | null>(null);
    const hasUpdatedRef = useRef<string | null>(null);
    const hasSubmittedRef = useRef<string | null>(null);
    const lastQuestionIndexRef = useRef<number | null>(null);

    // Parse round and question indices from URL params
    const roundIndex = parseInt(roundId.replace('round-', ''), 10) - 1; // 'round-1' -> 0
    const questionIndex = parseInt(questionId, 10) - 1; // '1' -> 0

    // Update quiz state when URL params change
    useEffect(() => {
        const updateKey = `${roundId}-${questionId}`;

        // Only update if the round is started and we haven't already updated for this question
        if (
            quizState?.roundStarted &&
            quizState?.currentRound === roundIndex &&
            hasUpdatedRef.current !== updateKey
        ) {
            hasUpdatedRef.current = updateKey;

            // Update the backend with the new question index
            const doUpdate = async () => {
                try {
                    await login().unwrap();
                    await updateQuizState({
                        roundIndex,
                        questionIndex,
                        questionId: 'navigate'
                    }).unwrap();
                } catch (error) {
                    console.error('Failed to update quiz state:', error);
                }
            };

            doUpdate();
        }
    }, [roundId, questionId, quizState?.roundStarted, quizState?.currentRound, roundIndex, questionIndex, updateQuizState, login]);

    // Reset state only when moving to a NEW question (not the one we just answered)
    useEffect(() => {
        const currentQuestionId = quizState?.currentQuestion?.id;
        const currentQuestionIdx = quizState?.currentQuestionIndex;

        // Only reset if the question actually changed to a different one
        if (currentQuestionIdx !== undefined &&
            lastQuestionIndexRef.current !== null &&
            currentQuestionIdx !== lastQuestionIndexRef.current) {

            // If we're showing results and the question changed, 
            // only clear if this is a genuinely new question we haven't answered
            if (currentQuestionId !== lastSubmittedQuestionId) {
                setSelectedAnswer('');
                setShowResult(false);
                setScoreResult(null);
                hasSubmittedRef.current = null;
            }
        }

        lastQuestionIndexRef.current = currentQuestionIdx ?? null;
    }, [quizState?.currentQuestionIndex, quizState?.currentQuestion?.id, lastSubmittedQuestionId]);

    // Handle answer selection and automatic submission
    const handleSelectAnswer = async (optionId: string) => {
        if (hasSubmittedRef.current === quizState?.currentQuestion?.id) {
            return; // Already submitted for this question
        }

        setSelectedAnswer(optionId);

        // Auto-submit the answer
        try {
            await login().unwrap();
            const result = await submitAnswer({
                schoolId: 'test-school-001',
                schoolName: 'Test School',
                selectedOptionId: optionId,
            }).unwrap();

            const questionId = quizState?.currentQuestion?.id || null;
            hasSubmittedRef.current = questionId;
            setLastSubmittedQuestionId(questionId);
            setScoreResult(result);
            setShowResult(true);
        } catch (error) {
            console.error('Failed to submit answer:', error);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-edat-primary"></div>
            </div>
        );
    }

    // Check if round is complete - show waiting for next round message
    if (quizState?.roundComplete) {
        const nextRound = (quizState?.currentRound ?? 0) + 2; // +2 because currentRound is 0-indexed
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-white to-gray-100">
                <div className="bg-white rounded-3xl shadow-xl p-12 max-w-lg text-center">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold text-edat-primary mb-4">
                        Round {quizState?.currentRound + 1} Complete!
                    </h1>
                    <p className="text-gray-600 text-lg mb-6">
                        Great job! All questions in this round have been answered.
                    </p>
                    <div className="flex items-center justify-center gap-3 text-edat-primary">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-edat-primary"></div>
                        <span className="text-lg font-medium">
                            Waiting for admin to start Round {nextRound}...
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    if (!quizState?.currentQuestion) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p className="text-xl text-gray-600">Waiting for question...</p>
            </div>
        );
    }

    // Transform API question format to component format if needed
    const question = {
        id: quizState.currentQuestion.id,
        text: quizState.currentQuestion.question,
        options: quizState.currentQuestion.options,
        correctAnswer: 'd', // TODO: This should come from API or be handled differently for security
        questionNumber: quizState.currentQuestionIndex + 1,
        questionType: quizState.currentQuestion.questionType,
    };

    // Show score result after submission
    if (showResult && scoreResult) {
        // Safely get values with defaults
        const correctnessScore = scoreResult.correctnessScore ?? 0;
        const allocatedTime = scoreResult.allocatedTime ?? 30;
        const timeTaken = scoreResult.timeTaken ?? 0;
        const remainingTime = scoreResult.remainingTime ?? 0;
        const calculatedScore = scoreResult.calculatedScore ?? 0;
        const formula = scoreResult.formula ?? `${correctnessScore.toFixed(2)} × ${remainingTime} = ${calculatedScore}`;
        const roundScore = scoreResult.roundScore ?? 0;
        const totalScore = scoreResult.totalScore ?? 0;
        const isCorrect = scoreResult.isCorrect ?? false;

        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-white to-gray-100 p-4">
                <div className="bg-white rounded-3xl shadow-xl p-8 max-w-2xl w-full">
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isCorrect ? 'bg-green-100' : 'bg-yellow-100'
                        }`}>
                        {isCorrect ? (
                            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        ) : (
                            <svg className="w-10 h-10 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        )}
                    </div>

                    <h1 className="text-3xl font-bold text-center text-edat-primary mb-2">
                        {isCorrect ? 'Correct!' : 'Partial Score'}
                    </h1>

                    <p className="text-center text-gray-600 mb-6">
                        Question {question.questionNumber} - {question.text?.substring(0, 50) || ''}...
                    </p>

                    {/* Score Breakdown */}
                    <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                        <h2 className="text-xl font-semibold text-gray-800 mb-4">Score Calculation</h2>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">Correctness Score:</span>
                                <span className="font-semibold">{correctnessScore.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">Allocated Time:</span>
                                <span className="font-semibold">{allocatedTime} seconds</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">Time Taken:</span>
                                <span className="font-semibold">{timeTaken} seconds</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">Time Remaining:</span>
                                <span className="font-semibold text-green-600">{remainingTime} seconds</span>
                            </div>

                            <hr className="my-4" />

                            <div className="bg-edat-primary/10 rounded-xl p-4">
                                <p className="text-center text-gray-700 mb-2">Formula:</p>
                                <p className="text-center text-xl font-mono font-bold text-edat-primary">
                                    {formula}
                                </p>
                            </div>

                            <div className="flex justify-between items-center text-lg pt-4">
                                <span className="font-semibold text-gray-800">Points Earned:</span>
                                <span className="font-bold text-2xl text-edat-primary">{calculatedScore}</span>
                            </div>
                        </div>
                    </div>

                    {/* Total Scores */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-blue-50 rounded-xl p-4 text-center">
                            <p className="text-sm text-gray-600">Round Score</p>
                            <p className="text-2xl font-bold text-blue-600">{roundScore}</p>
                        </div>
                        <div className="bg-green-50 rounded-xl p-4 text-center">
                            <p className="text-sm text-gray-600">Total Score</p>
                            <p className="text-2xl font-bold text-green-600">{totalScore}</p>
                        </div>
                    </div>

                    <div className="text-center text-gray-500 text-sm">
                        <div className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                            <span>Waiting for next question...</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <QuizQuestion
            question={question}
            roundId={roundId}
            questionTimeRemaining={quizState.questionTimeRemaining}
            selectedAnswer={selectedAnswer}
            onSelectAnswer={handleSelectAnswer}
            isSubmitting={isSubmitting}
        />
    );
}
