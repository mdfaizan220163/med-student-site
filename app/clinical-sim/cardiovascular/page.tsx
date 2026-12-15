"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import "./cardiovascular.css";

type Test = { id: string; name: string; group: string; result: string; };
type Treatment = { id: string; name: string; group: string; note: string; correct?: boolean; };

const tests: Test[] = [
  {id:"ecg",name:"12-lead ECG",group:"Cardiac assessment",result:"Sinus rhythm. No acute ST-segment elevation. Mild, non-specific ST-T changes."},
  {id:"troponin",name:"High-sensitivity troponin",group:"Blood tests",result:"Within the reference range on serial testing; no significant rise or fall."},
  {id:"cbc",name:"Full blood count",group:"Blood tests",result:"Haemoglobin 14.2 g/dL; white-cell and platelet counts within reference ranges."},
  {id:"lipid",name:"Lipid profile",group:"Blood tests",result:"LDL cholesterol 4.1 mmol/L; HDL 1.0 mmol/L; triglycerides 2.0 mmol/L."},
  {id:"renal",name:"Renal function & electrolytes",group:"Blood tests",result:"Creatinine and electrolytes within reference ranges."},
  {id:"glucose",name:"Fasting glucose / HbA1c",group:"Blood tests",result:"HbA1c 5.6%; no laboratory evidence of diabetes."},
  {id:"echo",name:"Transthoracic echocardiogram",group:"Cardiac imaging",result:"Preserved left ventricular ejection fraction; no significant valvular abnormality or regional wall-motion defect."},
  {id:"stress",name:"Exercise stress test",group:"Functional testing",result:"Reproduces exertional chest discomfort with inducible horizontal ST depression. Requires cardiology interpretation."},
  {id:"angiography",name:"CT coronary angiography",group:"Coronary imaging",result:"Atherosclerotic plaque with significant narrowing in the proximal left anterior descending coronary artery."},
  {id:"cxr",name:"Chest X-ray",group:"Imaging",result:"No acute pulmonary abnormality; cardiac silhouette not enlarged."}
];

const treatments: Treatment[] = [
  {id:"aspirin",name:"Antiplatelet therapy (aspirin, if appropriate)",group:"Risk reduction",note:"Consider after assessing contraindications, bleeding risk and the final coronary diagnosis.",correct:true},
  {id:"statin",name:"High-intensity statin",group:"Risk reduction",note:"Indicated for established coronary atherosclerotic disease unless contraindicated.",correct:true},
  {id:"smoking",name:"Smoking cessation support",group:"Lifestyle",note:"Offer behavioural support and evidence-based cessation treatment.",correct:true},
  {id:"bp",name:"Review and optimise blood-pressure control",group:"Risk reduction",note:"Assess adherence, BP targets, renal function and the full medication list.",correct:true},
  {id:"nitrate",name:"Short-acting nitrate for symptom relief, if appropriate",group:"Symptom control",note:"Teach safe use and check contraindications and interactions.",correct:true},
  {id:"exercise",name:"Individualised exercise and cardiac rehabilitation advice",group:"Lifestyle",note:"Recommend activity appropriate to clinical assessment and specialist advice.",correct:true},
  {id:"antibiotic",name:"Empirical oral antibiotic",group:"Not routinely indicated",note:"There is no evidence of a bacterial infection in this case.",correct:false},
  {id:"steroid",name:"Systemic corticosteroid",group:"Not routinely indicated",note:"Corticosteroids do not treat stable coronary atherosclerotic disease.",correct:false}
];

const historyGroups = [
  {title:"Presenting complaint & chest pain",items:[
    ["Tell me what brought you in today.","I get a tight feeling in the middle of my chest when I walk quickly."],
    ["When did it first begin?","About six weeks ago."],
    ["Did it start suddenly or gradually?","It came on gradually and has happened repeatedly."],
    ["Where exactly do you feel it?","Behind the breastbone, in the centre of my chest."],
    ["Does it spread anywhere?","Sometimes it spreads to my left shoulder and inner arm."],
    ["How would you describe it?","It feels like pressure or tightness, not a sharp pain."],
    ["How severe is it, from zero to ten?","Usually around five out of ten."],
    ["How long does each episode last?","Usually three to five minutes."],
    ["How often does it happen?","Two or three times a week, usually when I walk briskly."],
    ["Does exertion bring it on?","Yes, especially walking uphill or climbing stairs."],
    ["Does it occur at rest or wake you from sleep?","No, it has not happened at rest."],
    ["What makes it go away?","If I stop walking and rest, it settles within a few minutes."],
    ["Is it related to breathing, coughing or position?","No, breathing, coughing and changing position do not affect it."],
    ["Can you reproduce it by pressing your chest?","No."]
  ]},
  {title:"Associated symptoms & heart failure screen",items:[
    ["Do you become breathless during the chest discomfort?","Yes, slightly breathless when the tightness happens."],
    ["Do you sweat, feel sick or vomit during an episode?","No cold sweats, nausea or vomiting."],
    ["Do you feel dizzy or faint?","No."],
    ["Have you noticed palpitations?","No racing or irregular heartbeat."],
    ["Do you become breathless walking on level ground?","I can walk about 400 metres before becoming breathless."],
    ["Can you climb one flight of stairs?","Yes, but I need to slow down near the top."],
    ["Do you need extra pillows to sleep?","No, one pillow is enough."],
    ["Do you wake at night gasping for breath?","No."],
    ["Have your ankles or legs become swollen?","No ankle swelling."],
    ["Have you gained weight rapidly?","No sudden weight gain."],
    ["Are you more tired than usual?","I get tired sooner when walking."]
  ]},
  {title:"Palpitations, syncope & vascular symptoms",items:[
    ["Does your heart ever race or beat irregularly?","No episodes of a racing or irregular heartbeat."],
    ["Have you ever lost consciousness?","No, I have never fainted."],
    ["Have you felt close to fainting, especially on exertion?","No."],
    ["Do you get calf pain when walking that improves with rest?","No calf pain on walking."],
    ["Do your feet become cold, pale or numb?","No."],
    ["Have you ever had sudden weakness, facial drooping or speech difficulty?","No."]
  ]},
  {title:"Past medical & cardiovascular history",items:[
    ["Have you been diagnosed with high blood pressure?","Yes, four years ago."],
    ["Have you been told you have high cholesterol?","Yes, at my last check-up."],
    ["Have you had angina, a heart attack or heart failure before?","No previous diagnosis of coronary artery disease or heart failure."],
    ["Have you had rheumatic fever or a valve problem?","No known history."],
    ["Have you had an ECG, echo or exercise test before?","I had an ECG at a workplace check-up two years ago; I do not know the result."],
    ["Have you had a stent, bypass, pacemaker or heart surgery?","No."],
    ["Do you have diabetes, kidney disease or thyroid disease?","No known diabetes, kidney or thyroid disease."],
    ["Do you have any other chronic illnesses?","No other major chronic illnesses."]
  ]},
  {title:"Medication & allergy history",items:[
    ["Which medicines do you take regularly?","Amlodipine 5 mg once daily for blood pressure."],
    ["Do you ever miss doses?","I sometimes forget my tablet once or twice a week."],
    ["Do you take aspirin, anticoagulants or cholesterol medicines?","No."],
    ["Do you use over-the-counter medicines or supplements?","I occasionally take ibuprofen for back pain."],
    ["Do you have any medicine allergies?","No known drug allergies."]
  ]},
  {title:"Family history",items:[
    ["Has a close relative had a heart attack or angina?","My father had a heart attack at age 54."],
    ["Has anyone in your family died suddenly at a young age?","No known sudden unexplained deaths."],
    ["Is there a family history of stroke, diabetes or high cholesterol?","My mother has type 2 diabetes and high cholesterol."]
  ]},
  {title:"Social history & patient perspective",items:[
    ["Do you smoke or use tobacco?","I smoke about 10 cigarettes a day and have done so for 25 years."],
    ["Do you drink alcohol?","I drink two or three beers on some weekends."],
    ["Do you use cocaine, stimulants or recreational drugs?","No."],
    ["What is your occupation and activity level?","I work at a desk for most of the day and do little planned exercise."],
    ["How would you describe your usual diet?","I often eat takeaway food and salty snacks."],
    ["Do you snore heavily or stop breathing during sleep?","My wife says I snore loudly and sometimes stop breathing briefly."],
    ["What do you think may be causing your symptoms?","I am worried it may be my heart because my father had a heart attack."],
    ["What concerns you most?","I am afraid of having a heart attack."],
    ["Has the pain become prolonged, severe or started at rest today?","No. I am pain-free now and it has not happened at rest."]
  ]}
];

const exam = [
  "Alert, comfortable at rest and speaking in full sentences.",
  "Pulse 78/min, regular; blood pressure 146/88 mmHg in the right arm.",
  "Respiratory rate 16/min; oxygen saturation 98% on room air; temperature 36.8°C.",
  "Jugular venous pressure not elevated. No peripheral cyanosis or clubbing.",
  "Apex beat not displaced. S1 and S2 heard; no obvious murmur or pericardial rub.",
  "Lungs clear to auscultation; no basal crackles.",
  "No peripheral pitting oedema. Peripheral pulses palpable and symmetrical."
];

const diagnosisOptions = [
  {id:"stable",label:"Stable angina due to coronary artery disease",correct:true},
  {id:"acs",label:"Acute coronary syndrome / unstable angina",correct:false},
  {id:"reflux",label:"Gastro-oesophageal reflux disease",correct:false},
  {id:"pericarditis",label:"Acute pericarditis",correct:false},
  {id:"musculoskeletal",label:"Musculoskeletal chest-wall pain",correct:false}
];

const steps = ["Patient","Vitals","History","Examination","Investigations","Diagnosis","Treatment","Debrief"];

export default function CardiovascularCase() {
  const [step,setStep] = useState(0);
  const [asked,setAsked] = useState<string[]>([]);
  const [activeGroup,setActiveGroup] = useState(0);
  const [testsChosen,setTestsChosen] = useState<string[]>([]);
  const [treatmentsChosen,setTreatmentsChosen] = useState<string[]>([]);
  const [diagnosis,setDiagnosis] = useState("");
  const [submitted,setSubmitted] = useState(false);
  const [voiceOn,setVoiceOn] = useState(false);
  const totalQuestions = historyGroups.reduce((n,g)=>n+g.items.length,0);
  const progress = Math.round(((step + 1) / steps.length) * 100);
  const selectedTests = tests.filter(t=>testsChosen.includes(t.id));
  const selectedTreatments = treatments.filter(t=>treatmentsChosen.includes(t.id));
  const correctTreatmentCount = selectedTreatments.filter(t=>t.correct).length;
  const incorrectTreatmentCount = selectedTreatments.filter(t=>!t.correct).length;
  const chosenDiagnosis = diagnosisOptions.find(d=>d.id===diagnosis);
  const groupedTests = useMemo(()=>Array.from(new Set(tests.map(t=>t.group))),[]);

  function speak(text:string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.94;
    utterance.pitch = 1;
    utterance.onend = () => setVoiceOn(false);
    setVoiceOn(true);
    window.speechSynthesis.speak(utterance);
  }
  function stopVoice() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoiceOn(false);
  }
  function toggleTest(id:string) { setTestsChosen(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]); }
  function toggleTreatment(id:string) { setTreatmentsChosen(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]); }
  function next() { stopVoice(); setStep(v=>Math.min(v+1,7)); window.scrollTo({top:0,behavior:"smooth"}); }
  function back() { stopVoice(); setStep(v=>Math.max(v-1,0)); window.scrollTo({top:0,behavior:"smooth"}); }
  function restart() { stopVoice(); setStep(0);setAsked([]);setTestsChosen([]);setTreatmentsChosen([]);setDiagnosis("");setSubmitted(false); }
  const allQuestions = historyGroups.flatMap((g,gi)=>g.items.map((item,ii)=>({key:gi+"-"+ii,group:gi,question:item[0],answer:item[1]})));
  const askedQuestions = allQuestions.filter(q=>asked.includes(q.key));

  return <main className="cv-app">
    <div className="cv-orb cv-orb-a"/><div className="cv-orb cv-orb-b"/>
    <header className="cv-header"><Link href="/clinical-sim" className="cv-backlink">← Clinical Hub</Link><div className="cv-brand"><span className="cv-brand-mark">✚</span><span>DR FAIZAN <small>CLINICAL SIMULATION</small></span></div><div className="cv-header-tag">CARDIOLOGY · CASE 01</div></header>
    <div className="cv-container">
      <section className="cv-heading"><div className="cv-eyebrow">CLINICAL REASONING LAB <span/></div><h1>Cardiovascular <em>case room</em></h1><p>Take the role of the doctor. Gather the story, examine the patient, select investigations and build a management plan.</p></section>
      <nav className="cv-stepper" aria-label="Case progress">{steps.map((s,i)=><button key={s} onClick={()=>{if(i<=step) setStep(i)}} className={i===step?"current":i<step?"done":""} disabled={i>step}><span>{i<step?"✓":String(i+1).padStart(2,"0")}</span><small>{s}</small></button>)}</nav>
      <div className="cv-progress-line"><i style={{width:progress+"%"}}/></div>

      {step===0 && <section className="cv-panel cv-patient-screen">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">01 / PATIENT ARRIVAL</div><h2>Meet your patient</h2></div><span className="cv-status">● NEW CASE</span></div>
        <div className="cv-patient-grid"><div className="cv-patient-illustration"><div className="cv-heart-art">♡</div><span>SIMULATED PATIENT</span></div><div className="cv-patient-details"><div className="cv-person-label">PATIENT PROFILE</div><h3>Mr. Daniel Morgan</h3><div className="cv-facts"><span><small>AGE</small><b>58 years</b></span><span><small>SEX</small><b>Male</b></span><span><small>SETTING</small><b>Outpatient clinic</b></span></div><div className="cv-chief"><small>CHIEF COMPLAINT</small><b>Intermittent chest tightness on exertion for six weeks</b></div><p className="cv-narrative">“Doctor, I get a tight feeling in my chest when I walk quickly or climb a hill. It usually settles when I stop and rest.”</p><button className="cv-voice" onClick={()=>voiceOn?stopVoice():speak("Hello doctor. My name is Daniel Morgan. I am 58 years old. I have been getting a tight feeling in the middle of my chest when I walk quickly. It has been happening for about six weeks and settles when I rest.")}>{voiceOn?"■ Stop narration":"◖ Listen to patient"}</button></div></div>
        <div className="cv-callout"><b>Your task</b><span>Take a focused cardiovascular history. The patient will answer the questions you choose. You can ask them in any order.</span></div>
        <div className="cv-footer"><span>Estimated time · 20–30 min</span><button className="cv-primary" onClick={next}>Enter patient room <b>→</b></button></div>
      </section>}

      {step===1 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">02 / INITIAL ASSESSMENT</div><h2>Patient observations</h2></div><span className="cv-status">● TRIAGE COMPLETE</span></div>
        <p className="cv-lead">The nurse has recorded the following observations before your consultation.</p>
        <div className="cv-vitals-grid">{[["♥","Heart rate","78","bpm"],["⌁","Blood pressure","146/88","mmHg"],["◌","Respiratory rate","16","/min"],["◉","Oxygen saturation","98","% · room air"],["℃","Temperature","36.8","°C"],["◷","Pain score","0","/10 · at rest"]].map(v=><div className="cv-vital" key={v[1]}><span>{v[0]}</span><small>{v[1]}</small><b>{v[2]} <i>{v[3]}</i></b></div>)}</div>
        <div className="cv-callout"><b>Clinical note</b><span>He is currently pain-free and haemodynamically stable. A normal resting observation set does not exclude coronary disease.</span></div>
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" onClick={next}>Take history <b>→</b></button></div>
      </section>}

      {step===2 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">03 / HISTORY TAKING</div><h2>Ask the patient</h2></div><span className="cv-count">{asked.length} / {totalQuestions} asked</span></div>
        <p className="cv-lead">Choose questions in any order. Each answer is added to your consultation notes. Select a question to hear or read the patient's response.</p>
        <div className="cv-history-layout"><aside className="cv-history-nav"><b>HISTORY SECTIONS</b>{historyGroups.map((g,i)=><button key={g.title} className={activeGroup===i?"active":""} onClick={()=>setActiveGroup(i)}><span>{g.title}</span><small>{g.items.filter((_,ii)=>asked.includes(i+"-"+ii)).length}/{g.items.length}</small></button>)}</aside>
          <div className="cv-question-area"><div className="cv-group-title"><span>QUESTION BANK</span><b>{historyGroups[activeGroup].title}</b></div>{historyGroups[activeGroup].items.map((item,ii)=>{const key=activeGroup+"-"+ii;const isAsked=asked.includes(key);return <div className={"cv-question "+(isAsked?"asked":"")} key={key}><button onClick={()=>setAsked(v=>v.includes(key)?v:[...v,key])}><span className="cv-q-mark">{isAsked?"✓":"＋"}</span><span>{item[0]}</span><small>{isAsked?"ANSWERED":"ASK PATIENT"}</small></button>{isAsked&&<div className="cv-patient-answer"><p>{item[1]}</p><button onClick={()=>speak(item[1])}>◖ Play answer</button></div>}</div>})}</div></div>
        <div className="cv-notes"><div><b>Consultation notes</b><small>{askedQuestions.length} answers collected</small></div>{askedQuestions.length?askedQuestions.map(q=><p key={q.key}><b>{q.question}</b><span>{q.answer}</span></p>):<p className="cv-empty">Your patient's answers will appear here as you ask questions.</p>}</div>
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" onClick={next}>Finish history & examine <b>→</b></button></div>
      </section>}

      {step===3 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">04 / CLINICAL EXAMINATION</div><h2>Examine the patient</h2></div><span className="cv-status">● EXAM FINDINGS</span></div>
        <p className="cv-lead">You perform a focused cardiovascular examination. Review each finding and consider what it means.</p>
        <div className="cv-exam-grid">{exam.map((e,i)=><div className="cv-exam-item" key={e}><span>{String(i+1).padStart(2,"0")}</span><p>{e}</p></div>)}</div>
        <div className="cv-clinical-thought"><b>Think clinically</b><p>The patient has no signs of decompensated heart failure on this examination. A normal examination between episodes does not rule out stable angina.</p></div>
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" onClick={next}>Choose investigations <b>→</b></button></div>
      </section>}

      {step===4 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">05 / DIAGNOSTIC WORKUP</div><h2>Choose your investigations</h2></div><span className="cv-count">{testsChosen.length} selected</span></div>
        <p className="cv-lead">Select the tests you consider appropriate. Add them to your order tray, then review the simulated results.</p>
        <div className="cv-tray"><div><small>INVESTIGATION ORDER TRAY</small><b>{testsChosen.length?testsChosen.length+" tests selected":"No tests selected yet"}</b></div><div className="cv-tray-pills">{selectedTests.length?selectedTests.map(t=><span key={t.id}>{t.name}</span>):<i>＋</i>}</div></div>
        {groupedTests.map(group=><div className="cv-test-group" key={group}><h3>{group}</h3>{tests.filter(t=>t.group===group).map(t=><div className="cv-select-row" key={t.id}><div><b>{t.name}</b><small>{t.group}</small></div><button className={testsChosen.includes(t.id)?"selected":""} onClick={()=>toggleTest(t.id)}>{testsChosen.includes(t.id)?"✓ Added":"＋ Add to tray"}</button></div>)}</div>)}
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" onClick={next}>Review results & diagnose <b>→</b></button></div>
      </section>}

      {step===5 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">06 / CLINICAL IMPRESSION</div><h2>What is your diagnosis?</h2></div><span className="cv-status">● YOUR DECISION</span></div>
        <div className="cv-result-summary"><b>Available investigation results</b>{selectedTests.length?selectedTests.map(t=><p key={t.id}><strong>{t.name}</strong><span>{t.result}</span></p>):<p>No investigations were ordered. You may proceed, but consider whether further testing is needed before reaching a conclusion.</p>}</div>
        <p className="cv-lead">Based on the history, examination and available results, select the single most likely working diagnosis.</p>
        <div className="cv-diagnosis-list">{diagnosisOptions.map(d=><button key={d.id} onClick={()=>{setDiagnosis(d.id);setSubmitted(false)}} className={diagnosis===d.id?"picked":""}><span className="cv-radio">{diagnosis===d.id?"●":"○"}</span>{d.label}</button>)}</div>
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" disabled={!diagnosis} onClick={()=>{setSubmitted(true);next()}}>Submit diagnosis <b>→</b></button></div>
      </section>}

      {step===6 && <section className="cv-panel">
        <div className="cv-panel-top"><div><div className="cv-eyebrow">07 / MANAGEMENT PLAN</div><h2>Choose your treatment plan</h2></div><span className="cv-count">{treatmentsChosen.length} selected</span></div>
        <p className="cv-lead">Build a safe initial plan. Select appropriate risk-reduction and symptom-control measures. Consider contraindications and the need for specialist review.</p>
        <div className="cv-tray"><div><small>MANAGEMENT TRAY</small><b>{treatmentsChosen.length? treatmentsChosen.length+" actions selected":"No actions selected yet"}</b></div><div className="cv-tray-pills">{selectedTreatments.length?selectedTreatments.map(t=><span key={t.id}>{t.name}</span>):<i>＋</i>}</div></div>
        {Array.from(new Set(treatments.map(t=>t.group))).map(group=><div className="cv-test-group" key={group}><h3>{group}</h3>{treatments.filter(t=>t.group===group).map(t=><div className="cv-select-row" key={t.id}><div><b>{t.name}</b><small>{t.note}</small></div><button className={treatmentsChosen.includes(t.id)?"selected":""} onClick={()=>toggleTreatment(t.id)}>{treatmentsChosen.includes(t.id)?"✓ Added":"＋ Add to tray"}</button></div>)}</div>)}
        <div className="cv-footer"><button className="cv-secondary" onClick={back}>← Back</button><button className="cv-primary" onClick={next}>Complete case <b>→</b></button></div>
      </section>}

      {step===7 && <section className="cv-panel cv-debrief">
        <div className="cv-finish-icon">✓</div><div className="cv-eyebrow">08 / CASE DEBRIEF</div><h2>Case completed</h2><p className="cv-lead">Review your clinical reasoning and the important learning points from this case.</p>
        <div className="cv-score-cards"><div><b>{asked.length}/{totalQuestions}</b><small>History questions asked</small></div><div><b>{testsChosen.length}</b><small>Investigations ordered</small></div><div><b>{correctTreatmentCount}/{selectedTreatments.length||0}</b><small>Appropriate treatments selected</small></div></div>
        <div className={"cv-diagnosis-feedback "+(chosenDiagnosis?.correct?"good":"review")}><b>{chosenDiagnosis?.correct?"✓ Correct working diagnosis":"Review the working diagnosis"}</b><p>The most likely diagnosis is <strong>stable angina due to coronary artery disease</strong>. The reproducible exertional retrosternal pressure, radiation to the left arm, short duration and relief with rest support myocardial ischaemia. Risk factors include hypertension, dyslipidaemia, smoking and premature coronary disease in his father.</p></div>
        <div className="cv-learning"><h3>Clinical reasoning pearls</h3><ul><li>Characterise chest pain carefully: onset, site, character, radiation, associated symptoms, timing, triggers and relieving factors.</li><li>Ask about red flags: pain at rest, prolonged or crescendo pain, syncope, acute breathlessness and haemodynamic instability.</li><li>Assess cardiovascular risk factors and previous vascular disease.</li><li>A resting ECG and normal troponin do not independently exclude stable coronary disease or all acute coronary syndromes.</li><li>Investigations and treatment must be individualised and interpreted with clinical supervision and local guidance.</li></ul></div>
        <div className="cv-treatment-review"><h3>Your treatment selections</h3>{selectedTreatments.length?selectedTreatments.map(t=><p key={t.id}><b>{t.correct?"✓":"!"} {t.name}</b><span>{t.note}</span></p>):<p>No treatments were selected.</p>}</div>
        <div className="cv-footer"><button className="cv-secondary" onClick={restart}>↻ Restart case</button><Link className="cv-primary" href="/clinical-sim">Return to clinical hub →</Link></div>
      </section>}
      <footer className="cv-disclaimer">Educational simulation for medical learning. This fictional case does not replace real-patient assessment, clinical supervision or current local guidelines. Suspected acute coronary syndrome requires urgent clinical assessment.</footer>
    </div>
  </main>;
}
