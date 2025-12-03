'use client';

interface Question {
    id: string;
    text: string;
    options: {
        id: string;
        label: string;
        text: string;
    }[];
    correctAnswer: string;
    questionNumber: number;
    questionType?: string;
}

interface QuizQuestionProps {
    question: Question;
    roundId: string;
    questionTimeRemaining?: number;
    selectedAnswer?: string;
    onSelectAnswer?: (optionId: string) => void;
    isSubmitting?: boolean;
}

export default function QuizQuestion({
    question,
    roundId,
    questionTimeRemaining = 0,
    selectedAnswer,
    onSelectAnswer,
    isSubmitting = false,
}: QuizQuestionProps) {
    const timeRemaining = questionTimeRemaining;

    return (
        <div>
            <div className="w-full mx-auto space-y-9">
                <header className="text-center space-y-[19px]">
                    <div className="space-y-3">
                        <h1 className="text-[44px] font-changa-one text-edat-primary">
                            Edat Quiz
                        </h1>
                        <p className="text-edat-dark/50 font-segoe font-semibold">
                            Quiz Challenge Competition
                        </p>
                    </div>
                    <h2 className="text-xl text-edat-dark font-segoe font-semibold">
                        Edat Quiz Challenge 2026 - Round {roundId?.split('-')[1] || '1'}: Global Innovator
                    </h2>
                </header>

                <div className="bg-edat-primary rounded-3xl lg:pt-[81px] lg:px-[87px] lg:pb-10 p-3 text-white shadow-xl">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <div className="bg-white text-edat-primary font-bold p-2.5 lg:px-7 lg:py-5 rounded-full max-w-[158px] font-sf-pro lg:text-xl">
                            Question {question.questionNumber}
                        </div>

                        <div className="bg-white text-edat-primary lg:px-6 lg:py-3 p-2.5 lg:text-lg font-segoe rounded-full font-semibold flex items-center gap-2">
                            <div className="flex items-center justify-center">
                                <div className="lg:w-10 lg:h-10 w-5 h-5 border-4 border-[#6b6b6b] border-t-[#15B779] rounded-full animate-spin"></div>
                            </div>
                            {timeRemaining} Sec
                        </div>


                        {(() => {
                            console.log('[QuizQuestion] questionType:', question.questionType, 'type:', typeof question.questionType);
                            console.log('[QuizQuestion] Comparison result:', question.questionType === 'INSIDE_THE_BOX');
                            return null;
                        })()}

                        {question.questionType === 'INSIDE_THE_BOX' && (
                            <div className="bg-purple-600 text-white lg:px-6 lg:py-3 p-2.5 lg:text-lg font-segoe rounded-full font-bold flex items-center gap-2 animate-pulse">
                                <span className="text-xl">🗳️</span>
                                CONSENSUS CHALLENGE
                            </div>
                        )}
                    </div>

                    <h2 className="text-2xl md:text-[40px] mb-8 font-sf-pro">
                        {question.text}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        {question.options.map((option) => {
                            const isSelected = selectedAnswer === option.id;
                            return (
                                <button
                                    className={`flex gap-2 items-center font-sf-pro transition-all duration-200 ${onSelectAnswer ? 'cursor-pointer hover:scale-[1.02]' : ''
                                        } ${isSelected ? 'ring-4 ring-yellow-400 rounded-xl' : ''}`}
                                    key={option.id}
                                    onClick={() => onSelectAnswer?.(option.id)}
                                    disabled={isSubmitting}
                                >
                                    <div className={`rounded-xl h-full px-3.5 md:text-3xl py-2 ${isSelected ? 'bg-yellow-400 text-black' : 'bg-white text-edat-primary'
                                        }`}>
                                        {option.label}
                                    </div>
                                    <div className={`rounded-xl px-5 py-[30px] md:text-2xl flex-1 text-left ${isSelected ? 'bg-yellow-100 text-black' : 'bg-white text-black'
                                        }`}>
                                        {option.text}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {selectedAnswer && (
                    <div className="text-center">
                        <p className="text-lg text-gray-600 mb-2">
                            Selected: <span className="font-bold text-edat-primary">{selectedAnswer}</span>
                        </p>
                        {isSubmitting && (
                            <div className="flex items-center justify-center gap-2 text-edat-primary">
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-edat-primary"></div>
                                <span>Submitting answer...</span>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex gap-4 items-center px-6 py-2 rounded-3xl bg-[#F5F5F5]">
                    <span className="bg-yellow-400 text-yellow-900 px-4 py-2 rounded-full text-sm font-semibold text-nowrap">
                        📱 Digital Oracle
                    </span>
                    <span className="bg-purple-400 text-purple-900 px-4 py-2 rounded-full text-sm font-semibold text-nowrap">
                        🧪 Bayman&apos;s Analysis
                    </span>
                </div>
                <div className="text-center mt-6 flex items-center justify-center gap-2 text-gray-600">
                    <svg
                        className="w-5 h-5 animate-spin text-blue-600"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                        />
                        <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                    </svg>
                    <span className="font-medium">Upcoming Multimedia Question</span>
                </div>
            </div>
        </div>
    );
}
