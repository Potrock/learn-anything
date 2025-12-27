"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./Button";
import { BlockRenderer } from "./lesson-blocks";
import type { LessonBlock, LessonContent as LessonContentType, PreviousLessonContext } from "@/lib/ai/schemas";
import Link from "next/link";

interface LessonContentProps {
  curriculumId: string;
  curriculumTitle: string;
  moduleTitle: string;
  lessonId: string;
  lessonTitle: string;
  previousLessons: PreviousLessonContext[];
  initialContent: string | null;
  lessonStatus: "pending" | "generating" | "complete" | "failed";
}

export function LessonContent({
  curriculumId,
  curriculumTitle,
  moduleTitle,
  lessonId,
  lessonTitle,
  previousLessons,
  initialContent,
  lessonStatus,
}: LessonContentProps) {
  const router = useRouter();
  const [content, setContent] = useState<Partial<LessonContentType>>(() => {
    if (initialContent) {
      try {
        return JSON.parse(initialContent) as LessonContentType;
      } catch {
        return {};
      }
    }
    return {};
  });
  const [isLoading, setIsLoading] = useState(lessonStatus === "pending" || lessonStatus === "generating");
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);
  const eventIndexRef = useRef(0);

  useEffect(() => {
    // If content already exists, don't generate
    if (initialContent || hasStarted.current) return;
    hasStarted.current = true;

    const startAndStream = async () => {
      try {
        // Start the workflow (or get existing runId if already generating)
        const startRes = await fetch("/api/lesson/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            curriculumId,
            lessonId,
            curriculumTitle,
            moduleTitle,
            lessonTitle,
            previousLessons,
          }),
        });

        if (!startRes.ok) {
          throw new Error("Failed to start lesson generation");
        }

        const { status } = await startRes.json();

        if (status === "complete") {
          // Lesson was already generated, refresh to get content
          router.refresh();
          return;
        }

        // Connect to the stream
        await connectToStream();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to generate lesson");
        setIsLoading(false);
      }
    };

    const connectToStream = async () => {
      try {
        const res = await fetch(
          `/api/lesson/${curriculumId}/${lessonId}/stream?startIndex=${eventIndexRef.current}`
        );

        if (!res.ok) {
          const data = await res.json();
          if (data.error === "Lesson already complete") {
            router.refresh();
            return;
          }
          throw new Error(data.error || "Failed to connect to stream");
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
                setContent(event.content);
              } else if (event.type === "complete") {
                setIsLoading(false);
                router.refresh();
                return;
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }

        setIsLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Stream connection failed");
        setIsLoading(false);
      }
    };

    // If already generating, just connect to stream
    if (lessonStatus === "generating") {
      connectToStream();
    } else {
      startAndStream();
    }
  }, [curriculumId, lessonId, curriculumTitle, moduleTitle, lessonTitle, previousLessons, initialContent, lessonStatus, router]);

  const blocks = content?.blocks || [];
  const isComplete = !!initialContent || (!isLoading && blocks.length > 0);

  if (error) {
    return (
      <div className="p-4 bg-surface border border-error/20 rounded text-error text-sm">
        {error}
      </div>
    );
  }

  if (isLoading && blocks.length === 0) {
    return (
      <div className="flex items-center gap-3 py-8">
        <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
        <span className="text-text-secondary">Generating lesson content...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-6">
        {blocks.map((block, index) => (
          <BlockRenderer key={index} block={block as LessonBlock} />
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 mt-6">
          <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
          <span className="text-sm text-text-tertiary">Generating...</span>
        </div>
      )}

      {/* Complete & Take Quiz button */}
      {isComplete && !isLoading && (
        <div className="mt-12 pt-8 border-t border-border">
          <Link href={`/curriculum/${curriculumId}/lesson/${lessonId}/quiz`}>
            <Button className="w-full md:w-auto">
              Complete & Take Quiz
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
