"use client";

import { Plus, Trash2, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import type { Quiz } from "@/db/schema";

interface QuizEditorProps {
  quiz: Quiz | null;
  onUpdate: (quiz: Quiz | null) => void;
}

export function QuizEditor({ quiz, onUpdate }: QuizEditorProps) {
  const questions = quiz?.questions || [];

  const addQuestion = () => {
    const newQuestion = {
      id: `q${Date.now()}`,
      question: "",
      options: ["", "", "", ""],
      correctIndex: 0,
    };
    onUpdate({
      questions: [...questions, newQuestion],
    });
  };

  const updateQuestion = (
    index: number,
    updates: Partial<(typeof questions)[0]>
  ) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], ...updates };
    onUpdate({ questions: newQuestions });
  };

  const deleteQuestion = (index: number) => {
    onUpdate({
      questions: questions.filter((_, i) => i !== index),
    });
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const newQuestions = Array.from(questions);
    const [removed] = newQuestions.splice(result.source.index, 1);
    newQuestions.splice(result.destination.index, 0, removed);
    onUpdate({ questions: newQuestions });
  };

  if (questions.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-text-tertiary text-sm mb-4">No quiz questions yet</p>
        <button
          onClick={addQuestion}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-surface border border-border rounded hover:border-border-hover transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Question
        </button>
      </div>
    );
  }

  return (
    <div>
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="questions">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-4"
            >
              {questions.map((question, index) => (
                <Draggable
                  key={question.id}
                  draggableId={question.id}
                  index={index}
                >
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={`bg-surface border border-border rounded-lg p-4 ${
                        snapshot.isDragging ? "shadow-lg" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          {...provided.dragHandleProps}
                          className="mt-1 cursor-grab active:cursor-grabbing text-text-tertiary hover:text-text-secondary"
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-medium text-text-tertiary">
                              Question {index + 1}
                            </span>
                            <button
                              onClick={() => deleteQuestion(index)}
                              className="p-1 text-text-tertiary hover:text-error transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <textarea
                            value={question.question}
                            onChange={(e) =>
                              updateQuestion(index, { question: e.target.value })
                            }
                            className="w-full bg-background border border-border rounded p-2 text-sm text-text-primary resize-none mb-3"
                            placeholder="Enter your question..."
                            rows={2}
                          />

                          <div className="space-y-2">
                            {question.options.map((option, optIndex) => (
                              <div key={optIndex} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`correct-${question.id}`}
                                  checked={question.correctIndex === optIndex}
                                  onChange={() =>
                                    updateQuestion(index, { correctIndex: optIndex })
                                  }
                                  className="w-4 h-4 accent-success"
                                />
                                <input
                                  type="text"
                                  value={option}
                                  onChange={(e) => {
                                    const newOptions = [...question.options];
                                    newOptions[optIndex] = e.target.value;
                                    updateQuestion(index, { options: newOptions });
                                  }}
                                  className="flex-1 bg-background border border-border rounded px-2 py-1 text-sm text-text-primary"
                                  placeholder={`Option ${optIndex + 1}`}
                                />
                              </div>
                            ))}
                          </div>
                          <p className="text-xs text-text-tertiary mt-2">
                            Select the radio button next to the correct answer
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <button
        onClick={addQuestion}
        className="w-full mt-4 py-2 border border-dashed border-border rounded text-sm text-text-tertiary hover:text-text-secondary hover:border-border-hover transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Question
      </button>
    </div>
  );
}
