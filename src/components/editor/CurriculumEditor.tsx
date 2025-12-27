"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { ArrowLeft, GripVertical, Plus, Check, Loader2, AlertCircle } from "lucide-react";
import { ModuleEditor } from "./ModuleEditor";
import { LessonEditorModal } from "./LessonEditorModal";
import type { Module, Lesson } from "@/db/schema";

type SaveStatus = "saved" | "saving" | "error";

interface CurriculumEditorProps {
  curriculum: {
    id: string;
    title: string;
    description: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    tags: string[];
    modules: Module[];
  };
}

export function CurriculumEditor({ curriculum: initialCurriculum }: CurriculumEditorProps) {
  const router = useRouter();
  const [curriculum, setCurriculum] = useState(initialCurriculum);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [editingLesson, setEditingLesson] = useState<{
    moduleId: string;
    lesson: Lesson;
  } | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);

  // Auto-save with debounce
  const saveCurriculum = useCallback(async () => {
    setSaveStatus("saving");
    try {
      const res = await fetch(`/api/curricula/${curriculum.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: curriculum.title,
          description: curriculum.description,
          difficulty: curriculum.difficulty,
          tags: curriculum.tags,
          modules: curriculum.modules,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to save");
      }

      setSaveStatus("saved");
    } catch (error) {
      console.error("Save error:", error);
      setSaveStatus("error");
    }
  }, [curriculum]);

  useEffect(() => {
    // Skip auto-save on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout for auto-save
    saveTimeoutRef.current = setTimeout(() => {
      saveCurriculum();
    }, 1500);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [curriculum, saveCurriculum]);

  // Handle module reordering
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === "module") {
      const newModules = Array.from(curriculum.modules);
      const [removed] = newModules.splice(source.index, 1);
      newModules.splice(destination.index, 0, removed);

      // Update order numbers
      const reorderedModules = newModules.map((mod, idx) => ({
        ...mod,
        order: idx + 1,
      }));

      setCurriculum({ ...curriculum, modules: reorderedModules });
    } else if (type === "lesson") {
      // Lesson reordering within a module
      const moduleId = source.droppableId.replace("lessons-", "");
      const newModules = curriculum.modules.map((mod) => {
        if (mod.id !== moduleId) return mod;

        const newLessons = Array.from(mod.lessons);
        const [removed] = newLessons.splice(source.index, 1);
        newLessons.splice(destination.index, 0, removed);

        // Update order numbers
        const reorderedLessons = newLessons.map((lesson, idx) => ({
          ...lesson,
          order: idx + 1,
        }));

        return { ...mod, lessons: reorderedLessons };
      });

      setCurriculum({ ...curriculum, modules: newModules });
    }
  };

  // Module CRUD
  const updateModule = (moduleId: string, updates: Partial<Module>) => {
    setCurriculum({
      ...curriculum,
      modules: curriculum.modules.map((mod) =>
        mod.id === moduleId ? { ...mod, ...updates } : mod
      ),
    });
  };

  const addModule = () => {
    const newModule: Module = {
      id: `mod_${Date.now()}`,
      title: "New Module",
      description: "Module description",
      order: curriculum.modules.length + 1,
      lessons: [],
    };
    setCurriculum({
      ...curriculum,
      modules: [...curriculum.modules, newModule],
    });
  };

  const deleteModule = (moduleId: string) => {
    setCurriculum({
      ...curriculum,
      modules: curriculum.modules
        .filter((mod) => mod.id !== moduleId)
        .map((mod, idx) => ({ ...mod, order: idx + 1 })),
    });
  };

  // Lesson CRUD
  const addLesson = (moduleId: string) => {
    const module = curriculum.modules.find((m) => m.id === moduleId);
    if (!module) return;

    const newLesson: Lesson = {
      id: `les_${Date.now()}`,
      title: "New Lesson",
      order: module.lessons.length + 1,
      estimatedMinutes: 10,
      content: null,
      quiz: null,
      status: "pending",
      runId: null,
    };

    setCurriculum({
      ...curriculum,
      modules: curriculum.modules.map((mod) =>
        mod.id === moduleId
          ? { ...mod, lessons: [...mod.lessons, newLesson] }
          : mod
      ),
    });
  };

  const updateLesson = (moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
    setCurriculum({
      ...curriculum,
      modules: curriculum.modules.map((mod) =>
        mod.id === moduleId
          ? {
              ...mod,
              lessons: mod.lessons.map((lesson) =>
                lesson.id === lessonId ? { ...lesson, ...updates } : lesson
              ),
            }
          : mod
      ),
    });
  };

  const deleteLesson = (moduleId: string, lessonId: string) => {
    setCurriculum({
      ...curriculum,
      modules: curriculum.modules.map((mod) =>
        mod.id === moduleId
          ? {
              ...mod,
              lessons: mod.lessons
                .filter((lesson) => lesson.id !== lessonId)
                .map((lesson, idx) => ({ ...lesson, order: idx + 1 })),
            }
          : mod
      ),
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href={`/curriculum/${curriculum.id}`}
            className="inline-flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back to curriculum</span>
          </Link>

          <div className="flex items-center gap-2 text-sm">
            {saveStatus === "saving" && (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-text-tertiary" />
                <span className="text-text-tertiary">Saving...</span>
              </>
            )}
            {saveStatus === "saved" && (
              <>
                <Check className="w-4 h-4 text-success" />
                <span className="text-text-tertiary">Saved</span>
              </>
            )}
            {saveStatus === "error" && (
              <>
                <AlertCircle className="w-4 h-4 text-error" />
                <span className="text-error">Error saving</span>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Curriculum Meta */}
        <div className="mb-8">
          <input
            type="text"
            value={curriculum.title}
            onChange={(e) => setCurriculum({ ...curriculum, title: e.target.value })}
            className="w-full text-3xl font-serif bg-transparent border-none outline-none text-text-primary placeholder:text-text-tertiary focus:ring-0"
            placeholder="Curriculum title"
          />
          <textarea
            value={curriculum.description}
            onChange={(e) => setCurriculum({ ...curriculum, description: e.target.value })}
            className="w-full mt-2 text-text-secondary bg-transparent border-none outline-none resize-none focus:ring-0"
            placeholder="Description"
            rows={2}
          />

          <div className="flex items-center gap-4 mt-4">
            <select
              value={curriculum.difficulty}
              onChange={(e) =>
                setCurriculum({
                  ...curriculum,
                  difficulty: e.target.value as "beginner" | "intermediate" | "advanced",
                })
              }
              className="text-sm bg-surface border border-border rounded px-3 py-1.5 text-text-primary"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Modules */}
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="modules" type="module">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-6"
              >
                {curriculum.modules.map((module, index) => (
                  <Draggable key={module.id} draggableId={module.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`${snapshot.isDragging ? "shadow-lg" : ""}`}
                      >
                        <ModuleEditor
                          module={module}
                          dragHandleProps={provided.dragHandleProps}
                          onUpdate={(updates) => updateModule(module.id, updates)}
                          onDelete={() => deleteModule(module.id)}
                          onAddLesson={() => addLesson(module.id)}
                          onEditLesson={(lesson) =>
                            setEditingLesson({ moduleId: module.id, lesson })
                          }
                          onDeleteLesson={(lessonId) => deleteLesson(module.id, lessonId)}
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

        {/* Add Module Button */}
        <button
          onClick={addModule}
          className="w-full mt-6 py-4 border-2 border-dashed border-border rounded-lg text-text-tertiary hover:text-text-secondary hover:border-border-hover transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Module</span>
        </button>
      </div>

      {/* Lesson Editor Modal */}
      {editingLesson && (
        <LessonEditorModal
          lesson={editingLesson.lesson}
          onClose={() => setEditingLesson(null)}
          onSave={(updates) => {
            updateLesson(editingLesson.moduleId, editingLesson.lesson.id, updates);
            setEditingLesson(null);
          }}
        />
      )}
    </div>
  );
}
