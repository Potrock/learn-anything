"use client";

import { useState } from "react";
import { Streamdown } from "streamdown";

interface FlashcardBlockProps {
  front?: string;
  back?: string;
}

export function FlashcardBlock({ front, back }: FlashcardBlockProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  if (!front) return null;

  return (
    <button
      onClick={() => setIsFlipped(!isFlipped)}
      className="w-full text-left bg-surface border border-border rounded p-5 transition-colors hover:border-border-hover cursor-pointer"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs uppercase tracking-wide text-text-tertiary">
          {isFlipped ? "Answer" : "Flashcard"}
        </span>
        <span className="text-xs text-text-tertiary">Click to flip</span>
      </div>
      <div className="min-h-[48px] flex items-center">
        <div className="[&_p]:mb-0 [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em] text-text-primary font-serif text-lg">
          <Streamdown>{isFlipped ? (back || "") : front}</Streamdown>
        </div>
      </div>
    </button>
  );
}
