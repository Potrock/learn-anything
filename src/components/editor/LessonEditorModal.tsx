"use client";

import { useState, useEffect } from "react";
import { X, Plus, Eye, EyeOff } from "lucide-react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { BlockEditor } from "./BlockEditor";
import { QuizEditor } from "./QuizEditor";
import { BlockRenderer } from "@/components/lesson-blocks";
import type { Lesson, Quiz } from "@/db/schema";
import type { LessonBlock, LessonContent } from "@/lib/ai/schemas";

interface LessonEditorModalProps {
  lesson: Lesson;
  onClose: () => void;
  onSave: (updates: Partial<Lesson>) => void;
}

type BlockType = "text" | "concept" | "example" | "diagram" | "table" | "flashcard" | "summary";

const BLOCK_TYPES: { type: BlockType; label: string }[] = [
  { type: "text", label: "Text" },
  { type: "concept", label: "Concept" },
  { type: "example", label: "Example" },
  { type: "diagram", label: "Diagram" },
  { type: "table", label: "Table" },
  { type: "flashcard", label: "Flashcard" },
  { type: "summary", label: "Summary" },
];

export function LessonEditorModal({ lesson, onClose, onSave }: LessonEditorModalProps) {
  const [title, setTitle] = useState(lesson.title);
  const [estimatedMinutes, setEstimatedMinutes] = useState(lesson.estimatedMinutes);
  const [blocks, setBlocks] = useState<LessonBlock[]>(() => {
    if (lesson.content) {
      try {
        const parsed = JSON.parse(lesson.content) as LessonContent;
        return parsed.blocks || [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const [quiz, setQuiz] = useState<Quiz | null>(lesson.quiz);
  const [showPreview, setShowPreview] = useState(false);
  const [showBlockMenu, setShowBlockMenu] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleSave = () => {
    const content: LessonContent = { blocks, quiz: quiz || { questions: [] } };
    onSave({
      title,
      estimatedMinutes,
      content: JSON.stringify({ blocks }),
      quiz,
      status: blocks.length > 0 ? "complete" : lesson.status,
    });
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const newBlocks = Array.from(blocks);
    const [removed] = newBlocks.splice(result.source.index, 1);
    newBlocks.splice(result.destination.index, 0, removed);
    setBlocks(newBlocks);
  };

  const addBlock = (type: BlockType) => {
    const newBlock = createEmptyBlock(type);
    setBlocks([...blocks, newBlock]);
    setShowBlockMenu(false);
  };

  const updateBlock = (index: number, updates: Partial<LessonBlock>) => {
    const newBlocks = [...blocks];
    newBlocks[index] = { ...newBlocks[index], ...updates } as LessonBlock;
    setBlocks(newBlocks);
  };

  const deleteBlock = (index: number) => {
    setBlocks(blocks.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-background border border-border rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex-1">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xl font-serif bg-transparent border-none outline-none text-text-primary w-full"
              placeholder="Lesson title"
            />
            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-2 text-sm text-text-secondary">
                <span>Duration:</span>
                <input
                  type="number"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-16 px-2 py-1 bg-surface border border-border rounded text-text-primary"
                  min={1}
                />
                <span>min</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="p-2 text-text-tertiary hover:text-text-primary transition-colors"
              title={showPreview ? "Edit mode" : "Preview mode"}
            >
              {showPreview ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-text-tertiary hover:text-text-primary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {showPreview ? (
            /* Preview Mode */
            <div className="space-y-6">
              {blocks.map((block, index) => (
                <BlockRenderer key={index} block={block} />
              ))}
              {blocks.length === 0 && (
                <p className="text-text-tertiary text-center py-8">
                  No content blocks yet. Switch to edit mode to add content.
                </p>
              )}
            </div>
          ) : (
            /* Edit Mode */
            <>
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="blocks">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="space-y-4"
                    >
                      {blocks.map((block, index) => (
                        <Draggable
                          key={`block-${index}`}
                          draggableId={`block-${index}`}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={snapshot.isDragging ? "shadow-lg" : ""}
                            >
                              <BlockEditor
                                block={block}
                                dragHandleProps={provided.dragHandleProps}
                                onUpdate={(updates) => updateBlock(index, updates)}
                                onDelete={() => deleteBlock(index)}
                              />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>

              {/* Add Block Button */}
              <div className="relative mt-4">
                <button
                  onClick={() => setShowBlockMenu(!showBlockMenu)}
                  className="w-full py-3 border-2 border-dashed border-border rounded-lg text-text-tertiary hover:text-text-secondary hover:border-border-hover transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Block</span>
                </button>

                {showBlockMenu && (
                  <div className="absolute left-0 right-0 mt-2 bg-surface border border-border rounded-lg shadow-lg p-2 z-10">
                    <div className="grid grid-cols-2 gap-1">
                      {BLOCK_TYPES.map(({ type, label }) => (
                        <button
                          key={type}
                          onClick={() => addBlock(type)}
                          className="px-3 py-2 text-sm text-left text-text-secondary hover:bg-border/30 rounded transition-colors"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Quiz Section */}
              <div className="mt-8 pt-6 border-t border-border">
                <h3 className="text-lg font-medium text-text-primary mb-4">Quiz Questions</h3>
                <QuizEditor
                  quiz={quiz}
                  onUpdate={setQuiz}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm bg-accent text-white rounded hover:bg-accent/90 transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function createEmptyBlock(type: BlockType): LessonBlock {
  switch (type) {
    case "text":
      return { type: "text", content: "" };
    case "concept":
      return { type: "concept", title: "", content: "" };
    case "example":
      return { type: "example", title: "", content: "" };
    case "diagram":
      return { type: "diagram", title: "", mermaid: "flowchart TD\n    A[Start] --> B[End]" };
    case "table":
      return { type: "table", title: "", headers: ["Column 1", "Column 2"], rows: [["", ""]] };
    case "flashcard":
      return { type: "flashcard", front: "", back: "" };
    case "summary":
      return { type: "summary", points: [""] };
    default:
      return { type: "text", content: "" };
  }
}
