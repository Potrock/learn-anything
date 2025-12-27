"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import type { CurriculumOutput } from "@/lib/ai/schemas";

interface CurriculumGeneratingProps {
  curriculumId: string;
  initialTopic: string;
}

export function CurriculumGenerating({ curriculumId, initialTopic }: CurriculumGeneratingProps) {
  const router = useRouter();
  const [curriculum, setCurriculum] = useState<Partial<CurriculumOutput>>({
    title: initialTopic,
    description: `Generating curriculum for "${initialTopic}"...`,
  });
  const [error, setError] = useState<string | null>(null);
  const hasConnected = useRef(false);
  const eventIndexRef = useRef(0);

  useEffect(() => {
    if (hasConnected.current) return;
    hasConnected.current = true;

    const connect = async () => {
      try {
        const res = await fetch(`/api/curriculum/${curriculumId}/stream?startIndex=${eventIndexRef.current}`);

        if (!res.ok) {
          const data = await res.json();
          if (data.error === "Curriculum already complete") {
            router.refresh();
            return;
          }
          throw new Error(data.error || "Failed to connect");
        }

        const reader = res.body?.getReader();
        if (!reader) return;

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            eventIndexRef.current++;
            try {
              const event = JSON.parse(line);
              if (event.type === "partial") {
                setCurriculum(event.curriculum);
              } else if (event.type === "complete") {
                router.refresh();
                return;
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Connection failed");
      }
    };

    connect();
  }, [curriculumId, router]);

  const modules = curriculum.modules || [];

  return (
    <>
      {error && (
        <div className="p-4 bg-surface border border-error/20 rounded text-error text-sm mb-8">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 mb-6">
        <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
        <span className="text-sm text-text-secondary">Generating curriculum...</span>
      </div>

      <h1 className="text-3xl font-serif text-text-primary mb-3 min-h-[2.5rem]">
        {curriculum.title || <span className="text-text-tertiary">Creating your curriculum...</span>}
      </h1>

      {curriculum.description && (
        <p className="text-text-secondary mb-6">{curriculum.description}</p>
      )}

      {(curriculum.difficulty || curriculum.estimatedMinutes) && (
        <div className="flex items-center gap-3 text-sm text-text-tertiary mb-8">
          {curriculum.difficulty && <span className="capitalize">{curriculum.difficulty}</span>}
          {curriculum.difficulty && curriculum.estimatedMinutes && <span>·</span>}
          {curriculum.estimatedMinutes && (
            <span>
              {curriculum.estimatedMinutes < 60
                ? `${curriculum.estimatedMinutes} min`
                : `${Math.floor(curriculum.estimatedMinutes / 60)}h`}
            </span>
          )}
          {modules.length > 0 && (
            <>
              <span>·</span>
              <span>{modules.reduce((acc, m) => acc + (m?.lessons?.length || 0), 0)} lessons</span>
            </>
          )}
        </div>
      )}

      <div className="mb-12">
        <button disabled className="px-6 py-3 bg-accent/50 text-background rounded text-sm font-medium cursor-not-allowed">
          Generating...
        </button>
      </div>

      <hr className="border-border mb-8" />

      <div className="space-y-8">
        {modules.map((mod, i) => (
          <div key={i}>
            <h2 className="text-lg font-medium text-text-primary mb-1">
              Module {i + 1}: {mod?.title || "..."}
            </h2>
            {mod?.description && <p className="text-sm text-text-secondary mb-4">{mod.description}</p>}
            {mod?.lessons && mod.lessons.length > 0 && (
              <div className="space-y-2">
                {mod.lessons.map((lesson, j) => (
                  <div key={j} className="flex items-center justify-between p-4 bg-surface border border-border rounded opacity-60">
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded-full border border-text-tertiary" />
                      <span className="text-sm text-text-primary">{lesson?.title || "..."}</span>
                    </div>
                    {lesson?.estimatedMinutes && (
                      <span className="text-xs text-text-tertiary">{lesson.estimatedMinutes} min</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {modules.length < 3 && (
          <div className="space-y-3 animate-pulse">
            <div className="h-6 bg-border/50 rounded w-48" />
            <div className="h-4 bg-border/30 rounded w-64" />
            <div className="space-y-2 mt-4">
              <div className="h-14 bg-border/20 rounded" />
              <div className="h-14 bg-border/20 rounded" />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
