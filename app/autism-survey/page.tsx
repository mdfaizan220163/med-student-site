"use client";

import { useState } from "react";

const choices = [
  "Wait until age 3",
  "Screen, check hearing and refer for developmental assessment",
  "Reassure the mother",
  "Start medication",
];

export default function AutismSurveyPage() {
  const [answer, setAnswer] = useState("");
  const [caseHistory, setCaseHistory] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const response = await fetch("/api/autism-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer, caseHistory, consent }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save response.");
      setStatus("Thank you. Your response has been saved.");
      setAnswer("");
      setCaseHistory("");
      setConsent(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save response.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px", lineHeight: 1.6 }}>
      <h1>Autism Research Survey</h1>
      <p>
        This voluntary survey collects responses for research. No email address
        is requested. Please do not include names, dates of birth, contact
        details, addresses, photographs, or other information that could
        identify a child or family.
      </p>
      <form onSubmit={submit}>
        <fieldset style={{ border: 0, padding: 0, margin: "24px 0" }}>
          <legend style={{ fontWeight: 700 }}>
            An 18-month-old does not point or respond to their name. What would you do?
          </legend>
          {choices.map((choice) => (
            <label key={choice} style={{ display: "flex", gap: 10, padding: "9px 0" }}>
              <input
                type="radio"
                name="answer"
                value={choice}
                checked={answer === choice}
                onChange={() => setAnswer(choice)}
                required
              />
              {choice}
            </label>
          ))}
        </fieldset>

        <section style={{ margin: "26px 0" }}>
          <h2 style={{ fontSize: 20 }}>Share a case history (optional)</h2>
          <p>
            If you have an autism-related case history or relevant clinical
            observation you are authorised to share, you may describe it here.
            This section can be left blank.
          </p>
          <textarea
            value={caseHistory}
            onChange={(event) => setCaseHistory(event.target.value)}
            maxLength={5000}
            rows={7}
            placeholder="For example: developmental milestones, observed signs, assessment findings, or follow-up. Remove all identifying details."
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: 12,
              border: "1px solid #999",
              borderRadius: 8,
              font: "inherit",
            }}
          />
          <small>
            Do not submit patient-identifying information or confidential clinical
            records. Only share anonymised information with appropriate permission.
          </small>
        </section>

        <label style={{ display: "flex", alignItems: "flex-start", gap: 10, margin: "20px 0" }}>
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            required
          />
          I have read the information above and agree to submit this response for research.
        </label>

        <button type="submit" disabled={!answer || !consent || saving}
          style={{ padding: "12px 22px", borderRadius: 8, cursor: "pointer" }}>
          {saving ? "Saving..." : "Submit response"}
        </button>
        {status && <p role="status" aria-live="polite">{status}</p>}
      </form>
    </main>
  );
}
