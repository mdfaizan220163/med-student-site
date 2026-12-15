"use client";

import { useEffect, useMemo, useState } from "react";

type Choice = { id: string; label: string; feedback: string; correct?: boolean };
type Step = { eyebrow: string; title: string; prompt: string; detail: string; choices: Choice[]; pearl: string };

const steps: Step[] = [
  {
    eyebrow: "01 · FIRST LOOK",
    title: "Assess the child",
    prompt: "A 5-year-old girl is brought to the emergency department with persistent fever for 6 days, red eyes, and a new rash. She is irritable and her hands look swollen. What is the most appropriate first action?",
    detail: "She is awake but uncomfortable. Temperature 39.2°C, heart rate 132/min, respiratory rate 26/min, blood pressure 96/60 mmHg, oxygen saturation 98% on room air.",
    choices: [
      { id: "a", label: "Start a structured ABCDE assessment and assess hydration and perfusion", correct: true, feedback: "Correct. Begin with stability: airway, breathing, circulation, disability and exposure. A child with prolonged fever needs prompt assessment for shock, dehydration and other red flags." },
      { id: "b", label: "Order an echocardiogram before examining the child", feedback: "An echocardiogram may become important, but first assess immediate clinical stability and perform a focused history and examination." },
      { id: "c", label: "Give an antipyretic and discharge for observation at home", feedback: "Six days of fever with conjunctival redness, rash and extremity swelling requires urgent assessment. Do not discharge without evaluating the cause." },
    ],
    pearl: "Clinical priority: stabilize and assess the patient before pursuing a diagnostic label."
  },
  {
    eyebrow: "02 · HISTORY",
    title: "Find the pattern",
    prompt: "Which additional history would most strongly support the leading diagnosis?",
    detail: "The parent reports no cough or coryza. The fever has been present every day. There has been no recent travel and the child's routine immunizations are up to date.",
    choices: [
      { id: "a", label: "A history of episodic wheeze triggered by exercise", feedback: "This may be relevant to respiratory history, but it does not explain the current mucocutaneous inflammatory pattern." },
      { id: "b", label: "Red or cracked lips, a red tongue, and peeling around the fingertips", correct: true, feedback: "Correct. Oral mucosal changes and peripheral extremity changes are key features in the clinical criteria for Kawasaki disease." },
      { id: "c", label: "A household contact with a short-lived itchy rash", feedback: "A contact rash could suggest an infection or allergy, but it is less supportive than the characteristic mucocutaneous features." },
    ],
    pearl: "Ask about the timeline of fever and each mucocutaneous feature. Features may appear at different times."
  },
  {
    eyebrow: "03 · EXAMINATION",
    title: "Look for the criteria",
    prompt: "On examination, which combination is most characteristic of classic Kawasaki disease?",
    detail: "The child has bilateral non-purulent conjunctival injection, cracked red lips, a polymorphous truncal rash, and erythema with oedema of the hands and feet. A 1.8 cm unilateral cervical lymph node is palpable.",
    choices: [
      { id: "a", label: "Unilateral purulent conjunctivitis, vesicles and generalized lymphadenopathy", feedback: "Purulent conjunctivitis and vesicular lesions are not the typical pattern described in Kawasaki disease." },
      { id: "b", label: "Bilateral non-purulent conjunctivitis, oral changes, polymorphous rash, extremity changes and cervical lymphadenopathy", correct: true, feedback: "Correct. These are the five principal clinical features. Fever for at least 5 days plus four of the five features supports classic Kawasaki disease." },
      { id: "c", label: "A sandpaper rash, strawberry tongue and exudative tonsillitis", feedback: "This pattern is more suggestive of scarlet fever, usually associated with group A streptococcal infection." },
    ],
    pearl: "The five principal features are conjunctival injection, oral changes, rash, extremity changes and cervical lymphadenopathy."
  },
  {
    eyebrow: "04 · INVESTIGATIONS",
    title: "Choose useful tests",
    prompt: "Which investigation plan is most appropriate now?",
    detail: "The clinical picture strongly suggests Kawasaki disease. Investigations help assess inflammation, exclude alternatives and look for cardiac involvement.",
    choices: [
      { id: "a", label: "CBC, CRP/ESR, electrolytes, liver profile, urinalysis, ECG and echocardiography", correct: true, feedback: "Correct. Inflammatory markers and supportive laboratory findings help assessment; ECG and echocardiography evaluate cardiac involvement. A normal early echocardiogram does not exclude the diagnosis." },
      { id: "b", label: "Only a throat swab; no cardiac assessment is needed", feedback: "A throat swab alone is insufficient. Cardiac assessment is important because coronary artery complications are a major concern." },
      { id: "c", label: "Wait for a positive blood culture before investigating further", feedback: "Kawasaki disease is not diagnosed by blood culture. Do not delay assessment of suspected disease while waiting for cultures." },
    ],
    pearl: "There is no single confirmatory blood test. Diagnosis is clinical, supported by investigations and echocardiography."
  },
  {
    eyebrow: "05 · CLINICAL DECISION",
    title: "Select the management",
    prompt: "The paediatric team confirms the diagnosis. Which treatment is standard initial therapy for uncomplicated acute Kawasaki disease?",
    detail: "The child is admitted for specialist paediatric care. The goal is to reduce inflammation and prevent coronary artery complications.",
    choices: [
      { id: "a", label: "Oral antibiotics alone for 10 days", feedback: "Antibiotics do not treat Kawasaki disease itself. They are used only if a bacterial infection is separately suspected or confirmed." },
      { id: "b", label: "IV immunoglobulin (IVIG) with aspirin under specialist guidance", correct: true, feedback: "Correct. IVIG plus aspirin is standard initial treatment. Dosing, aspirin strategy and monitoring must follow current paediatric specialist guidance and local protocols." },
      { id: "c", label: "High-dose corticosteroids as the only treatment in every patient", feedback: "Corticosteroids may be considered in selected high-risk or refractory cases, but they are not the universal sole initial treatment." },
    ],
    pearl: "Treat promptly under paediatric specialist care. Follow-up echocardiography is needed to monitor coronary arteries."
  }
];

const caseCards = [
  { icon: "🧒", tag: "PEDIATRICS", title: "Fever, rash & red eyes", subtitle: "A 5-year-old with persistent fever and mucocutaneous findings", level: "Intern", time: "8–12 min", active: true },
  { icon: "❤️", tag: "CARDIOLOGY", title: "Chest pain & cardiac history", subtitle: "70+ history questions · build a differential diagnosis", level: "MBBS · Intermediate", time: "20–30 min", active: true },
  { icon: "🫁", tag: "RESPIRATORY", title: "Acute breathlessness", subtitle: "Approach hypoxia, examination and first-line tests", level: "Coming soon", time: "—", active: false },
];

export default function ClinicalSimulator() {
  const [stepIndex, setStepIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [xp, setXp] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [activeTab, setActiveTab] = useState("All cases");

  useEffect(() => {
    try {
      setXp(Number(localStorage.getItem("faizan-clinical-xp") || 0));
      setCompleted(Number(localStorage.getItem("faizan-clinical-completed") || 0));
    } catch {}
  }, []);

  const step = steps[stepIndex];
  const chosen = step.choices.find((choice) => choice.id === selected);
  const correctCount = answers.filter(Boolean).length + (chosen?.correct ? 1 : 0);
  const progress = finished ? 100 : Math.round((stepIndex / steps.length) * 100);
  const filteredCases = useMemo(() => activeTab === "All cases" ? caseCards : caseCards.filter((item) => item.tag === activeTab.toUpperCase()), [activeTab]);

  function submitAnswer() {
    if (!selected || !chosen) return;
    const nextAnswers = [...answers, Boolean(chosen.correct)];
    setAnswers(nextAnswers);
    if (stepIndex === steps.length - 1) {
      setFinished(true);
      const earned = nextAnswers.filter(Boolean).length * 20 + 20;
      const nextXp = xp + earned;
      const nextCompleted = completed + 1;
      setXp(nextXp);
      setCompleted(nextCompleted);
      try {
        localStorage.setItem("faizan-clinical-xp", String(nextXp));
        localStorage.setItem("faizan-clinical-completed", String(nextCompleted));
      } catch {}
    }
  }

  function nextStep() {
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
    setSelected(null);
  }

  function restartCase() {
    setStepIndex(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);

    // On touch and mouse activation, scroll directly to the interactive case.
    window.setTimeout(() => {
      const target = document.getElementById("active-case");
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }, 80);
  }

  return (
    <main className="clinical-page">
      <div className="clinical-shell">
        <header className="clinical-topbar">
          <a className="clinical-brand" href="/"><span className="clinical-brand-mark">✳</span><span>DR FAIZAN <small>CLINICAL HUB</small></span></a>
          <div className="clinical-stats"><span>🪙 <b>{xp}</b></span><span>🔥 <b>{completed}</b></span><a href="#case-library">Case library ↘</a></div>
        </header>

        <section className="clinical-welcome">
          <div>
            <div className="clinical-kicker"><span /> CLINICAL REASONING · LEARN BY DOING</div>
            <h1>Think like a doctor.<br /><em>One case at a time.</em></h1>
            <p>Work through realistic patient scenarios, make clinical decisions, and understand the reasoning behind each answer.</p>
            <div className="clinical-welcome-tags"><span>History taking</span><span>Examination</span><span>Investigations</span><span>Management</span></div>
          </div>
          <div className="clinical-mascot" aria-hidden="true"><div className="mascot-orbit">✚</div><div className="mascot-face">🩺</div><span>YOUR CLINICAL<br />CO-PILOT</span></div>
        </section>

        <section className="clinical-promo">
          <div className="promo-icon">✦</div><div><b>Build clinical confidence, not just a question-bank score.</b><p>Every case is divided into small decisions with explanations and clinical pearls.</p></div><span className="promo-pill">MBBS LEARNING</span>
        </section>

        <section className="case-section" id="case-library">
          <div className="clinical-section-heading"><div><div className="clinical-kicker">PICK YOUR NEXT CHALLENGE</div><h2>Clinical case library</h2></div><span className="case-count">01 playable case</span></div>
          <div className="case-tabs">{["All cases", "Pediatrics", "Cardiology", "Respiratory"].map((tab) => <button key={tab} className={activeTab === tab ? "selected" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>)}</div>
          <div className="case-grid">{filteredCases.map((item) => <article className={`case-card ${item.active ? "case-card-active" : "case-card-locked"}`} key={item.title}>
            <div className="case-art"><span>{item.icon}</span><small>{item.tag}</small></div>
            <div className="case-card-body"><div className="case-meta"><span>◈ {item.level}</span><span>◷ {item.time}</span></div><h3>{item.title}</h3><p>{item.subtitle}</p>
              {item.active ? (item.tag === "CARDIOLOGY" ? <a className="case-start" href="/clinical-sim/cardiovascular">Start case <span>→</span></a> : <button className="case-start" onClick={restartCase}>Start case <span>→</span></button>) : <span className="coming-label">Coming soon</span>}
            </div>
          </article>)}</div>
        </section>

        <section className="simulator-panel" id="active-case">
          <div className="simulator-heading"><div><div className="clinical-kicker">FEATURED CASE · PEDIATRICS</div><h2>Fever, rash & red eyes</h2><p>Progressive case · {steps.length} decision points · Intern level</p></div><span className="difficulty-chip">●●○○○ BEGINNER</span></div>
          <div className="sim-progress"><div className="sim-progress-label"><span>{finished ? "CASE COMPLETED" : `STEP 0${stepIndex + 1} OF 0${steps.length}`}</span><b>{progress}%</b></div><div className="sim-progress-track"><i style={{ width: `${progress}%` }} /></div></div>

          {!finished ? <div className="sim-content">
            <div className="patient-banner"><div className="patient-avatar">👧</div><div><b>Patient profile</b><span>5-year-old girl · Paediatric emergency · History from parent</span></div><span className="patient-status">NEW CASE</span></div>
            <div className="step-label">{step.eyebrow}</div><h3>{step.title}</h3><p className="case-prompt">{step.prompt}</p><div className="clinical-detail"><span>CASE INFORMATION</span>{step.detail}</div>
            <div className="answer-label">CHOOSE THE BEST NEXT STEP</div>
            <div className="answer-list">{step.choices.map((choice) => <button key={choice.id} className={`answer-option ${selected === choice.id ? "answer-selected" : ""} ${chosen && selected === choice.id ? (chosen.correct ? "answer-correct" : "answer-wrong") : ""}`} onClick={() => setSelected(choice.id)} disabled={Boolean(chosen)}><span className="answer-letter">{choice.id.toUpperCase()}</span><span>{choice.label}</span><i>{selected === choice.id ? "✓" : ""}</i></button>)}</div>
            {chosen && <div className={`answer-feedback ${chosen.correct ? "feedback-good" : "feedback-review"}`}><b>{chosen.correct ? "✓ That's right" : "↗ Let's review"}</b><p>{chosen.feedback}</p></div>}
            {chosen && <div className="clinical-pearl"><span>💡 CLINICAL PEARL</span><p>{step.pearl}</p></div>}
            <div className="sim-footer"><span>{answers.filter(Boolean).length} correct so far</span>{!chosen ? <button className="sim-primary" disabled={!selected} onClick={submitAnswer}>Confirm answer <span>→</span></button> : stepIndex < steps.length - 1 ? <button className="sim-primary" onClick={nextStep}>Continue <span>→</span></button> : <button className="sim-primary" onClick={submitAnswer}>Finish case <span>→</span></button>}</div>
          </div> : <div className="case-complete"><div className="complete-medal">🏅</div><div className="clinical-kicker">SIMULATION COMPLETE</div><h3>Good work. Keep thinking clinically.</h3><p>You completed the Kawasaki disease case and reviewed all five decision points.</p><div className="score-grid"><div><b>{answers.filter(Boolean).length}/{steps.length}</b><span>Correct answers</span></div><div><b>+{answers.filter(Boolean).length * 20 + 20} XP</b><span>Earned this case</span></div><div><b>{Math.round((answers.filter(Boolean).length / steps.length) * 100)}%</b><span>Accuracy</span></div></div><div className="complete-note"><b>Key learning point</b><p>Kawasaki disease is a clinical diagnosis. Recognize prolonged fever with mucocutaneous findings early, assess for cardiac involvement, and arrange prompt specialist treatment.</p></div><button className="sim-primary" onClick={restartCase}>Replay case <span>↻</span></button></div>}
          <div className="sim-disclaimer">Educational simulation for medical learning only. It is not a substitute for clinical supervision, local guidelines or real-patient assessment.</div>
        </section>

        <section className="clinical-bottom"><div><div className="clinical-kicker">YOUR LEARNING JOURNEY</div><h2>Progress comes from practice.</h2><p>Your XP and completed-case count are saved locally on this device.</p></div><div className="bottom-stats"><div><b>{xp}</b><span>Total XP</span></div><div><b>{completed}</b><span>Cases completed</span></div></div></section>
      </div>
    </main>
  );
}
