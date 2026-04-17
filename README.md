# Leadership Quiz Application

Standalone React app for practicing the Leadership and Team Effectiveness quiz.

## What It Includes

- Week-wise assessments for Week 01 through Week 12
- Combined assessment with all 120 questions
- Answer selection, progress tracking, score calculation, and answer review
- PDF extraction script for regenerating `src/quizData.js` from `All_Quiz.pdf`

## Run Locally

```powershell
npm install
npm start
```

Open `http://localhost:3000`.

## Regenerate Quiz Data

```powershell
npm run extract:quiz -- C:\Users\Anushka\Documents\Leadership\All_Quiz.pdf
```

The extractor validates that the PDF contains 12 weeks and 120 questions before writing `src/quizData.js`.
