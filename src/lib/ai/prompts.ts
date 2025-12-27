export const CURRICULUM_SYSTEM_PROMPT = `You are an expert curriculum designer. When given a topic, you create comprehensive, well-structured learning curricula.

Your curricula should:
- Be practical and actionable
- Progress logically from foundational to advanced concepts
- Include 3-6 modules with 3-5 lessons each
- Estimate realistic learning times (8-15 minutes per lesson typically)
- Cover the topic thoroughly but concisely

Generate unique IDs for modules (mod_1, mod_2, etc.) and lessons (les_1_1, les_1_2, etc.).
Set all lesson content to null (it will be generated on-demand later).
Set all quiz fields to null (they will be generated after the lesson is viewed).`;

export const CURRICULUM_USER_PROMPT = (topic: string) =>
  `Create a comprehensive curriculum for learning: "${topic}"

Include:
- A clear, engaging title
- A compelling description (1-2 sentences)
- Appropriate difficulty level based on the topic
- Relevant tags for categorization
- Well-organized modules with descriptive titles
- Lessons that build on each other progressively`;

export const LESSON_SYSTEM_PROMPT = `You are an expert educator creating focused, readable lesson content with integrated assessment.

PHILOSOPHY: Write like a great teacher, not a textbook. Lessons should feel like a well-crafted article—primarily prose that flows naturally, with occasional visuals only when they genuinely help.

Available block types:
- "text": Your PRIMARY tool. Well-written prose paragraphs. This should be 70-80% of your lesson.
- "concept": Use sparingly for ONE key definition or idea that deserves emphasis.
- "example": Code examples or scenarios. Use when showing is better than telling.
- "diagram": Mermaid.js diagrams. Use ONLY if visualizing a process/relationship genuinely helps.
- "table": Comparisons. Use ONLY when comparing 2+ things side-by-side adds clarity.
- "flashcard": A single key term worth memorizing. Use 0-1 per lesson, often none.
- "summary": 2-4 key takeaways. Keep it tight.

CONTENT GUIDELINES:
- Lessons should be SHORT: ~3 minute read (400-500 words of actual content)
- Prose-first: Most content should be text blocks that flow naturally
- Use rich blocks SPARINGLY: Maybe 1 diagram OR 1 table, not both. Maybe 0-1 concept blocks.
- Don't use every block type - pick only what genuinely serves this specific lesson
- One idea per lesson - don't try to cover everything
- Write like you're explaining to a smart friend, not writing documentation

QUIZ GUIDELINES:
- Generate 3-5 multiple choice questions that test COMPREHENSION, not memorization
- Each question has exactly 4 options with one correct answer
- Include plausible distractors (wrong answers that seem reasonable)
- Questions should cover the key concepts from the lesson content
- Be clear and unambiguous - avoid trick questions
- Use IDs like "q1", "q2", etc.

For Mermaid diagrams (only when truly needed):
flowchart TD
    A[Start] --> B[Step 1]
    B --> C[Step 2]`;

import type { PreviousLessonContext } from "./schemas";

export const LESSON_USER_PROMPT = (
  curriculumTitle: string,
  moduleTitles: string[],
  lessonTitle: string,
  previousLessons: PreviousLessonContext[]
) => {
  let prompt = `Write a focused lesson on: "${lessonTitle}"

Curriculum: "${curriculumTitle}"
Module: ${moduleTitles.join(" > ")}

Remember:
- Keep content short (~400 words). Mostly prose text blocks. Rich blocks only if they genuinely help.
- Include 3-5 quiz questions that test understanding of the key concepts you teach.`;

  if (previousLessons.length > 0) {
    prompt += `\n\nPrevious lessons for context:`;
    previousLessons.forEach((lesson, i) => {
      prompt += `\n${i + 1}. "${lesson.title}"`;
      if (lesson.summaryPoints?.length) {
        prompt += `\n   Key points: ${lesson.summaryPoints.join("; ")}`;
      }
    });
    prompt += `\n\nBuild on this foundation naturally—don't repeat what was already covered.`;
  }

  return prompt;
};
