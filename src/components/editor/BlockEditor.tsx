"use client";

import { DraggableProvidedDragHandleProps } from "@hello-pangea/dnd";
import { GripVertical, Trash2, Plus, Minus } from "lucide-react";
import type { LessonBlock } from "@/lib/ai/schemas";

interface BlockEditorProps {
  block: LessonBlock;
  dragHandleProps: DraggableProvidedDragHandleProps | null | undefined;
  onUpdate: (updates: Partial<LessonBlock>) => void;
  onDelete: () => void;
}

export function BlockEditor({ block, dragHandleProps, onUpdate, onDelete }: BlockEditorProps) {
  const blockLabel = getBlockLabel(block.type);

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      {/* Block Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-border/30 border-b border-border">
        <div
          {...dragHandleProps}
          className="cursor-grab active:cursor-grabbing text-text-tertiary hover:text-text-secondary"
        >
          <GripVertical className="w-4 h-4" />
        </div>
        <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">
          {blockLabel}
        </span>
        <div className="flex-1" />
        <button
          onClick={onDelete}
          className="p-1 text-text-tertiary hover:text-error transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Block Content */}
      <div className="p-4">
        {block.type === "text" && (
          <TextBlockEditor
            content={block.content}
            onUpdate={(content) => onUpdate({ content })}
          />
        )}

        {block.type === "concept" && (
          <TitledContentEditor
            title={block.title}
            content={block.content}
            onUpdate={onUpdate}
          />
        )}

        {block.type === "example" && (
          <TitledContentEditor
            title={block.title}
            content={block.content}
            onUpdate={onUpdate}
          />
        )}

        {block.type === "diagram" && (
          <DiagramEditor
            title={block.title}
            mermaid={block.mermaid}
            onUpdate={onUpdate}
          />
        )}

        {block.type === "table" && (
          <TableEditor
            title={block.title}
            headers={block.headers}
            rows={block.rows}
            onUpdate={onUpdate}
          />
        )}

        {block.type === "flashcard" && (
          <FlashcardEditor
            front={block.front}
            back={block.back}
            onUpdate={onUpdate}
          />
        )}

        {block.type === "summary" && (
          <SummaryEditor
            points={block.points}
            onUpdate={(points) => onUpdate({ points })}
          />
        )}
      </div>
    </div>
  );
}

function getBlockLabel(type: string): string {
  const labels: Record<string, string> = {
    text: "Text",
    concept: "Concept",
    example: "Example",
    diagram: "Diagram",
    table: "Table",
    flashcard: "Flashcard",
    summary: "Summary",
  };
  return labels[type] || type;
}

// Individual block editors

function TextBlockEditor({
  content,
  onUpdate,
}: {
  content: string;
  onUpdate: (content: string) => void;
}) {
  return (
    <textarea
      value={content}
      onChange={(e) => onUpdate(e.target.value)}
      className="w-full min-h-[120px] bg-transparent border-none outline-none text-text-primary resize-y font-serif"
      placeholder="Write your content here... (Markdown supported)"
    />
  );
}

function TitledContentEditor({
  title,
  content,
  onUpdate,
}: {
  title: string;
  content: string;
  onUpdate: (updates: { title?: string; content?: string }) => void;
}) {
  return (
    <div className="space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        className="w-full bg-transparent border-none outline-none text-text-primary font-medium"
        placeholder="Title"
      />
      <textarea
        value={content}
        onChange={(e) => onUpdate({ content: e.target.value })}
        className="w-full min-h-[100px] bg-transparent border-none outline-none text-text-secondary resize-y"
        placeholder="Content... (Markdown supported)"
      />
    </div>
  );
}

function DiagramEditor({
  title,
  mermaid,
  onUpdate,
}: {
  title: string;
  mermaid: string;
  onUpdate: (updates: { title?: string; mermaid?: string }) => void;
}) {
  return (
    <div className="space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        className="w-full bg-transparent border-none outline-none text-text-primary font-medium"
        placeholder="Diagram title"
      />
      <textarea
        value={mermaid}
        onChange={(e) => onUpdate({ mermaid: e.target.value })}
        className="w-full min-h-[150px] bg-background border border-border rounded p-3 font-mono text-sm text-text-primary resize-y"
        placeholder="Mermaid diagram code..."
      />
      <p className="text-xs text-text-tertiary">
        Use Mermaid.js syntax. Example: flowchart TD, sequenceDiagram, etc.
      </p>
    </div>
  );
}

function TableEditor({
  title,
  headers,
  rows,
  onUpdate,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  onUpdate: (updates: { title?: string; headers?: string[]; rows?: string[][] }) => void;
}) {
  const addColumn = () => {
    onUpdate({
      headers: [...headers, ""],
      rows: rows.map((row) => [...row, ""]),
    });
  };

  const removeColumn = (index: number) => {
    if (headers.length <= 1) return;
    onUpdate({
      headers: headers.filter((_, i) => i !== index),
      rows: rows.map((row) => row.filter((_, i) => i !== index)),
    });
  };

  const addRow = () => {
    onUpdate({
      rows: [...rows, headers.map(() => "")],
    });
  };

  const removeRow = (index: number) => {
    if (rows.length <= 1) return;
    onUpdate({
      rows: rows.filter((_, i) => i !== index),
    });
  };

  const updateHeader = (index: number, value: string) => {
    const newHeaders = [...headers];
    newHeaders[index] = value;
    onUpdate({ headers: newHeaders });
  };

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    const newRows = rows.map((row, ri) =>
      ri === rowIndex
        ? row.map((cell, ci) => (ci === colIndex ? value : cell))
        : row
    );
    onUpdate({ rows: newRows });
  };

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        className="w-full bg-transparent border-none outline-none text-text-primary font-medium"
        placeholder="Table title"
      />

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {headers.map((header, i) => (
                <th key={i} className="border border-border p-0">
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={header}
                      onChange={(e) => updateHeader(i, e.target.value)}
                      className="flex-1 px-2 py-1.5 bg-transparent text-sm font-medium text-text-primary"
                      placeholder="Header"
                    />
                    {headers.length > 1 && (
                      <button
                        onClick={() => removeColumn(i)}
                        className="p-1 text-text-tertiary hover:text-error"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="border border-border p-1 w-8">
                <button
                  onClick={addColumn}
                  className="p-1 text-text-tertiary hover:text-text-primary"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} className="border border-border p-0">
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => updateCell(ri, ci, e.target.value)}
                      className="w-full px-2 py-1.5 bg-transparent text-sm text-text-primary"
                      placeholder="—"
                    />
                  </td>
                ))}
                <td className="border border-border p-1 w-8">
                  {rows.length > 1 && (
                    <button
                      onClick={() => removeRow(ri)}
                      className="p-1 text-text-tertiary hover:text-error"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={addRow}
        className="text-xs text-text-tertiary hover:text-text-secondary flex items-center gap-1"
      >
        <Plus className="w-3 h-3" />
        Add row
      </button>
    </div>
  );
}

function FlashcardEditor({
  front,
  back,
  onUpdate,
}: {
  front: string;
  back: string;
  onUpdate: (updates: { front?: string; back?: string }) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-xs text-text-tertiary mb-1">Front (Question)</label>
        <textarea
          value={front}
          onChange={(e) => onUpdate({ front: e.target.value })}
          className="w-full min-h-[80px] bg-background border border-border rounded p-2 text-sm text-text-primary resize-y"
          placeholder="Question or term..."
        />
      </div>
      <div>
        <label className="block text-xs text-text-tertiary mb-1">Back (Answer)</label>
        <textarea
          value={back}
          onChange={(e) => onUpdate({ back: e.target.value })}
          className="w-full min-h-[80px] bg-background border border-border rounded p-2 text-sm text-text-primary resize-y"
          placeholder="Answer or definition..."
        />
      </div>
    </div>
  );
}

function SummaryEditor({
  points,
  onUpdate,
}: {
  points: string[];
  onUpdate: (points: string[]) => void;
}) {
  const addPoint = () => {
    onUpdate([...points, ""]);
  };

  const removePoint = (index: number) => {
    if (points.length <= 1) return;
    onUpdate(points.filter((_, i) => i !== index));
  };

  const updatePoint = (index: number, value: string) => {
    const newPoints = [...points];
    newPoints[index] = value;
    onUpdate(newPoints);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs text-text-tertiary mb-2">Key Takeaways</label>
      {points.map((point, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="text-text-tertiary mt-2">•</span>
          <input
            type="text"
            value={point}
            onChange={(e) => updatePoint(i, e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-text-primary"
            placeholder="Key point..."
          />
          {points.length > 1 && (
            <button
              onClick={() => removePoint(i)}
              className="p-1 text-text-tertiary hover:text-error"
            >
              <Minus className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
      <button
        onClick={addPoint}
        className="text-xs text-text-tertiary hover:text-text-secondary flex items-center gap-1 mt-2"
      >
        <Plus className="w-3 h-3" />
        Add point
      </button>
    </div>
  );
}
