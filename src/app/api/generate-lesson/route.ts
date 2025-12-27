import { streamObject } from "ai";
import { lessonContentSchema, generateLessonRequestSchema } from "@/lib/ai/schemas";
import {
  LESSON_SYSTEM_PROMPT,
  LESSON_USER_PROMPT,
} from "@/lib/ai/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = generateLessonRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { curriculumTitle, moduleTitles, lessonTitle, previousLessons } = parsed.data;

  const result = streamObject({
    model: "anthropic/claude-sonnet-4.5",
    system: LESSON_SYSTEM_PROMPT,
    prompt: LESSON_USER_PROMPT(
      curriculumTitle,
      moduleTitles,
      lessonTitle,
      previousLessons
    ),
    schema: lessonContentSchema,
    onError({ error }) {
      console.error("Lesson generation error:", error);
    },
  });

  return result.toTextStreamResponse();
}
