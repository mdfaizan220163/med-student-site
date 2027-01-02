import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const answer = typeof body.answer === "string" ? body.answer : "";
    const caseHistory =
      typeof body.caseHistory === "string" ? body.caseHistory.trim() : "";
    const consent = body.consent === true;

    const allowedAnswers = [
      "Wait until age 3",
      "Screen, check hearing and refer for developmental assessment",
      "Reassure the mother",
      "Start medication",
    ];

    if (!allowedAnswers.includes(answer)) {
      return NextResponse.json({ error: "Please select a valid answer." }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json({ error: "Research consent is required." }, { status: 400 });
    }
    if (caseHistory.length > 5000) {
      return NextResponse.json({ error: "Case history must be 5,000 characters or fewer." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json(
        { error: "Survey storage is not configured yet. Please try again later." },
        { status: 503 }
      );
    }

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await supabase.from("autism_survey_responses").insert({
      answer,
      has_case_history: caseHistory.length > 0,
      case_history: caseHistory || null,
      consent,
    });

    if (error) {
      console.error("Autism survey insert failed:", error.message);
      return NextResponse.json({ error: "Your response could not be saved. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }
}
