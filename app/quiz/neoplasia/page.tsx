"use client";

import { useMemo, useState } from "react";

const questions = [
  {
    question: "What does neoplasia mean?",
    options: ["New growth", "Inflammation caused by injury", "Scar tissue formation", "Normal tissue repair"],
    answer: 0,
    explanation: "Neoplasia means new growth. A neoplasm consists of proliferating neoplastic cells and supporting stroma.",
  },
  {
    question: "Which feature most clearly distinguishes a malignant tumor from a benign tumor?",
    options: ["A well-defined capsule", "Invasion of surrounding tissues and the potential to metastasize", "A slow rate of growth", "Resemblance to the tissue of origin"],
    answer: 1,
    explanation: "Malignant tumors invade and destroy surrounding tissues and may metastasize. Benign tumors remain localized and do not metastasize.",
  },
  {
    question: "What occurs during the initiation stage of multistep carcinogenesis?",
    options: ["Irreversible genetic damage in a cell", "Formation of a secondary tumor", "New blood vessel formation only", "Spread of tumor cells through lymphatics"],
    answer: 0,
    explanation: "Initiation involves permanent genetic damage, usually a mutation, in a cell.",
  },
  {
    question: "Which route commonly explains the spread of breast carcinoma to axillary lymph nodes?",
    options: ["Hematogenous spread", "Lymphatic spread", "Seeding of the peritoneal cavity", "Direct spread through the skin only"],
    answer: 1,
    explanation: "Breast carcinoma commonly spreads through lymphatic channels to regional axillary lymph nodes.",
  },
  {
    question: "What is metastasis?",
    options: ["A benign tumor becoming encapsulated", "Tumor cells spreading from a primary site to a distant site", "A decrease in tumor size", "Inflammation around a tumor"],
    answer: 1,
    explanation: "Metastasis is the spread of malignant tumor cells from the primary tumor to a distant organ or tissue, where secondary tumors form.",
  },
];

export default function NeoplasiaQuizPage() {
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null));
  const [submitted, setSubmitted] = useState(false);
  const score: number = useMemo<number>(
    () => answers.reduce<number>((total, answer, index) => total + (answer === questions[index].answer ? 1 : 0), 0),
    [answers],
  );

  function submitQuiz() {
    if (answers.some((answer) => answer === null)) return;
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restartQuiz() {
    setAnswers(Array(questions.length).fill(null));
    setSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-cyan-400">Medical learning quiz</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Neoplasia</h1>
          <p className="mt-3 max-w-2xl text-slate-300">Test your understanding with five single-best-answer questions. Select one answer for each question, then submit to view your score card.</p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm text-slate-300">
            <span className="rounded-full border border-slate-700 px-3 py-1">5 questions</span>
            <span className="rounded-full border border-slate-700 px-3 py-1">Single choice</span>
            <span className="rounded-full border border-slate-700 px-3 py-1">Instant score</span>
          </div>
        </header>

        {submitted ? (
          <section className="rounded-2xl border border-cyan-800 bg-slate-900 p-6 shadow-xl sm:p-8" aria-live="polite">
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Your score card</p>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-6xl font-bold tabular-nums">{score}</span>
              <span className="pb-2 text-xl text-slate-400">/ 5</span>
            </div>
            <p className="mt-2 text-lg font-semibold">{score === 5 ? "Excellent work!" : score >= 3 ? "Good effort!" : "Keep learning and try again."}</p>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-700">
              <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${(score / 5) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-slate-400">{Math.round((score / 5) * 100)}% correct</p>

            <div className="mt-8 space-y-4">
              {questions.map((item, index) => {
                const isCorrect = answers[index] === item.answer;
                return (
                  <article key={item.question} className="rounded-xl border border-slate-700 bg-slate-950/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-semibold">Question {index + 1}</h2>
                      <span className={isCorrect ? "text-sm font-semibold text-emerald-400" : "text-sm font-semibold text-rose-400"}>
                        {isCorrect ? "Correct" : "Incorrect"}
                      </span>
                    </div>
                    <p className="mt-2 text-slate-200">{item.question}</p>
                    <p className="mt-2 text-sm text-slate-400">Your answer: {item.options[answers[index] as number]}</p>
                    {!isCorrect && <p className="mt-1 text-sm text-emerald-300">Correct answer: {item.options[item.answer]}</p>}
                    <p className="mt-3 text-sm leading-6 text-slate-300">{item.explanation}</p>
                  </article>
                );
              })}
            </div>
            <button onClick={restartQuiz} className="mt-7 w-full rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-cyan-300">Retake quiz</button>
          </section>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); submitQuiz(); }} className="space-y-5">
            {questions.map((item, index) => (
              <fieldset key={item.question} className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg sm:p-6">
                <legend className="sr-only">Question {index + 1}</legend>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">Question {index + 1}</span>
                  <span className="text-xs text-slate-500">{answers[index] === null ? "Not answered" : "Selected"}</span>
                </div>
                <h2 className="text-lg font-semibold leading-7">{item.question}</h2>
                <div className="mt-4 space-y-3">
                  {item.options.map((option, optionIndex) => (
                    <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${answers[index] === optionIndex ? "border-cyan-400 bg-cyan-950/50" : "border-slate-700 bg-slate-950/60 hover:border-slate-500"}`}>
                      <input
                        type="radio"
                        name={`question-${index}`}
                        value={optionIndex}
                        checked={answers[index] === optionIndex}
                        onChange={() => setAnswers((current) => current.map((value, answerIndex) => answerIndex === index ? optionIndex : value))}
                        className="mt-1 h-4 w-4 accent-cyan-400"
                      />
                      <span className="text-sm leading-6 text-slate-200">{String.fromCharCode(65 + optionIndex)}. {option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="mb-4 flex items-center justify-between text-sm">
                <span className="text-slate-300">Questions answered</span>
                <span className="font-semibold tabular-nums text-cyan-300">{answers.filter((answer) => answer !== null).length} / 5</span>
              </div>
              <button type="submit" disabled={answers.some((answer) => answer === null)} className="w-full rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">Submit quiz and view score</button>
              <p className="mt-3 text-center text-xs text-slate-500">Answer all five questions to submit.</p>
            </div>
          </form>
        )}
        <footer className="mt-8 text-center text-xs text-slate-500">Educational practice quiz · drfaizan.vercel.app</footer>
      </div>
    </main>
  );
}
