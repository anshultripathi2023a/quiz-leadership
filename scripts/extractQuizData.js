const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");

const pdfPath =
  process.argv[2] || "C:/Users/Anushka/Documents/Leadership/All_Quiz.pdf";
const outPath = path.join(__dirname, "..", "src", "quizData.js");

const isNoiseLine = (line) =>
  !line ||
  /^--\s*\d+\s+of\s+\d+\s*--$/i.test(line) ||
  /^\d+\s*\|\s*(?:P\s*a\s*g\s*e|Page)$/i.test(line) ||
  /^\*{5,}/.test(line) ||
  /^NPTEL Online Certification Course$/i.test(line) ||
  /^Indian Institute of Technology Roorkee$/i.test(line) ||
  /^Course Name:/i.test(line) ||
  /^Instructor:/i.test(line);

const cleanText = (value) =>
  value.replace(/\s+/g, " ").replace(/\s+([?.!,;:])/g, "$1").trim();

function parseWeek(block, week) {
  const answerMarker = block.search(
    /Answer(?:s|\s+keys)?:|Question(?: Number)? Correct Option/i,
  );
  if (answerMarker < 0) {
    throw new Error(`Missing answer key for week ${week}`);
  }

  const questionPart = block.slice(0, answerMarker);
  const answerPart = block.slice(answerMarker);
  const answers = new Map();

  for (const match of answerPart.matchAll(
    /\b(\d{1,2})(?:\.|\s+)\s*\(?([A-Da-d])\)?/g,
  )) {
    answers.set(Number(match[1]), match[2].toUpperCase());
  }

  const lines = questionPart
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => !isNoiseLine(line));

  const questions = [];
  let current = null;
  let currentOption = null;

  const pushCurrent = () => {
    if (!current) return;

    current.question = cleanText(current.question.join(" "));
    current.options = current.options.map((option) => ({
      ...option,
      text: cleanText(option.text.join(" ")),
    }));
    current.correctOption = answers.get(current.number);
    current.correctAnswer =
      current.options.find((option) => option.key === current.correctOption)
        ?.text || "";
    questions.push(current);
  };

  for (const line of lines) {
    const questionMatch = line.match(/^(\d{1,2})\.\s*(.*)$/);
    if (questionMatch) {
      pushCurrent();
      const questionNumber = Number(questionMatch[1]);
      current = {
        id: `w${String(week).padStart(2, "0")}-q${String(
          questionNumber,
        ).padStart(2, "0")}`,
        number: questionNumber,
        question: [questionMatch[2]],
        options: [],
      };
      currentOption = null;
      continue;
    }

    if (!current) continue;

    const optionMatch = line.match(
      /^(?:\(([A-Da-d])\)|([A-Da-d])[\).])\s*(.*)$/,
    );
    if (optionMatch) {
      currentOption = {
        key: (optionMatch[1] || optionMatch[2]).toUpperCase(),
        text: [optionMatch[3]],
      };
      current.options.push(currentOption);
      continue;
    }

    if (currentOption) {
      currentOption.text.push(line);
    } else {
      current.question.push(line);
    }
  }

  pushCurrent();

  if (questions.length !== 10) {
    throw new Error(`Week ${week} question count ${questions.length}`);
  }
  if (answers.size !== 10) {
    throw new Error(`Week ${week} answer count ${answers.size}`);
  }

  for (const question of questions) {
    if (question.options.length < 2) {
      throw new Error(
        `Week ${week} question ${question.number} has ${question.options.length} options`,
      );
    }
    if (!question.correctAnswer) {
      throw new Error(
        `Week ${week} question ${question.number} missing correct answer ${question.correctOption}`,
      );
    }
  }

  return questions;
}

async function main() {
  const parser = new PDFParse({ data: fs.readFileSync(pdfPath) });
  const result = await parser.getText();
  const text = result.text.replace(/\r/g, "");

  const headings = [
    ...text.matchAll(/WEEK\s+(\d{1,2}):\s*ASSIGNMENT\s+(\d{1,2})/gi),
  ].map((match) => ({
    week: Number(match[1]),
    assignment: Number(match[2]),
    index: match.index,
    end: match.index + match[0].length,
  }));

  if (headings.length !== 12) {
    throw new Error(`Expected 12 weeks, found ${headings.length}`);
  }

  const weeks = headings.map((heading, index) => ({
    week: heading.week,
    title: `Week ${String(heading.week).padStart(2, "0")}`,
    assignment: `Assignment ${String(heading.assignment).padStart(2, "0")}`,
    questions: parseWeek(
      text.slice(heading.end, headings[index + 1]?.index ?? text.length),
      heading.week,
    ),
  }));

  const questionCount = weeks.reduce(
    (count, week) => count + week.questions.length,
    0,
  );

  const content = `// Generated from All_Quiz.pdf. Do not hand-edit question content without checking the source PDF.
export const quizWeeks = ${JSON.stringify(weeks, null, 2)};

export const quizMeta = {
  source: "All_Quiz.pdf",
  weekCount: ${weeks.length},
  questionCount: ${questionCount}
};
`;

  fs.writeFileSync(outPath, content);
  console.log(`Wrote ${path.relative(process.cwd(), outPath)}`);
  console.log(`Weeks: ${weeks.length}`);
  console.log(`Questions: ${questionCount}`);
  for (const week of weeks) {
    console.log(`Week ${week.week}: ${week.questions.length} questions`);
  }

  await parser.destroy();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
