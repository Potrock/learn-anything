"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QuizQuestion } from "./QuizQuestion";
import { Button } from "./Button";
import type { Quiz } from "@/db/schema";

interface QuizViewProps {
  curriculumId: string;
  lessonId: string;
  quiz: Quiz;
}

export function QuizView({
  curriculumId,
  lessonId,
  quiz,
}: QuizViewProps) {
  const router = useRouter();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const questions = quiz.questions;
  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (isCorrect: boolean) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = isCorrect;
    setAnswers(newAnswers);
    setShowResult(true);
  };

  const handleNext = async () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setShowResult(false);
    } else {
      // Quiz complete
      setIsComplete(true);

      // Calculate and save score
      const correctCount = answers.filter(Boolean).length;
      const score = Math.round((correctCount / questions.length) * 100);

      setIsSaving(true);
      try {
        await fetch(`/api/progress`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            curriculumId,
            lessonId,
            score,
          }),
        });
      } catch (error) {
        console.error("Failed to save progress:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleFinish = () => {
    router.push(`/curriculum/${curriculumId}`);
  };

  // Complete state
  if (isComplete) {
    const correctCount = answers.filter(Boolean).length;
    const score = Math.round((correctCount / questions.length) * 100);

    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-serif text-text-primary mb-4">
          Quiz Complete!
        </h2>
        <p className="text-4xl font-medium text-text-primary mb-2">
          {score}%
        </p>
        <p className="text-text-secondary mb-8">
          You got {correctCount} out of {questions.length} questions correct.
        </p>
        <Button onClick={handleFinish} isLoading={isSaving}>
          Continue
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm text-text-tertiary mb-2">
          Question {currentQuestionIndex + 1} of {questions.length}
        </p>
      </div>

      <QuizQuestion
        key={currentQuestionIndex}
        question={currentQuestion.question}
        options={currentQuestion.options}
        correctIndex={currentQuestion.correctIndex}
        onAnswer={handleAnswer}
        showResult={showResult}
      />

      {showResult && (
        <div className="mt-8 flex justify-end">
          <Button onClick={handleNext}>
            {currentQuestionIndex < questions.length - 1 ? "Next Question" : "See Results"}
          </Button>
        </div>
      )}
    </div>
  );
}
