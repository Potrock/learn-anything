import { streamText, Output } from "ai";
import { curriculumSchema, generateCurriculumRequestSchema } from "@/lib/ai/schemas";
import {
  CURRICULUM_SYSTEM_PROMPT,
  CURRICULUM_USER_PROMPT,
} from "@/lib/ai/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = generateCurriculumRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { topic } = parsed.data;

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    output: Output.object({ schema: curriculumSchema }),
    system: CURRICULUM_SYSTEM_PROMPT,
    prompt: CURRICULUM_USER_PROMPT(topic),
    onError({ error }) {
      console.error("Curriculum generation error:", error);
    },
  });

  return result.toTextStreamResponse();
}
