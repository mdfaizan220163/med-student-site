"use client";
import { useState } from "react";
import Link from "next/link";
import { cardiovascularCases } from "../cases-data";
import "../cardiovascular.css";

export default function CardiovascularCaseLibrary(){
 const [query,setQuery]=useState("");
 const [active,setActive]=useState<string|null>(null);
 const filtered=cardiovascularCases.filter(c=>(c.title+" "+c.patient+" "+c.presentation).toLowerCase().includes(query.toLowerCase()));
 const selected=cardiovascularCases.find(c=>c.id===active);
 return <main className="cv-app"><div className="cv-orb cv-orb-a"/><header className="cv-header"><Link className="cv-backlink" href="/clinical-sim/cardiovascular">← Original case</Link><div className="cv-brand"><span className="cv-brand-mark">+</span><span>DRFAIZAN <small>CARDIOVASCULAR CASE LIBRARY</small></span></div><Link className="cv-backlink" href="/clinical-sim">Clinical hub</Link></header><div className="cv-shell">
 <div className="cv-eyebrow">CLINICAL SIMULATION / CARDIOLOGY</div><h1>50 more cardiovascular cases</h1><p className="cv-lead">A growing case bank covering emergency presentations, rhythm disorders, valve disease, heart failure, vascular disease and congenital conditions.</p>
 <div className="cv-library-toolbar"><strong>{filtered.length} of 50 cases</strong><input aria-label="Search cases" placeholder="Search diagnosis, symptom or patient..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
 <div className="cv-library-grid">{filtered.map((c,i)=><button className="cv-library-card" key={c.id} onClick={()=>setActive(c.id)}><span className="cv-eyebrow">CASE {String(i+1).padStart(2,"0")}</span><b>{c.title}</b><span>{c.patient}</span><p>{c.presentation}</p><small>View case outline →</small></button>)}</div>
 {selected&&<div className="cv-library-overlay" role="dialog" aria-modal="true" aria-label={selected.title}><section className="cv-library-detail"><button className="cv-library-close" onClick={()=>setActive(null)}>✕ Close</button><div className="cv-eyebrow">CASE BRIEF</div><h2>{selected.title}</h2><p><b>Patient:</b> {selected.patient}</p><p><b>Presenting history:</b> {selected.presentation}</p><p><b>Initial observations:</b> {selected.vitals}</p><p><b>Examination:</b> {selected.exam}</p><p><b>Potential investigations:</b> {selected.tests}</p><details><summary>Reveal facilitator diagnosis and management</summary><p><b>Likely diagnosis:</b> {selected.diagnosis}</p><p><b>Management principles:</b> {selected.treatment}</p></details><p className="cv-disclaimer">Educational fictional case. Management must be checked against current local guidelines and clinical supervision.</p></section></div>}
 </div></main>;
}
