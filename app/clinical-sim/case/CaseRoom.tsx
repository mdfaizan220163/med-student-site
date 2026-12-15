"use client";

import { useEffect, useState } from "react";

type Option = { label: string; correct?: boolean; feedback: string };
type Question = { heading: string; prompt: string; options: Option[] };

const openingHistory = "My daughter is five years old. She has had a high fever every day for six days. Her eyes became red yesterday, and today I noticed a rash on her body. She is more irritable than usual, is eating less, and her hands and feet look a little swollen.";

const historyQuestions: Question[] = [
  { heading: "Fever history", prompt: "Ask the mother: How long has the fever lasted, and has it been present every day?", options: [
    { label: "Six days, present every day", correct: true, feedback: "The fever has persisted for at least five days. This duration is an important clue, but it is not diagnostic on its own." },
    { label: "One day, with long symptom-free intervals", feedback: "That would be a different fever pattern and would not match the history given." },
    { label: "Only after physical activity", feedback: "That pattern does not fit the reported acute febrile illness." }
  ]},
  { heading: "Associated symptoms", prompt: "Which symptom should you specifically ask about next?", options: [
    { label: "Red or cracked lips, red tongue, or mouth changes", correct: true, feedback: "The mother reports dry, red, cracked lips. Oral mucosal changes are a key part of the clinical pattern." },
    { label: "Chronic knee pain after exercise", feedback: "This is less relevant to the acute fever and mucocutaneous presentation." },
    { label: "Long-standing constipation", feedback: "This does not help explain the acute febrile illness." }
  ]},
  { heading: "Eye symptoms", prompt: "Clarify the nature of the red eyes. What finding is important?", options: [
    { label: "Both eyes are red, without pus or discharge", correct: true, feedback: "The mother confirms bilateral redness without purulent discharge. Non-purulent bilateral conjunctival injection is a characteristic feature." },
    { label: "One eye is painful with thick pus", feedback: "Purulent unilateral conjunctivitis suggests other causes and is not the typical finding here." },
    { label: "Itchy eyes with seasonal sneezing", feedback: "That would favour an allergic pattern rather than this systemic inflammatory presentation." }
  ]},
  { heading: "Rash and extremities", prompt: "Which further history would be most useful?", options: [
    { label: "Swelling or redness of hands and feet, or later peeling of fingers", correct: true, feedback: "The mother confirms swelling and redness of both hands and feet. Ask about peeling too; it may occur later in the illness." },
    { label: "A ring-shaped rash after contact with a pet", feedback: "That may suggest a fungal skin infection but would not explain the complete systemic pattern." },
    { label: "Blisters limited to one dermatome", feedback: "A localised vesicular rash would suggest a different diagnosis." }
  ]},
  { heading: "Exclude alternatives", prompt: "Which additional question helps assess common infectious alternatives?", options: [
    { label: "Has she had cough, runny nose, sick contacts, or a new medicine?", correct: true, feedback: "The mother reports no cough or runny nose and no new medicine. These negatives help shape the differential but do not independently exclude infection or drug reaction." },
    { label: "Does she prefer sweet or salty food?", feedback: "This does not help distinguish the likely causes of the current illness." },
    { label: "What is her favourite school subject?", feedback: "This is not relevant to the acute clinical assessment." }
  ]}
];

const diagnosisOptions: Option[] = [
  { label: "Kawasaki disease", correct: true, feedback: "Most likely. The history now reveals prolonged fever plus bilateral non-purulent conjunctival injection, oral changes, polymorphous rash and extremity changes. This combination strongly supports classic Kawasaki disease. It still requires clinical assessment and urgent paediatric specialist review." },
  { label: "Scarlet fever", feedback: "Consider it in a child with fever and rash, but the history here lacks the typical sore throat/exudative pharyngitis pattern and has prominent non-purulent conjunctivitis and extremity changes." },
  { label: "Measles", feedback: "Measles is an important differential, especially with fever, rash and conjunctivitis. Ask about immunisation, exposure, cough, coryza and Koplik spots; the overall pattern here is more suggestive of Kawasaki disease." },
  { label: "Drug hypersensitivity reaction", feedback: "Always ask about new medicines and timing. It does not explain the characteristic prolonged fever and evolving mucocutaneous pattern as well." }
];

const laterQuestions: Question[] = [
  { heading: "Physical examination", prompt: "Which examination combination would support the suspected diagnosis?", options: [
    { label: "Bilateral non-purulent conjunctivitis, oral changes, polymorphous rash, extremity changes and cervical lymphadenopathy", correct: true, feedback: "These are the five principal clinical features. Classic Kawasaki disease is supported by fever for at least five days plus four of the five features." },
    { label: "Exudative tonsillitis and a sandpaper rash only", feedback: "This is more suggestive of scarlet fever." },
    { label: "Vesicles in different stages with dermatomal distribution", feedback: "This pattern is more suggestive of varicella or another vesicular illness." }
  ]},
  { heading: "Investigations", prompt: "Which investigation plan is appropriate?", options: [
    { label: "CBC, CRP/ESR, metabolic and liver profile, urinalysis, ECG and echocardiography", correct: true, feedback: "Assess inflammation and supportive findings, and evaluate cardiac involvement. There is no single confirmatory blood test. A normal early echocardiogram does not exclude the diagnosis." },
    { label: "Only a throat swab", feedback: "This is insufficient and does not assess possible cardiac involvement." },
    { label: "Wait for a positive blood culture before further assessment", feedback: "Do not delay assessment of suspected Kawasaki disease while waiting for cultures." }
  ]},
  { heading: "Management", prompt: "What is standard initial treatment for acute Kawasaki disease?", options: [
    { label: "Oral antibiotics alone", feedback: "Antibiotics do not treat Kawasaki disease itself." },
    { label: "IV immunoglobulin with aspirin under paediatric specialist guidance", correct: true, feedback: "IVIG plus aspirin is standard initial therapy. Treatment, dosing and monitoring must be directed by the paediatric specialist team and local protocols." },
    { label: "Corticosteroids as the only treatment in every patient", feedback: "Corticosteroids may be considered in selected cases, but are not the universal sole initial treatment." }
  ]}
];

export default function CaseRoom() {
  const [stage, setStage] = useState<"history" | "historyQuestions" | "diagnosis" | "later" | "complete">("history");
  const [historyIndex, setHistoryIndex] = useState(0);
  const [laterIndex, setLaterIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) { alert("Voice narration is not supported in this browser. You can read the history on screen."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GB";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function recordAnswer(options: Option[]) {
    if (choice === null) return;
    if (options[choice]?.correct) setScore(s => s + 1);
  }

  function advanceHistory() {
    recordAnswer(historyQuestions[historyIndex].options);
    setChoice(null);
    if (historyIndex === historyQuestions.length - 1) setStage("diagnosis");
    else setHistoryIndex(i => i + 1);
  }

  function advanceLater() {
    recordAnswer(laterQuestions[laterIndex].options);
    setChoice(null);
    if (laterIndex === laterQuestions.length - 1) setStage("complete");
    else setLaterIndex(i => i + 1);
  }

  function reset() {
    window.speechSynthesis?.cancel();
    setStage("history"); setHistoryIndex(0); setLaterIndex(0); setChoice(null); setScore(0); setSpeaking(false);
  }

  const activeQuestion = stage === "historyQuestions" ? historyQuestions[historyIndex] : laterQuestions[laterIndex];
  const options = stage === "diagnosis" ? diagnosisOptions : activeQuestion?.options;
  const progress = stage === "history" ? 0 : stage === "historyQuestions" ? (historyIndex + 1) / 5 * 45 : stage === "diagnosis" ? 55 : stage === "later" ? 60 + (laterIndex + 1) / 3 * 35 : 100;

  const card: React.CSSProperties = { background: "#fff", border: "1px solid #eee3d5", borderRadius: 22, padding: 24, boxShadow: "0 8px 30px #4d32100c" };
  const button: React.CSSProperties = { border: 0, borderRadius: 14, background: "#29251f", color: "white", padding: 16, fontSize: 16, fontWeight: 700, cursor: "pointer" };
  const smallButton: React.CSSProperties = { border: "1px solid #e6d9c9", borderRadius: 14, background: "white", padding: "14px 18px", fontWeight: 700, cursor: "pointer" };

  return <main style={{ minHeight: "100vh", background: "#fbf7ef", color: "#29251f", padding: "22px 16px 60px", fontFamily: "Arial,sans-serif" }}>
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <a href="/clinical-sim" style={{ color: "#a95b2a", textDecoration: "none", fontWeight: 700 }}>← Clinical case library</a>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, margin: "24px 0" }}>
        <div><div style={{ fontSize: 12, letterSpacing: 2, color: "#b56b3b", fontWeight: 700 }}>DR FAIZAN · CASE ROOM</div><h1 style={{ fontSize: "clamp(27px,5vw,38px)", margin: "8px 0" }}>Fever, rash & red eyes</h1><p style={{ color: "#766d62", margin: 0 }}>Paediatrics · Case 01 · Interactive clinical reasoning</p></div>
        <div style={{ background: "#f1e4d3", borderRadius: 16, padding: "12px 15px", fontWeight: 700 }}>👧 5 years</div>
      </header>
      <div style={{ height: 7, background: "#eee4d8", borderRadius: 9, marginBottom: 22 }}><div style={{ height: 7, width: progress + "%", background: "#bd6b37", borderRadius: 9, transition: "width .25s" }} /></div>

      {stage === "history" && <section style={card}>
        <div style={{ fontSize: 12, color: "#b56b3b", letterSpacing: 2, fontWeight: 700 }}>PART 1 · PATIENT PRESENTATION</div>
        <h2 style={{ fontSize: 25, margin: "12px 0" }}>Listen to the mother's story</h2>
        <p style={{ color: "#766d62", lineHeight: 1.7 }}>You are the medical student receiving the patient. Listen carefully and make your own notes. The diagnosis is not revealed here.</p>
        <div style={{ background: "#fbf7ef", padding: 20, borderRadius: 16, lineHeight: 1.8, fontSize: 16 }}><b>Mother says:</b><p style={{ marginBottom: 0 }}>{openingHistory}</p></div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
          <button onClick={() => speak(openingHistory)} style={{ ...button, background: "#bd6b37" }}>{speaking ? "▶ Playing narration…" : "🔊 Listen to patient history"}</button>
          <button onClick={() => { window.speechSynthesis?.cancel(); setSpeaking(false); }} style={smallButton}>Stop voice</button>
        </div>
        <p style={{ color: "#766d62", fontSize: 14, lineHeight: 1.6, marginTop: 24 }}>Next, take a focused history. Choose the most useful question and reveal the patient's answer one step at a time.</p>
        <button onClick={() => setStage("historyQuestions")} style={{ ...button, width: "100%" }}>Start taking history →</button>
      </section>}

      {stage === "historyQuestions" && <section style={card}>
        <div style={{ fontSize: 12, color: "#b56b3b", letterSpacing: 1.5, fontWeight: 700 }}>PART 2 · FOCUSED HISTORY · {historyIndex + 1} / {historyQuestions.length}</div>
        <h2 style={{ fontSize: 24, lineHeight: 1.35 }}>{historyQuestions[historyIndex].prompt}</h2>
        <p style={{ color: "#766d62" }}>Select the most relevant question or finding to clarify with the mother.</p>
        <div style={{ display: "grid", gap: 11, marginTop: 20 }}>{historyQuestions[historyIndex].options.map((o, i) => <button key={i} disabled={choice !== null} onClick={() => setChoice(i)} style={{ textAlign: "left", padding: 17, borderRadius: 14, border: choice === i ? "2px solid #bd6b37" : "1px solid #e9dfd2", background: choice === i ? "#fff4e9" : "#fff", fontSize: 15, lineHeight: 1.5, cursor: choice === null ? "pointer" : "default", color: "#29251f" }}>{String.fromCharCode(65 + i)}. {o.label}</button>)}</div>
        {choice !== null && <div style={{ marginTop: 20, padding: 18, borderRadius: 14, background: historyQuestions[historyIndex].options[choice].correct ? "#edf6ed" : "#fff3e8", lineHeight: 1.65 }}><b>{historyQuestions[historyIndex].options[choice].correct ? "✓ Relevant finding" : "Consider another question"}</b><p style={{ marginBottom: 0 }}>{historyQuestions[historyIndex].options[choice].feedback}</p></div>}
        <button disabled={choice === null} onClick={advanceHistory} style={{ ...button, width: "100%", marginTop: 22, opacity: choice === null ? .5 : 1 }}> {historyIndex === historyQuestions.length - 1 ? "Form your diagnosis →" : "Next history question →"} </button>
      </section>}

      {stage === "diagnosis" && <section style={card}>
        <div style={{ fontSize: 12, color: "#b56b3b", letterSpacing: 2, fontWeight: 700 }}>PART 3 · CLINICAL REASONING</div>
        <h2 style={{ fontSize: 25 }}>What is your most likely diagnosis?</h2>
        <p style={{ color: "#766d62", lineHeight: 1.7 }}>Use only the history collected so far. Choose the single best diagnosis before you see the examination or investigation results.</p>
        <div style={{ display: "grid", gap: 11, marginTop: 20 }}>{diagnosisOptions.map((o, i) => <button key={i} disabled={choice !== null} onClick={() => setChoice(i)} style={{ textAlign: "left", padding: 17, borderRadius: 14, border: choice === i ? "2px solid #bd6b37" : "1px solid #e9dfd2", background: choice === i ? "#fff4e9" : "#fff", fontSize: 15, cursor: choice === null ? "pointer" : "default", color: "#29251f" }}>{String.fromCharCode(65 + i)}. {o.label}</button>)}</div>
        {choice !== null && <div style={{ marginTop: 20, padding: 18, borderRadius: 14, background: diagnosisOptions[choice].correct ? "#edf6ed" : "#fff3e8", lineHeight: 1.7 }}><b>{diagnosisOptions[choice].correct ? "✓ Most likely diagnosis" : "Review your differential"}</b><p style={{ marginBottom: 0 }}>{diagnosisOptions[choice].feedback}</p></div>}
        <button disabled={choice === null} onClick={() => { recordAnswer(diagnosisOptions); setChoice(null); setStage("later"); }} style={{ ...button, width: "100%", marginTop: 22, opacity: choice === null ? .5 : 1 }}>Continue to examination →</button>
      </section>}

      {stage === "later" && <section style={card}>
        <div style={{ fontSize: 12, color: "#b56b3b", letterSpacing: 1.5, fontWeight: 700 }}>PART 4 · {laterIndex + 1} / {laterQuestions.length} · {laterQuestions[laterIndex].heading.toUpperCase()}</div>
        <h2 style={{ fontSize: 24, lineHeight: 1.35 }}>{laterQuestions[laterIndex].prompt}</h2>
        <div style={{ display: "grid", gap: 11, marginTop: 20 }}>{laterQuestions[laterIndex].options.map((o, i) => <button key={i} disabled={choice !== null} onClick={() => setChoice(i)} style={{ textAlign: "left", padding: 17, borderRadius: 14, border: choice === i ? "2px solid #bd6b37" : "1px solid #e9dfd2", background: choice === i ? "#fff4e9" : "#fff", fontSize: 15, lineHeight: 1.5, cursor: choice === null ? "pointer" : "default", color: "#29251f" }}>{String.fromCharCode(65 + i)}. {o.label}</button>)}</div>
        {choice !== null && <div style={{ marginTop: 20, padding: 18, borderRadius: 14, background: laterQuestions[laterIndex].options[choice].correct ? "#edf6ed" : "#fff3e8", lineHeight: 1.65 }}><b>{laterQuestions[laterIndex].options[choice].correct ? "✓ Correct" : "Let's review"}</b><p style={{ marginBottom: 0 }}>{laterQuestions[laterIndex].options[choice].feedback}</p></div>}
        <button disabled={choice === null} onClick={advanceLater} style={{ ...button, width: "100%", marginTop: 22, opacity: choice === null ? .5 : 1 }}>{laterIndex === laterQuestions.length - 1 ? "Complete case →" : "Next step →"}</button>
      </section>}

      {stage === "complete" && <section style={{ ...card, textAlign: "center" }}><div style={{ fontSize: 48 }}>🏅</div><div style={{ color: "#b56b3b", fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>CASE COMPLETED</div><h2>Well done. You reasoned through the case.</h2><p>Your correct decisions: {score} / 9</p><p style={{ lineHeight: 1.7, color: "#766d62" }}>The history suggests Kawasaki disease. The key is recognising prolonged fever with evolving mucocutaneous findings, considering important differentials, then confirming the clinical pattern through examination and assessing cardiac involvement.</p><button onClick={reset} style={button}>Replay case ↻</button></section>}

      <p style={{ fontSize: 12, color: "#8b8175", lineHeight: 1.6, marginTop: 20 }}>Educational simulation only. Not a substitute for clinical supervision, current guidelines or real-patient assessment.</p>
    </div>
  </main>;
}
