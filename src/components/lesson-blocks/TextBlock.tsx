"use client";

import { Streamdown } from "streamdown";

interface TextBlockProps {
  content?: string;
}

export function TextBlock({ content }: TextBlockProps) {
  if (!content) return null;

  return (
    <div className="font-serif text-text-primary leading-relaxed [&_p]:mb-4 [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em] [&_code]:font-sans">
      <Streamdown>{content}</Streamdown>
    </div>
  );
}
