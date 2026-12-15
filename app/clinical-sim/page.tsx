import type { Metadata } from "next";
import ClinicalSimulator from "./ClinicalSimulator";
import "./clinical-sim.css";

export const metadata: Metadata = {
  title: "Clinical Simulation Hub | MD Faizan",
  description: "Practice clinical reasoning through interactive, step-by-step medical cases for MBBS students.",
};

export default function ClinicalSimulationPage() {
  return <ClinicalSimulator />;
}
