"use client";

import { Streamdown } from "streamdown";

interface ConceptBlockProps {
  title?: string;
  content?: string;
}

export function ConceptBlock({ title, content }: ConceptBlockProps) {
  if (!content) return null;

  return (
    <div className="border-l-2 border-accent pl-5 py-1">
      {title && <h3 className="font-semibold text-text-primary mb-2">{title}</h3>}
      <div className="font-serif text-text-secondary [&_p]:mb-3 [&_p:last-child]:mb-0 [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em] [&_code]:font-sans">
        <Streamdown>{content}</Streamdown>
      </div>
    </div>
  );
}
