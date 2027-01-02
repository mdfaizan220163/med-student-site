"use client";

import { useState } from "react";

const questions = [
  { question: "1. Which of the following may be an early sign of autism in a young child?", options: ["Not consistently responding to their name", "Having a fever", "Learning to walk", "Getting hungry before meals"] },
  { question: "2. At what age is autism-specific screening commonly recommended during routine paediatric care in the United States?", options: ["At 6 and 12 years", "At 18 and 24 months", "Only after 5 years", "Only when a child starts school"] },
  { question: "3. A toddler rarely points to share interest or show objects. What is this most closely related to?", options: ["Joint attention", "Fine motor strength", "Toilet training", "Sleep regulation"] },
  { question: "4. Which communication pattern may be seen in some autistic children?", options: ["Delayed or atypical development of spoken and non-spoken communication", "Always having an unusually large vocabulary", "Losing the ability to hear all sounds", "Speaking fluently in every social situation"] },
  { question: "5. Which behaviour can be associated with restricted or repetitive patterns?", options: ["Repetitive movements or strong preference for routines", "Occasional sneezing", "Feeling thirsty after exercise", "Temporary tiredness after play"] },
  { question: "6. Does every autistic child have intellectual disability?", options: ["Yes, always", "No, intellectual abilities vary", "Only boys do", "Only children who do not speak do"] },
  { question: "7. What is the best response when a child shows developmental differences that may suggest autism?", options: ["Wait several years without assessment", "Discuss concerns, assess development and arrange appropriate referral", "Start medication without evaluation", "Ignore concerns if the child is physically healthy"] },
  { question: "8. Why may a hearing assessment be important when a child has delayed speech or does not respond to their name?", options: ["Hearing differences can contribute to communication difficulties and should be considered", "It confirms autism by itself", "It replaces developmental assessment", "It is never relevant"] },
  { question: "9. Which statement about the causes of autism is most accurate?", options: ["Autism has complex causes involving genetic and environmental factors", "Autism is caused by poor parenting", "One specific food causes all autism", "Autism is caused by vaccines"] },
  { question: "10. Is there one blood test or brain scan that can independently diagnose autism?", options: ["Yes, one routine blood test", "Yes, one standard brain scan", "No, diagnosis is based on developmental history and clinical assessment", "Yes, a hearing test alone"] },
  { question: "11. Which professional approach is helpful when evaluating possible autism?", options: ["A comprehensive developmental assessment using information from caregivers and observation", "Diagnosis based only on one online quiz", "Diagnosis based only on appearance", "No assessment is needed"] },
  { question: "12. Why is early identification important?", options: ["It can help children and families access timely, appropriate support", "It guarantees that all traits disappear", "It means every child needs the same treatment", "It removes the need for family support"] },
  { question: "13. Which support may help an autistic child, depending on their individual needs?", options: ["Individualised communication, developmental and educational support", "The same intervention for every child", "Avoiding all social interaction", "Punishment for repetitive behaviours"] },
  { question: "14. What is an appropriate way for healthcare professionals to communicate with parents who raise developmental concerns?", options: ["Listen respectfully, explain findings clearly and discuss next steps", "Blame the parents", "Dismiss concerns without assessment", "Promise a definite outcome before evaluation"] },
  { question: "15. Which statement best reflects a neurodiversity-informed approach to autism?", options: ["Respect the person's differences while addressing support needs and barriers", "Assume every autistic person has identical strengths and needs", "Focus only on making the person appear non-autistic", "Exclude autistic people from decisions about their support"] },
];

export default function AutismSurveyPage() {
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [caseHistory, setCaseHistory] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.keys(answers).length !== questions.length) {
      setStatus("Please answer all 15 questions before submitting.");
      return;
    }
    setSaving(true);
    setStatus("");
    try {
      const response = await fetch("/api/autism-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, answers, caseHistory, consent }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save response.");
      setStatus("Thank you. Your 15 answers have been saved.");
      setEmail("");
      setAnswers({});
      setCaseHistory("");
      setConsent(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save response.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "20px 18px 56px", lineHeight: 1.65, color: "#172033", background: "#ffffff", fontSize: 16 }}>
      <nav aria-label="Social media" style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <a href="https://www.instagram.com/flar.orc.067/" target="_blank" rel="noopener noreferrer" aria-label="Instagram: @flar.orc.067" title="Instagram @flar.orc.067" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: "#243247", textDecoration: "none", fontSize: 11, fontWeight: 600 }}>
          <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" style={{ display: "block" }}>
            <defs><linearGradient id="instagram-brand-gradient" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#feda75"/><stop offset="35%" stopColor="#fa7e1e"/><stop offset="65%" stopColor="#d62976"/><stop offset="100%" stopColor="#4f5bd5"/></linearGradient></defs>
            <rect x="1" y="1" width="22" height="22" rx="6" fill="url(#instagram-brand-gradient)"/>
            <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4" fill="none" stroke="#fff" strokeWidth="1.8"/>
            <circle cx="12" cy="12" r="3.25" fill="none" stroke="#fff" strokeWidth="1.8"/>
            <circle cx="16.7" cy="7.4" r="1.05" fill="#fff"/>
          </svg>
          <span>flar.orc.067</span>
        </a>
        <a href="https://youtube.com/@medicosfaizan?si=mJtIox6vGB0olF5h" target="_blank" rel="noopener noreferrer" aria-label="YouTube: @medicosfaizan" title="YouTube @medicosfaizan" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, borderRadius: 12, color: "#fff", background: "#FF0033", boxShadow: "0 2px 6px #0002" }}>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
            <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z"/>
          </svg>
        </a>
      </nav>
      <h1 style={{ color: "#14213d", fontSize: "clamp(28px, 5vw, 36px)", lineHeight: 1.2, marginBottom: 14 }}>Autism Research Survey</h1>
      <p>
        This voluntary questionnaire explores awareness of early signs, screening,
        assessment and support related to autism. An email address is required to
        submit a response. Please do not include names, dates of birth, contact
        details, addresses, photographs or other information that could identify a child or family.
      </p>
      <p style={{ color: "#334155", fontWeight: 600, margin: "18px 0" }}>Please answer all 15 questions. Select one option for each question.</p>
      <form onSubmit={submit}>
        <section style={{ margin: "22px 0" }}>
          <label htmlFor="survey-email" style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>Email address (required)</label>
          <input
            id="survey-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
            style={{ width: "100%", boxSizing: "border-box", padding: 12, border: "1px solid #999", borderRadius: 8, font: "inherit" }}
          />
          <small style={{ display: "block", color: "#475569", marginTop: 6 }}>Your browser may suggest an email address saved on your device. You can also type it manually.</small>
        </section>
        {questions.map((item, index) => (
          <fieldset key={index} style={{ border: 0, borderBottom: "1px solid #9998", padding: "0 0 18px", margin: "22px 0" }}>
            <legend style={{ fontWeight: 700, marginBottom: 10, color: "#14213d", fontSize: 17, lineHeight: 1.5 }}>{item.question}</legend>
            {item.options.map((option) => (
              <label key={option} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "7px 0" }}>
                <input type="radio" name={`question-${index + 1}`} value={option}
                  checked={answers[index] === option}
                  onChange={() => setAnswers((current) => ({ ...current, [index]: option }))}
                  required style={{ marginTop: 5 }} />
                <span style={{ color: "#243247", lineHeight: 1.5 }}>{option}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <section style={{ margin: "26px 0" }}>
          <h2 style={{ fontSize: 20 }}>Share a case history (optional)</h2>
          <p>If you are authorised to share an anonymised autism-related case history or clinical observation, you may describe it here. This section can be left blank.</p>
          <textarea value={caseHistory} onChange={(event) => setCaseHistory(event.target.value)}
            maxLength={5000} rows={7}
            placeholder="For example: developmental milestones, observed signs, assessment findings, or follow-up. Remove all identifying details."
            style={{ width: "100%", boxSizing: "border-box", padding: 12, border: "1px solid #999", borderRadius: 8, font: "inherit" }} />
          <small style={{ display: "block", color: "#475569", marginTop: 8 }}>Do not submit patient-identifying information or confidential clinical records. Only share anonymised information with appropriate permission.</small>
        </section>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 10, margin: "20px 0" }}>
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
          I have read the information above and agree to submit this response for research.
        </label>
        <button type="submit" disabled={!email.trim() || Object.keys(answers).length !== questions.length || !consent || saving}
          style={{ padding: "12px 22px", borderRadius: 8, cursor: "pointer" }}>
          {saving ? "Saving..." : "Submit response"}
        </button>
        <p aria-live="polite" role="status" style={{ color: status.toLowerCase().includes("saved") ? "#166534" : "#9f1239", fontWeight: 600, marginTop: 16 }}>{status}</p>
        <p style={{ color: "#334155", fontWeight: 600 }}>{Object.keys(answers).length} of 15 questions answered.</p>
      </form>
    </main>
  );
}
