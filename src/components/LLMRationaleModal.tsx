'use client';

import React from 'react';
import { X, Brain } from 'lucide-react';


export interface Question {
    id: string;
    question: string;
    questionType: string;
    options: Array<{
        id: string;
        label: string;
        text: string;
        correctness: number;
    }>;
    timeLimit: number;
    llm_response: string | null;
    llm_rationale: string | null;
    llm_correctness: number | null;
    llm_response_time: number | null;
    llm_score: number | null;
}

interface LLMRationaleModalProps {
    isOpen: boolean;
    onClose: () => void;
    roundIndex: number;
    questions: Question[];
    isLoading: boolean;
}

export default function LLMRationaleModal({
    isOpen,
    onClose,
    roundIndex,
    questions,
    isLoading
}: LLMRationaleModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop with blur */}
            <div
                onClick={onClose}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out opacity-100"
            />

            {/* Modal Content */}
            <div
                className="relative w-screen h-screen bg-white shadow-2xl overflow-hidden flex flex-col transform transition-all duration-300 ease-out animate-in fade-in zoom-in-95"
            >
                {/* Header */}
                <div className="px-6 py-4 bg-edat-primary text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md">
                            <Brain className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-changa-one leading-none mb-0.5">AI Rationale Analysis</h2>
                            <p className="text-white/80 font-segoe font-semibold text-sm">Round {roundIndex + 1} Insights</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors"
                    >
                        <X className="w-6 h-6 text-white" />
                    </button>
                </div>

                {/* Content Scroll Area */}
                <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full space-y-4">
                            <Brain className="w-12 h-12 text-edat-primary animate-pulse" />
                            <p className="text-gray-500 font-sf-pro text-lg">Analyzing neural patterns...</p>
                        </div>
                    ) : questions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <p className="text-gray-500 font-sf-pro text-xl mb-2">No data available for this round</p>
                            <p className="text-gray-400">The AI hasn't processed these questions yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-8 max-w-5xl mx-auto pb-10">
                            {questions.map((q, idx) => (
                                <div
                                    key={q.id || idx}
                                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col gap-6"
                                >
                                    {/* Question Header */}
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900 font-sf-pro leading-tight">
                                            <span className="text-edat-primary mr-2">Q{idx + 1}.</span>
                                            {q.question}
                                        </h3>
                                    </div>

                                    {/* Content Split: Options vs Rationale */}
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                        {/* Options Column */}
                                        <div className="lg:col-span-5 flex flex-col justify-center">
                                            <div className="grid grid-cols-1 gap-3">
                                                {q.options.map((opt, optIdx) => {
                                                    const isAISelected = q.llm_response === opt.label || q.llm_response === opt.id;
                                                    return (
                                                        <div
                                                            key={optIdx}
                                                            className={`px-4 py-3 rounded-xl text-sm border flex items-center gap-3 transition-colors ${isAISelected
                                                                ? 'bg-edat-primary/10 border-edat-primary text-edat-primary font-semibold shadow-sm'
                                                                : 'bg-white border-gray-100 text-gray-600'
                                                                }`}
                                                        >
                                                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isAISelected ? 'bg-edat-primary text-white' : 'bg-gray-100 text-gray-400'
                                                                }`}>
                                                                {opt.label || String.fromCharCode(65 + optIdx)}
                                                            </span>
                                                            <span className="leading-snug">{opt.text}</span>
                                                            {isAISelected && (
                                                                <Brain className="w-4 h-4 ml-auto opacity-50" />
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Rationale Column */}
                                        <div className="lg:col-span-7">
                                            <div className="bg-gray-900 rounded-2xl p-6 relative flex flex-col h-full overflow-hidden group">
                                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                                    <Brain className="w-32 h-32 text-white" />
                                                </div>

                                                <div className="relative z-10 flex flex-col gap-4">
                                                    {/* Selected Answer Header */}
                                                    <div className="border-b border-white/10 pb-3">
                                                        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                                            <Brain className="w-4 h-4" />
                                                            AI Analysis
                                                        </p>
                                                        <p className="text-white font-bold text-lg leading-tight">
                                                            <span className="text-gray-400 font-normal mr-2">Selected:</span>
                                                            {(() => {
                                                                const selectedOpt = q.options.find(opt => opt.label === q.llm_response || opt.id === q.llm_response);
                                                                return selectedOpt ? `${selectedOpt.label}. ${selectedOpt.text}` : (q.llm_response || "No selection");
                                                            })()}
                                                        </p>
                                                    </div>

                                                    {/* Reasoning Text */}
                                                    <div>
                                                        <p className="text-gray-200 font-sf-pro text-base lg:text-lg leading-relaxed">
                                                            {q.llm_rationale || "No rationale provided."}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
