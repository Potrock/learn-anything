"use client";

import type { LessonBlock } from "@/lib/ai/schemas";
import { TextBlock } from "./TextBlock";
import { ConceptBlock } from "./ConceptBlock";
import { ExampleBlock } from "./ExampleBlock";
import { DiagramBlock } from "./DiagramBlock";
import { TableBlock } from "./TableBlock";
import { FlashcardBlock } from "./FlashcardBlock";
import { SummaryBlock } from "./SummaryBlock";

interface BlockRendererProps {
  block: LessonBlock;
}

export function BlockRenderer({ block }: BlockRendererProps) {
  switch (block.type) {
    case "text":
      return <TextBlock content={block.content} />;
    case "concept":
      return <ConceptBlock title={block.title} content={block.content} />;
    case "example":
      return <ExampleBlock title={block.title} content={block.content} />;
    case "diagram":
      return <DiagramBlock title={block.title} mermaid={block.mermaid} />;
    case "table":
      return <TableBlock title={block.title} headers={block.headers} rows={block.rows} />;
    case "flashcard":
      return <FlashcardBlock front={block.front} back={block.back} />;
    case "summary":
      return <SummaryBlock points={block.points} />;
    default:
      return null;
  }
}

export { TextBlock, ConceptBlock, ExampleBlock, DiagramBlock, TableBlock, FlashcardBlock, SummaryBlock };
