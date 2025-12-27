"use client";

import { useState } from "react";
import { Streamdown } from "streamdown";

interface QuizQuestionProps {
  question: string;
  options: string[];
  correctIndex: number;
  onAnswer: (isCorrect: boolean) => void;
  showResult: boolean;
}

export function QuizQuestion({
  question,
  options,
  correctIndex,
  onAnswer,
  showResult,
}: QuizQuestionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const handleSelect = (index: number) => {
    if (showResult) return; // Already answered
    setSelectedIndex(index);
    onAnswer(index === correctIndex);
  };

  return (
    <div>
      <div className="text-lg font-serif text-text-primary mb-6 [&_p]:mb-0 [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em]">
        <Streamdown>{question}</Streamdown>
      </div>

      <div className="space-y-3">
        {options.map((option, index) => {
          let borderColor = "border-border";
          let bgColor = "bg-surface";
          let textColor = "text-text-primary";

          if (showResult) {
            if (index === correctIndex) {
              borderColor = "border-success";
              bgColor = "bg-success/5";
            } else if (index === selectedIndex && index !== correctIndex) {
              borderColor = "border-error";
              bgColor = "bg-error/5";
            }
          } else if (index === selectedIndex) {
            borderColor = "border-accent";
          }

          return (
            <button
              key={index}
              onClick={() => handleSelect(index)}
              disabled={showResult}
              className={`w-full text-left p-4 rounded border ${borderColor} ${bgColor} ${textColor} transition-colors ${
                !showResult ? "hover:border-border-hover hover:bg-[#FAFAF8]" : ""
              } disabled:cursor-default`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    index === selectedIndex
                      ? "border-accent bg-accent"
                      : "border-border"
                  }`}
                >
                  {index === selectedIndex && (
                    <div className="w-2 h-2 bg-white rounded-full" />
                  )}
                </div>
                <span className="text-sm [&_p]:mb-0 [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em]">
                  <Streamdown>{option}</Streamdown>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
