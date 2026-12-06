import type { Assessment, AssessmentStatus, Question, Submission, WeeklyNote } from "@/types/admin";
import { students } from "@/utils/admin-data";

// SAMPLE assignments, tests, submissions and weekly notes for the staff and student portals.
//
// Open and close times are set relative to a `base` time (the current hour) so the sample always has
// something open, something scheduled and something closed. Server pages call sampleBase() after
// connection() and pass the value down, so server and browser build identical data.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The start of the current hour, as a timestamp. */
export const sampleBase = (now = Date.now()) => Math.floor(now / HOUR) * HOUR;

const at = (base: number, offset: number) => new Date(base + offset).toISOString();

const ratioQuiz: Question[] = [
  { id: "q1", type: "multiple-choice", prompt: "Write the ratio 12 : 18 in its simplest form.", options: ["6 : 9", "2 : 3", "3 : 2", "4 : 6"], answer: 1, marks: 2 },
  { id: "q2", type: "multiple-choice", prompt: "GH₵ 40 is shared between Ama and Kofi in the ratio 3 : 5. How much does Kofi get?", options: ["GH₵ 15", "GH₵ 24", "GH₵ 25", "GH₵ 30"], answer: 2, marks: 2 },
  { id: "q3", type: "multiple-choice", prompt: "If 4 pens cost GH₵ 10, how much do 6 pens cost?", options: ["GH₵ 12", "GH₵ 14", "GH₵ 15", "GH₵ 16"], answer: 2, marks: 2 },
  { id: "q4", type: "multiple-choice", prompt: "Which ratio is equivalent to 5 : 2?", options: ["10 : 4", "7 : 4", "2 : 5", "15 : 5"], answer: 0, marks: 2 },
  { id: "q5", type: "short-answer", prompt: "In your own words, explain the difference between a ratio and a fraction.", marks: 2 },
];

const integersQuiz: Question[] = [
  { id: "q1", type: "multiple-choice", prompt: "What is −7 + 12?", options: ["−19", "−5", "5", "19"], answer: 2, marks: 2 },
  { id: "q2", type: "multiple-choice", prompt: "What is (−3) × (−4)?", options: ["−12", "−7", "7", "12"], answer: 3, marks: 2 },
  { id: "q3", type: "multiple-choice", prompt: "Which is the smallest?", options: ["−2", "0", "−9", "3"], answer: 2, marks: 2 },
  { id: "q4", type: "multiple-choice", prompt: "What is 15 − (−5)?", options: ["10", "20", "−10", "−20"], answer: 1, marks: 2 },
  { id: "q5", type: "multiple-choice", prompt: "The temperature is −2 °C and rises by 6 °C. What is it now?", options: ["−8 °C", "4 °C", "8 °C", "−4 °C"], answer: 1, marks: 2 },
];

const comprehension: Question[] = [
  { id: "q1", type: "multiple-choice", prompt: "A synonym for 'diligent' is…", options: ["lazy", "hardworking", "careless", "quiet"], answer: 1, marks: 2 },
  { id: "q2", type: "multiple-choice", prompt: "Choose the correctly punctuated sentence.", options: ["its raining today.", "It's raining today.", "Its' raining today.", "it's raining today"], answer: 1, marks: 2 },
  { id: "q3", type: "short-answer", prompt: "Write one sentence using the word 'although'.", marks: 2 },
];

const becePaper: Question[] = [
  { id: "q1", type: "multiple-choice", prompt: "Simplify 3x + 2y − x + 5y.", options: ["2x + 7y", "4x + 7y", "2x + 3y", "3x + 7y"], answer: 0, marks: 2 },
  { id: "q2", type: "multiple-choice", prompt: "Expand 2(a − 3).", options: ["2a − 3", "2a − 6", "a − 6", "2a + 6"], answer: 1, marks: 2 },
  { id: "q3", type: "multiple-choice", prompt: "Factorise x² + 5x + 6.", options: ["(x + 1)(x + 6)", "(x + 2)(x + 3)", "(x − 2)(x − 3)", "(x + 5)(x + 1)"], answer: 1, marks: 2 },
  { id: "q4", type: "short-answer", prompt: "Solve 3x − 4 = 11. Show your working.", marks: 4 },
];

const marks = (qs: Question[]) => qs.reduce((a, q) => a + q.marks, 0);

export function sampleAssessments(base: number): Assessment[] {
  return [
    {
      id: "as1", kind: "Test", title: "Ratio and proportion quiz", classId: "jhs1", subjectId: "math", teacherId: "t13",
      instructions: "Answer all five questions. You have 20 minutes once you press Start. Your answers save as you go.",
      opensAt: at(base, -1 * HOUR), closesAt: at(base, 3 * HOUR), published: true, durationMinutes: 20,
      totalMarks: marks(ratioQuiz), questions: ratioQuiz, attachments: [],
    },
    {
      id: "as2", kind: "Assignment", title: "Fractions in everyday life", classId: "jhs1", subjectId: "math", teacherId: "t13",
      instructions: "Write five word problems that use fractions from things you see at home or in the market, then solve each one. Show all your working.",
      opensAt: at(base, -2 * DAY), closesAt: at(base, 2 * DAY), published: true, allowLate: true,
      totalMarks: 20, questions: [], attachments: [{ name: "Fractions worksheet.pdf", size: "240 KB" }],
    },
    {
      id: "as3", kind: "Assignment", title: "States of matter poster", classId: "jhs1", subjectId: "sci", teacherId: "t14",
      instructions: "Make a poster that explains solids, liquids and gases with one example of each from your home. Take a clear photo and upload it.",
      opensAt: at(base, -1 * DAY), closesAt: at(base, 4 * DAY), published: true, allowLate: false,
      totalMarks: 15, questions: [], attachments: [],
    },
    {
      id: "as4", kind: "Test", title: "Comprehension and grammar check", classId: "jhs1", subjectId: "eng", teacherId: "t15",
      instructions: "Three short questions. You have 15 minutes once you start.",
      opensAt: at(base, 1 * DAY), closesAt: at(base, 1 * DAY + 4 * HOUR), published: true, durationMinutes: 15,
      totalMarks: marks(comprehension), questions: comprehension, attachments: [],
    },
    {
      id: "as5", kind: "Assignment", title: "Sets and Venn diagrams", classId: "jhs1", subjectId: "math", teacherId: "t13",
      instructions: "Complete exercise 4B, questions 1–10, and draw a Venn diagram for question 7.",
      opensAt: at(base, -10 * DAY), closesAt: at(base, -3 * DAY), published: true, allowLate: false,
      totalMarks: 20, questions: [], attachments: [],
    },
    {
      id: "as6", kind: "Test", title: "Integers quiz", classId: "jhs1", subjectId: "math", teacherId: "t13",
      instructions: "Five questions on adding, subtracting and multiplying integers. 15 minutes.",
      opensAt: at(base, -9 * DAY), closesAt: at(base, -7 * DAY), published: true, durationMinutes: 15,
      totalMarks: marks(integersQuiz), questions: integersQuiz, attachments: [],
    },
    {
      id: "as7", kind: "Assignment", title: "Map of my community", classId: "jhs1", subjectId: "soc", teacherId: "t12",
      instructions: "Draw a simple map of the area around your home and label five important places.",
      opensAt: at(base, -8 * DAY), closesAt: at(base, -2 * DAY), published: true, allowLate: false,
      totalMarks: 10, questions: [], attachments: [],
    },
    {
      id: "as8", kind: "Test", title: "BECE practice: algebra", classId: "jhs3", subjectId: "math", teacherId: "t13",
      instructions: "Four questions in BECE style. You have 30 minutes once you start. Show working for question 4.",
      opensAt: at(base, -3 * HOUR), closesAt: at(base, 1 * DAY), published: true, durationMinutes: 30,
      totalMarks: marks(becePaper), questions: becePaper, attachments: [],
    },
    {
      id: "as9", kind: "Assignment", title: "Linear equations homework", classId: "jhs2", subjectId: "math", teacherId: "t13",
      instructions: "Textbook page 112, questions 1–12.",
      opensAt: at(base, -1 * DAY), closesAt: at(base, 5 * HOUR), published: true, allowLate: true,
      totalMarks: 24, questions: [], attachments: [],
    },
    {
      id: "as10", kind: "Test", title: "End-of-term revision test", classId: "jhs2", subjectId: "math", teacherId: "t13",
      instructions: "",
      opensAt: at(base, 3 * DAY), closesAt: at(base, 3 * DAY + 2 * HOUR), published: false, durationMinutes: 40,
      totalMarks: 0, questions: [], attachments: [],
    },
  ];
}

export function assessmentStatus(a: Pick<Assessment, "published" | "opensAt" | "closesAt">, now: number): AssessmentStatus {
  if (!a.published) return "Draft";
  if (now < Date.parse(a.opensAt)) return "Scheduled";
  if (now >= Date.parse(a.closesAt)) return "Closed";
  return "Open";
}

/** Sample submissions for every learner in the assessment's class. */
export function sampleSubmissions(assessments: Assessment[], base: number): Submission[] {
  return assessments
    .filter((a) => a.published)
    .flatMap((a) => {
      const status = assessmentStatus(a, base);
      const roll = students.filter((s) => s.classId === a.classId && s.status === "Active");
      return roll.map((s, i): Submission => {
        const seed = (i * 7 + a.id.length * 3 + a.title.length) % 10;
        const score = Math.round(a.totalMarks * (0.5 + ((seed * 13) % 50) / 100));
        if (status === "Scheduled") return { assessmentId: a.id, studentId: s.id, state: "Not started" };
        if (status === "Closed") {
          if (seed === 3) return { assessmentId: a.id, studentId: s.id, state: "Missed" };
          return {
            assessmentId: a.id, studentId: s.id, state: seed === 5 ? "Late" : "Submitted",
            submittedAt: at(Date.parse(a.closesAt), -(seed + 1) * HOUR), score, returned: true,
            feedback: score >= a.totalMarks * 0.8 ? "Excellent work." : "Good effort. Review the corrections in class.",
          };
        }
        // Open: roughly half have submitted so far, one or two are part-way through a test.
        if (seed < 4) return { assessmentId: a.id, studentId: s.id, state: "Submitted", submittedAt: at(base, -seed * HOUR - HOUR), score: a.kind === "Test" ? score : undefined };
        if (seed === 4 && a.kind === "Test") return { assessmentId: a.id, studentId: s.id, state: "In progress" };
        return { assessmentId: a.id, studentId: s.id, state: "Not started" };
      });
    });
}

export function sampleWeeklyNotes(): WeeklyNote[] {
  return [
    {
      id: "wn1", week: 14, classId: "jhs1", subjectId: "math", teacherId: "t13", published: true, updatedAt: "2026-12-04T15:00:00",
      title: "Revision: ratio, proportion and fractions",
      summary: "Bring together everything from this term on ratio, proportion and fractions before the examination.",
      keyWords: ["ratio", "proportion", "simplest form", "unitary method"],
      sections: [
        { heading: "What is a ratio?", body: "A ratio compares two or more quantities of the same kind. We write it with a colon, for example 3 : 5. Like fractions, ratios can be simplified by dividing every part by the same number: 12 : 18 becomes 2 : 3 when we divide by 6." },
        { heading: "Sharing in a ratio", body: "To share an amount in the ratio 3 : 5, first add the parts (3 + 5 = 8). Find one part by dividing the amount by 8, then multiply by each share. Example: GH₵ 40 shared 3 : 5 gives one part = GH₵ 5, so the shares are GH₵ 15 and GH₵ 25." },
        { heading: "The unitary method", body: "Find the value of one item first, then multiply. If 4 pens cost GH₵ 10, one pen costs GH₵ 2.50, so 6 pens cost GH₵ 15." },
        { heading: "Practise", body: "Try exercise 6C questions 1–8 in your textbook. Check your answers with a classmate and bring any questions to Monday's lesson." },
      ],
      attachments: [{ name: "Revision sheet - ratio.pdf", size: "180 KB" }],
    },
    {
      id: "wn2", week: 13, classId: "jhs1", subjectId: "math", teacherId: "t13", published: true, updatedAt: "2026-11-27T15:00:00",
      title: "Ratio and proportion",
      summary: "Writing ratios, simplifying them and solving direct proportion problems.",
      keyWords: ["ratio", "equivalent ratio", "direct proportion"],
      sections: [
        { heading: "Equivalent ratios", body: "Multiplying or dividing both parts of a ratio by the same number gives an equivalent ratio. 5 : 2, 10 : 4 and 15 : 6 are all equivalent." },
        { heading: "Direct proportion", body: "Two quantities are in direct proportion when they increase at the same rate. If one doubles, so does the other." },
      ],
      attachments: [],
    },
    {
      id: "wn3", week: 12, classId: "jhs1", subjectId: "math", teacherId: "t13", published: true, updatedAt: "2026-11-20T15:00:00",
      title: "Fractions: operations",
      summary: "Adding, subtracting, multiplying and dividing fractions and mixed numbers.",
      keyWords: ["numerator", "denominator", "mixed number", "reciprocal"],
      sections: [
        { heading: "Adding and subtracting", body: "Make the denominators the same first, then add or subtract the numerators." },
        { heading: "Dividing", body: "To divide by a fraction, multiply by its reciprocal: ½ ÷ ¼ = ½ × 4 = 2." },
      ],
      attachments: [],
    },
    {
      id: "wn4", week: 14, classId: "jhs1", subjectId: "sci", teacherId: "t14", published: true, updatedAt: "2026-12-03T12:00:00",
      title: "States of matter",
      summary: "Solids, liquids and gases, and how matter changes from one state to another.",
      keyWords: ["solid", "liquid", "gas", "melting", "evaporation"],
      sections: [
        { heading: "The three states", body: "Solids keep their shape. Liquids flow and take the shape of their container. Gases spread out to fill any space." },
        { heading: "Changes of state", body: "Heating can melt a solid into a liquid and evaporate a liquid into a gas. Cooling reverses these changes: condensation and freezing." },
      ],
      attachments: [],
    },
    {
      id: "wn5", week: 14, classId: "jhs1", subjectId: "eng", teacherId: "t15", published: true, updatedAt: "2026-12-02T10:00:00",
      title: "Reading for meaning",
      summary: "How to answer comprehension questions using evidence from the passage.",
      keyWords: ["inference", "evidence", "synonym"],
      sections: [
        { heading: "Find the evidence", body: "Underline the part of the passage that answers the question before you write. Use your own words where the question asks you to." },
      ],
      attachments: [],
    },
    {
      id: "wn6", week: 14, classId: "jhs3", subjectId: "math", teacherId: "t13", published: true, updatedAt: "2026-12-04T16:00:00",
      title: "BECE revision: algebra",
      summary: "Simplifying, expanding and factorising expressions; solving linear equations.",
      keyWords: ["expand", "factorise", "like terms"],
      sections: [{ heading: "Like terms", body: "Only terms with the same letters and powers can be added together: 3x + 2x = 5x, but 3x + 2y stays as it is." }],
      attachments: [],
    },
    {
      id: "wn7", week: 15, classId: "jhs1", subjectId: "math", teacherId: "t13", published: false, updatedAt: "2026-12-05T08:00:00",
      title: "Holiday practice pack",
      summary: "Practice questions to keep skills fresh over the holiday.",
      keyWords: [],
      sections: [{ heading: "Questions", body: "[Add the practice questions.]" }],
      attachments: [],
    },
  ];
}

/** "2d 4h", "3h 12m", "12m 05s". */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return "0m 00s";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });

/** Value for a datetime-local input, in Ghana time (GMT, no daylight saving). */
export const toLocalInput = (iso: string) => new Date(iso).toISOString().slice(0, 16);
export const fromLocalInput = (value: string) => new Date(`${value}:00Z`).toISOString();

export type Bucket = "To do" | "Coming up" | "Done" | "Missed";

/** Where an item belongs for a learner, given the current time. */
export function bucketFor(a: Assessment, s: Submission, now: number): Bucket {
  const status = assessmentStatus(a, now);
  if (s.state === "Submitted" || s.state === "Late") return "Done";
  if (status === "Scheduled") return "Coming up";
  if (status === "Open") return "To do";
  return a.kind === "Assignment" && a.allowLate ? "To do" : "Missed";
}
