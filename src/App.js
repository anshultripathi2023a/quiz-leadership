import { useMemo, useState } from "react";
import { quizMeta, quizWeeks } from "./quizData";
import "./App.css";

const combinedMode = "combined";
const optionLetters = ["A", "B", "C", "D"];

const hashString = (value) => {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
};

const orderOptions = (options, questionId, mode, seed) => {
  const orderedOptions =
    mode === "random"
      ? [...options].sort(
          (first, second) =>
            hashString(`${seed}-${questionId}-${first.key}`) -
            hashString(`${seed}-${questionId}-${second.key}`),
        )
      : options;

  return orderedOptions.map((option, index) => ({
    ...option,
    displayKey: mode === "random" ? optionLetters[index] : option.key,
  }));
};

function App() {
  const [selectedMode, setSelectedMode] = useState(combinedMode);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(true);
  const [optionOrder, setOptionOrder] = useState("default");
  const [shuffleSeed, setShuffleSeed] = useState(Date.now());
  const [theme, setTheme] = useState("light");

  const selectedWeek =
    selectedMode === combinedMode
      ? null
      : quizWeeks.find((week) => String(week.week) === selectedMode);

  const activeQuestions = useMemo(() => {
    if (selectedWeek) {
      return selectedWeek.questions.map((question) => ({
        ...question,
        week: selectedWeek.week,
        weekTitle: selectedWeek.title,
      }));
    }

    return quizWeeks.flatMap((week) =>
      week.questions.map((question) => ({
        ...question,
        week: week.week,
        weekTitle: week.title,
      })),
    );
  }, [selectedWeek]);

  const answeredCount = activeQuestions.filter(
    (question) => answers[question.id],
  ).length;
  const correctCount = activeQuestions.filter(
    (question) => answers[question.id] === question.correctOption,
  ).length;
  const scorePercent =
    activeQuestions.length === 0
      ? 0
      : Math.round((correctCount / activeQuestions.length) * 100);
  const modeTitle = selectedWeek ? selectedWeek.title : "Combined Quiz";

  const displayedQuestions = useMemo(
    () =>
      activeQuestions.map((question) => ({
        ...question,
        displayOptions: orderOptions(
          question.options,
          question.id,
          optionOrder,
          shuffleSeed,
        ),
      })),
    [activeQuestions, optionOrder, shuffleSeed],
  );

  const selectMode = (mode) => {
    setSelectedMode(mode);
    setShowResults(false);
  };

  const chooseAnswer = (questionId, optionKey) => {
    setAnswers((current) => ({
      ...current,
      [questionId]: optionKey,
    }));
  };

  const changeOptionOrder = (order) => {
    setOptionOrder(order);
    setShowResults(false);
    if (order === "random") {
      setShuffleSeed(Date.now());
    }
  };

  const reshuffleOptions = () => {
    setShuffleSeed(Date.now());
    setShowResults(false);
  };

  const clearCurrent = () => {
    const activeIds = new Set(activeQuestions.map((question) => question.id));
    setAnswers((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([questionId]) => !activeIds.has(questionId)),
      ),
    );
    setShowResults(false);
  };

  return (
    <main className={`app-shell ${theme === "dark" ? "dark-mode" : "light-mode"}`}>
      <section className="intro-band">
        <div className="intro-copy">
          <p className="eyebrow">Leadership and Team Effectiveness</p>
          <h1>Quiz Assessment</h1>
          <p>
            Practice week by week or attempt the full question bank in one
            combined assessment.
          </p>
        </div>

        <div className="summary-panel" aria-label="Question coverage">
          <span>{quizMeta.weekCount} weeks</span>
          <strong>{quizMeta.questionCount} questions</strong>
          <small>Source: {quizMeta.source}</small>
          <button
            className="theme-toggle"
            type="button"
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === "dark" ? "light" : "dark",
              )
            }
          >
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </section>

      <section className={`assessment-layout ${isNavOpen ? "nav-open" : "nav-closed"}`}>
        <button
          aria-controls="quiz-section-nav"
          aria-expanded={isNavOpen}
          className="nav-toggle"
          type="button"
          onClick={() => setIsNavOpen((current) => !current)}
        >
          {isNavOpen ? "Hide Sections" : "Show Sections"}
        </button>

        <aside className="week-picker" id="quiz-section-nav" aria-label="Quiz modes">
          <button
            className={selectedMode === combinedMode ? "mode-button active" : "mode-button"}
            type="button"
            onClick={() => selectMode(combinedMode)}
          >
            <span>Combined</span>
            <small>{quizMeta.questionCount} questions</small>
          </button>

          {quizWeeks.map((week) => (
            <button
              className={
                selectedMode === String(week.week)
                  ? "mode-button active"
                  : "mode-button"
              }
              key={week.week}
              type="button"
              onClick={() => selectMode(String(week.week))}
            >
              <span>{week.title}</span>
              <small>{week.questions.length} questions</small>
            </button>
          ))}
        </aside>

        <section className="quiz-area" aria-labelledby="quiz-title">
          <div className="quiz-toolbar">
            <div>
              <p className="eyebrow">{selectedWeek?.assignment || "All assignments"}</p>
              <h2 id="quiz-title">{modeTitle}</h2>
            </div>

            <div className="score-strip">
              <span>
                Answered <strong>{answeredCount}</strong> / {activeQuestions.length}
              </span>
              <span>
                Score <strong>{showResults ? `${scorePercent}%` : "--"}</strong>
              </span>
            </div>
          </div>

          <div className="order-panel" aria-label="Option order">
            <span>Option order</span>
            <label>
              <input
                checked={optionOrder === "default"}
                name="option-order"
                type="radio"
                onChange={() => changeOptionOrder("default")}
              />
              Default
            </label>
            <label>
              <input
                checked={optionOrder === "random"}
                name="option-order"
                type="radio"
                onChange={() => changeOptionOrder("random")}
              />
              Randomized
            </label>
            {optionOrder === "random" && (
              <button type="button" onClick={reshuffleOptions}>
                New Shuffle
              </button>
            )}
          </div>

          <div className="progress-track" aria-hidden="true">
            <span
              style={{
                width: `${(answeredCount / activeQuestions.length) * 100}%`,
              }}
            />
          </div>

          <div className="question-list">
            {displayedQuestions.map((question, index) => {
              const selectedAnswer = answers[question.id];
              const isAnswered = Boolean(selectedAnswer);
              const isCorrect = selectedAnswer === question.correctOption;
              const displayedCorrectOption =
                question.displayOptions.find(
                  (option) => option.key === question.correctOption,
                )?.displayKey || question.correctOption;
              const resultClass =
                showResults && isAnswered
                  ? isCorrect
                    ? "correct"
                    : "incorrect"
                  : "";

              return (
                <article className={`question-card ${resultClass}`} key={question.id}>
                  <div className="question-heading">
                    <span>
                      {question.weekTitle} - Q{question.number}
                    </span>
                    <strong>{index + 1}</strong>
                  </div>

                  <h3>{question.question}</h3>

                  <fieldset>
                    <legend className="sr-only">
                      Select an answer for question {index + 1}
                    </legend>
                    {question.displayOptions.map((option) => {
                      const isSelected = selectedAnswer === option.key;
                      const isAnswer = question.correctOption === option.key;
                      const optionClass =
                        showResults && isAnswer
                          ? "answer-option correct-answer"
                          : showResults && isSelected && !isAnswer
                            ? "answer-option wrong-answer"
                            : "answer-option";

                      return (
                        <label className={optionClass} key={`${question.id}-${option.key}`}>
                          <input
                            checked={isSelected}
                            name={question.id}
                            type="radio"
                            value={option.key}
                            onChange={() => chooseAnswer(question.id, option.key)}
                          />
                          <span className="option-key">{option.displayKey}</span>
                          <span>{option.text}</span>
                        </label>
                      );
                    })}
                  </fieldset>

                  {showResults && (
                    <p className="answer-note">
                      {isAnswered
                        ? isCorrect
                          ? "Correct"
                          : `Correct answer: ${displayedCorrectOption}. ${question.correctAnswer}`
                        : `Not answered. Correct answer: ${displayedCorrectOption}. ${question.correctAnswer}`}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="action-row bottom-actions">
            <button type="button" onClick={() => setShowResults(true)}>
              Submit Assessment
            </button>
            <button className="secondary-button" type="button" onClick={clearCurrent}>
              Clear Current Quiz
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}

export default App;
