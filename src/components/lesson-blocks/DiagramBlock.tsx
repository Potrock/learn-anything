"use client";

import { Streamdown } from "streamdown";

interface DiagramBlockProps {
  title?: string;
  mermaid?: string;
}

export function DiagramBlock({ title, mermaid }: DiagramBlockProps) {
  if (!mermaid) {
    return (
      <div className="bg-surface border border-border rounded p-5">
        <p className="text-xs uppercase tracking-wide text-text-tertiary">Loading diagram...</p>
      </div>
    );
  }

  // Wrap mermaid code in a code fence so Streamdown renders it
  const markdownContent = `\`\`\`mermaid\n${mermaid}\n\`\`\``;

  return (
    <div className="bg-surface border border-border rounded p-5">
      {title && <p className="text-xs uppercase tracking-wide text-text-tertiary mb-3">{title}</p>}
      <div className="flex justify-center">
        <Streamdown>{markdownContent}</Streamdown>
      </div>
    </div>
  );
}
