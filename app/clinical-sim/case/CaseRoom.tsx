"use client";

import { useEffect, useState } from "react";

const historyText = "A five-year-old girl is brought to the paediatric emergency department by her mother. She has had a high fever every day for six days, reaching around thirty-nine degrees Celsius. Her mother noticed that both eyes became red yesterday, and a widespread rash appeared on her trunk today. The child has been unusually irritable and is eating and drinking less than usual. Her hands and feet look puffy. There is no cough or runny nose, no recent travel, and her routine immunisations are up to date. The history is provided by her mother.";

const questions = [
  { title: "First assessment", prompt: "What should you do first?", choices: ["Start an ABCDE assessment and check hydration and perfusion", "Request an echocardiogram before examining her", "Discharge with an antipyretic"], correct: 0, feedback: "Start by assessing immediate stability: airway, breathing, circulation, disability and exposure. Check hydration, perfusion and red flags before narrowing the diagnosis." },
  { title: "Focused history", prompt: "Which additional question is most useful?", choices: ["Has she had red or cracked lips, a red tongue, or peeling fingertips?", "Does she wheeze during exercise?", "Has she had seasonal sneezing?"], correct: 0, feedback: "Ask specifically about oral mucosal changes and extremity changes. These are important features of Kawasaki disease and may appear at different times." },
  { title: "Physical examination", prompt: "Which finding would most strongly support classic Kawasaki disease?", choices: ["Purulent conjunctivitis with vesicles", "Non-purulent bilateral conjunctivitis, oral changes, polymorphous rash, extremity changes and cervical lymphadenopathy", "Exudative tonsillitis with a sandpaper rash"], correct: 1, feedback: "The five principal features are bilateral non-purulent conjunctival injection, oral changes, polymorphous rash, extremity changes and cervical lymphadenopathy." },
  { title: "Investigations", prompt: "Which investigation plan is most appropriate?", choices: ["CBC, CRP/ESR, metabolic and liver profile, urinalysis, ECG and echocardiography", "Only a throat swab", "Wait for a positive blood culture before further assessment"], correct: 0, feedback: "There is no single confirmatory blood test. Assess inflammation and supportive findings, and evaluate cardiac involvement with ECG and echocardiography. A normal early echocardiogram does not exclude the diagnosis." },
  { title: "Management", prompt: "What is standard initial treatment for acute Kawasaki disease?", choices: ["Oral antibiotics alone", "IV immunoglobulin with aspirin under paediatric specialist guidance", "Corticosteroids as the only treatment in every patient"], correct: 1, feedback: "IVIG plus aspirin is standard initial therapy. Treatment, dosing and monitoring must be directed by the paediatric specialist team and local protocols." }
];

export default function CaseRoom() {
  const [stage, setStage] = useState<"history" | "questions" | "complete">("history");
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);

  function speakHistory() {
    if (!("speechSynthesis" in window)) {
      alert("Voice narration is not supported in this browser. You can read the patient history on screen.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(historyText);
    utterance.lang = "en-GB";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function submit() {
    if (choice === null) return;
    if (choice === questions[index].correct) setScore(s => s + 1);
  }
  function next() {
    if (index === questions.length - 1) setStage("complete");
    else { setIndex(i => i + 1); setChoice(null); }
  }

  const q = questions[index];
  return <main style={{minHeight:"100vh",background:"#fbf7ef",color:"#29251f",padding:"22px 16px 60px",fontFamily:"Arial,sans-serif"}}>
    <div style={{maxWidth:760,margin:"0 auto"}}>
      <a href="/clinical-sim" style={{color:"#a95b2a",textDecoration:"none",fontWeight:700}}>← Clinical case library</a>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"24px 0"}}>
        <div><div style={{fontSize:12,letterSpacing:2,color:"#b56b3b",fontWeight:700}}>DR FAIZAN · CASE ROOM</div><h1 style={{fontSize:"clamp(27px,5vw,38px)",margin:"8px 0"}}>Fever, rash & red eyes</h1><p style={{color:"#766d62",margin:0}}>Paediatrics · Case 01 · Interactive clinical reasoning</p></div>
        <div style={{background:"#f1e4d3",borderRadius:16,padding:"12px 15px",fontWeight:700}}>👧 5 years</div>
      </header>
      {stage === "history" ? <section style={{background:"#fff",border:"1px solid #eee3d5",borderRadius:22,padding:24,boxShadow:"0 8px 30px #4d32100c"}}>
        <div style={{fontSize:12,color:"#b56b3b",letterSpacing:2,fontWeight:700}}>PART 1 · LISTEN TO THE PATIENT STORY</div>
        <h2 style={{fontSize:25,margin:"12px 0"}}>Patient history</h2>
        <p style={{color:"#766d62",lineHeight:1.7}}>Listen to the mother's account. You can replay it before moving to the clinical decisions.</p>
        <div style={{background:"#fbf7ef",padding:20,borderRadius:16,lineHeight:1.8,fontSize:16}}><b>Mother says:</b><p style={{marginBottom:0}}>{historyText}</p></div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:20}}>
          <button onClick={speakHistory} style={{border:0,borderRadius:14,background:"#bd6b37",color:"white",padding:"14px 18px",fontWeight:700,cursor:"pointer"}}>{speaking ? "▶ Playing narration…" : "🔊 Listen to patient history"}</button>
          <button onClick={()=>{window.speechSynthesis?.cancel();setSpeaking(false)}} style={{border:"1px solid #e6d9c9",borderRadius:14,background:"white",padding:"14px 18px",fontWeight:700,cursor:"pointer"}}>Stop voice</button>
        </div>
        <div style={{marginTop:26,borderTop:"1px solid #eee3d5",paddingTop:20}}>
          <p style={{color:"#766d62",fontSize:14}}>After listening, move through the case one decision at a time. Your answer and explanation will appear before the next question.</p>
          <button onClick={()=>setStage("questions")} style={{width:"100%",border:0,borderRadius:14,background:"#29251f",color:"white",padding:16,fontSize:16,fontWeight:700,cursor:"pointer"}}>Begin clinical decisions →</button>
        </div>
      </section> : stage === "questions" ? <section style={{background:"#fff",border:"1px solid #eee3d5",borderRadius:22,padding:24,boxShadow:"0 8px 30px #4d32100c"}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#b56b3b",letterSpacing:1.5,fontWeight:700}}><span>PART 2 · YOUR DECISION</span><span>{index+1} / {questions.length}</span></div>
        <div style={{height:7,background:"#f1e8dc",borderRadius:9,margin:"14px 0 24px"}}><div style={{height:7,width:`${(index+1)/questions.length*100}%`,background:"#bd6b37",borderRadius:9}} /></div>
        <div style={{fontSize:12,color:"#8b7b69",fontWeight:700}}>{q.title.toUpperCase()}</div><h2 style={{fontSize:24,lineHeight:1.35}}>{q.prompt}</h2>
        <div style={{display:"grid",gap:11,marginTop:22}}>{q.choices.map((item,i)=><button key={i} disabled={choice!==null} onClick={()=>setChoice(i)} style={{textAlign:"left",padding:17,borderRadius:14,border:choice===i?"2px solid #bd6b37":"1px solid #e9dfd2",background:choice===i?"#fff4e9":"#fff",fontSize:15,lineHeight:1.5,cursor:choice===null?"pointer":"default",color:"#29251f"}}><b style={{color:"#b56b3b",marginRight:10}}>{String.fromCharCode(65+i)}.</b>{item}</button>)}</div>
        {choice!==null && <div style={{marginTop:20,padding:18,borderRadius:14,background:choice===q.correct?"#edf6ed":"#fff3e8",lineHeight:1.65}}><b>{choice===q.correct?"✓ Correct":"Let's review"}</b><p style={{margin:"7px 0 0"}}>{q.feedback}</p></div>}
        <button disabled={choice===null} onClick={choice===null?undefined:choice===q.correct||choice!==null?next:undefined} style={{marginTop:22,width:"100%",border:0,borderRadius:14,background:choice===null?"#d8d0c6":"#29251f",color:"white",padding:16,fontSize:16,fontWeight:700,cursor:choice===null?"not-allowed":"pointer"}}>{index===questions.length-1?"Complete case":"Next decision"} →</button>
      </section> : <section style={{background:"#fff",border:"1px solid #eee3d5",borderRadius:22,padding:28,textAlign:"center"}}><div style={{fontSize:48}}>🏅</div><div style={{color:"#b56b3b",fontSize:12,letterSpacing:2,fontWeight:700}}>CASE COMPLETED</div><h2>Well done. Keep thinking clinically.</h2><p>You scored {score} out of {questions.length}.</p><p style={{lineHeight:1.7,color:"#766d62"}}>This presentation is suggestive of Kawasaki disease. Recognise prolonged fever with mucocutaneous features, assess for cardiac involvement and arrange prompt specialist management.</p><button onClick={()=>{setStage("history");setIndex(0);setChoice(null);setScore(0)}} style={{border:0,borderRadius:14,background:"#29251f",color:"white",padding:"14px 20px",fontWeight:700,cursor:"pointer"}}>Replay case ↻</button></section>}
      <p style={{fontSize:12,color:"#8b8175",lineHeight:1.6,marginTop:20}}>Educational simulation only. Not a substitute for clinical supervision, current guidelines or real-patient assessment.</p>
    </div>
  </main>;
}
