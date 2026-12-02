export interface Lesson {
  id: string;
  title: string;
  unit: string; // the path unit this lesson opens
  summary: string;
  body: string; // light markdown: paragraphs, "- " bullets, "### " headings, **bold**, {漢字|かな} furigana
  check: [question: string, options: string[], answer: number, explanation: string][];
}
