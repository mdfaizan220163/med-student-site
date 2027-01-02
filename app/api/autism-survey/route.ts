import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const answers = body.answers;
    const caseHistory = typeof body.caseHistory === "string" ? body.caseHistory.trim() : "";
    const consent = body.consent === true;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return NextResponse.json({ error: "Please answer all 15 questions." }, { status: 400 });
    }
    const keys = Array.from({ length: 15 }, (_, index) => String(index));
    if (keys.some((key) => typeof answers[key] !== "string" || !answers[key].trim())) {
      return NextResponse.json({ error: "Please answer all 15 questions." }, { status: 400 });
    }
    if (!consent) return NextResponse.json({ error: "Research consent is required." }, { status: 400 });
    if (caseHistory.length > 5000) {
      return NextResponse.json({ error: "Case history must be 5,000 characters or fewer." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json({ error: "Survey storage is not configured. The database table or Supabase environment variables may be missing." }, { status: 503 });
    }

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabase.from("autism_survey_responses").insert({
      email,
      answer: null,
      answers,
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
