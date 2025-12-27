"use client";

import { useState } from "react";
import { Droppable, Draggable, DraggableProvidedDragHandleProps } from "@hello-pangea/dnd";
import { GripVertical, Plus, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import type { Module, Lesson } from "@/db/schema";

interface ModuleEditorProps {
  module: Module;
  dragHandleProps: DraggableProvidedDragHandleProps | null | undefined;
  onUpdate: (updates: Partial<Module>) => void;
  onDelete: () => void;
  onAddLesson: () => void;
  onEditLesson: (lesson: Lesson) => void;
  onDeleteLesson: (lessonId: string) => void;
}

export function ModuleEditor({
  module,
  dragHandleProps,
  onUpdate,
  onDelete,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
}: ModuleEditorProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      {/* Module Header */}
      <div className="flex items-start gap-3 p-4 border-b border-border">
        <div
          {...dragHandleProps}
          className="mt-1 cursor-grab active:cursor-grabbing text-text-tertiary hover:text-text-secondary"
        >
          <GripVertical className="w-5 h-5" />
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-1 text-text-tertiary hover:text-text-secondary"
        >
          {isExpanded ? (
            <ChevronDown className="w-5 h-5" />
          ) : (
            <ChevronRight className="w-5 h-5" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={module.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className="w-full text-lg font-medium bg-transparent border-none outline-none text-text-primary placeholder:text-text-tertiary"
            placeholder="Module title"
          />
          <textarea
            value={module.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
            className="w-full mt-1 text-sm text-text-secondary bg-transparent border-none outline-none resize-none"
            placeholder="Module description"
            rows={1}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-text-tertiary">
            {module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"}
          </span>

          {showDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onDelete();
                  setShowDeleteConfirm(false);
                }}
                className="text-xs text-error hover:underline"
              >
                Confirm
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-xs text-text-tertiary hover:underline"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-1 text-text-tertiary hover:text-error transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lessons */}
      {isExpanded && (
        <div className="p-4">
          <Droppable droppableId={`lessons-${module.id}`} type="lesson">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-2"
              >
                {module.lessons.map((lesson, index) => (
                  <Draggable
                    key={lesson.id}
                    draggableId={lesson.id}
                    index={index}
                  >
                    {(provided, snapshot) => (
                      <LessonItem
                        lesson={lesson}
                        provided={provided}
                        isDragging={snapshot.isDragging}
                        onEdit={() => onEditLesson(lesson)}
                        onDelete={() => onDeleteLesson(lesson.id)}
                      />
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>

          {/* Add Lesson Button */}
          <button
            onClick={onAddLesson}
            className="w-full mt-3 py-2 border border-dashed border-border rounded text-sm text-text-tertiary hover:text-text-secondary hover:border-border-hover transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lesson</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface LessonItemProps {
  lesson: Lesson;
  provided: any;
  isDragging: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function LessonItem({ lesson, provided, isDragging, onEdit, onDelete }: LessonItemProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      className={`flex items-center gap-3 p-3 bg-background border border-border rounded hover:border-border-hover transition-colors ${
        isDragging ? "shadow-lg" : ""
      }`}
    >
      <div
        {...provided.dragHandleProps}
        className="cursor-grab active:cursor-grabbing text-text-tertiary hover:text-text-secondary"
      >
        <GripVertical className="w-4 h-4" />
      </div>

      <button
        onClick={onEdit}
        className="flex-1 text-left text-sm text-text-primary hover:text-accent transition-colors"
      >
        {lesson.title}
      </button>

      <span className="text-xs text-text-tertiary">{lesson.estimatedMinutes} min</span>

      <span
        className={`text-xs px-2 py-0.5 rounded ${
          lesson.status === "complete"
            ? "bg-success/10 text-success"
            : lesson.status === "generating"
            ? "bg-accent/10 text-accent"
            : "bg-border text-text-tertiary"
        }`}
      >
        {lesson.status}
      </span>

      {showDeleteConfirm ? (
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              onDelete();
              setShowDeleteConfirm(false);
            }}
            className="text-xs text-error hover:underline"
          >
            Delete
          </button>
          <button
            onClick={() => setShowDeleteConfirm(false)}
            className="text-xs text-text-tertiary hover:underline"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="p-1 text-text-tertiary hover:text-error transition-colors"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
