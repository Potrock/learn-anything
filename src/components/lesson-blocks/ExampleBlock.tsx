"use client";

import { Streamdown } from "streamdown";

interface ExampleBlockProps {
  title?: string;
  content?: string;
}

export function ExampleBlock({ title, content }: ExampleBlockProps) {
  if (!content) return null;

  return (
    <div className="bg-surface border border-border rounded p-5">
      {title && <p className="text-xs uppercase tracking-wide text-text-tertiary mb-3">{title}</p>}
      <div className="font-serif text-text-primary [&_p]:mb-3 [&_p:last-child]:mb-0 [&_code]:bg-border [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em] [&_code]:font-sans">
        <Streamdown>{content}</Streamdown>
      </div>
    </div>
  );
}
