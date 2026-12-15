import Link from "next/link";
const sections = [
  { n: "01", title: "Anatomy", tag: "Study resources", text: "Structured notes, visual learning, and revision resources for understanding the human body.", href: "/anatomy", icon: "✳" },
  { n: "02", title: "Research", tag: "Explore ideas", text: "Medical research, projects, scientific curiosity, and evidence-based learning.", href: "/faizan", icon: "⌘" },
  { n: "03", title: "Russia guide", tag: "Student life", text: "Practical guidance and experiences from studying medicine in Kaliningrad.", href: "/russia", icon: "↗" },
  { n: "04", title: "Vlogs & stories", tag: "Behind the journey", text: "Follow the everyday experiences, lessons, and milestones of medical school.", href: "/vlogs", icon: "▶" },
];
function SocialLinks() {
  return <nav className="hero-socials" aria-label="Social media">
    <a className="social-instagram" href="https://instagram.com/flar.orc.067" target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="18" cy="6.5" r="1.3" fill="currentColor"/></svg>
    </a>
    <a className="social-linkedin" href="https://linkedin.com/in/faizan-md-b285442a8" target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor"/><path fill="#fff" d="M7.2 9.4h2.7v8.2H7.2V9.4Zm1.35-1.1a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1ZM11 9.4h2.6v1.1h.04a2.85 2.85 0 0 1 2.55-1.4c2.72 0 3.22 1.79 3.22 4.12v4.38h-2.7v-3.88c0-.93-.02-2.12-1.3-2.12-1.3 0-1.5 1.01-1.5 2.05v3.95H11V9.4Z"/></svg>
    </a>
    <a className="social-youtube" href="https://youtube.com/@medicosfaizan" target="_blank" rel="noreferrer" aria-label="YouTube" title="YouTube">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4" width="21" height="16" rx="5" fill="currentColor"/><path d="m10 8.5 6 3.5-6 3.5v-7Z" fill="#fff"/></svg>
    </a>
  </nav>;
}
export default function Home() {
 return <main>
  <section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span className="dot" /> MEDICINE · LEARNING · CURIOSITY</div><div className="hero-heading-row"><h1>Learning medicine.<br /><span>Sharing the journey.</span></h1><SocialLinks /></div><p className="hero-lead">A space for medical notes, useful resources, research, and the real experience of becoming a doctor — one day at a time.</p><div className="hero-actions"><Link href="/anatomy" className="btn btn-primary">Explore study hub <span>↗</span></Link><Link href="/about" className="btn btn-outline">Meet Faizan</Link></div><div className="hero-caption"><span /> MBBS student · IKBFU, Kaliningrad</div>
   <div className="ecg-home-card" style={{ marginTop: "22px", padding: "20px 22px", border: "1px solid var(--line, #dce5e8)", borderRadius: "18px", background: "rgba(255,255,255,0.82)", maxWidth: "520px" }}>
    <div className="eyebrow">CARDIOLOGY · INTERACTIVE LEARNING</div>
    <h2 style={{ margin: "8px 0", fontSize: "clamp(1.35rem, 3vw, 1.8rem)" }}>ECG Learning</h2>
    <p style={{ margin: "0 0 14px", lineHeight: 1.65 }}>Learn electrocardiography step by step — ECG waves, intervals, leads, paper measurements, and a systematic approach to interpretation.</p>
    <Link href="/ecg" className="btn btn-primary">Explore ECG <span>↗</span></Link>
   </div></div>
   <div className="hero-visual" aria-label="Medical learning artwork"><div className="orbit orbit-a" /><div className="orbit orbit-b" /><div className="visual-plus">+</div><div className="visual-star">✦</div><div className="visual-core"><div className="core-ring">✳</div><small>MEDICAL<br />KNOWLEDGE</small></div><div className="float-card float-top"><small>THE STUDY MINDSET</small><strong>Curiosity<br />meets science.</strong><span>Keep asking better questions.</span></div><div className="float-card float-bottom"><b>⌁</b><div><strong>Learn with purpose</strong><span>Understand · Apply · Grow</span></div></div></div></section>
  <section className="statement"><div className="wrap statement-inner"><strong>Medicine is more than memorizing facts.</strong><span>It is about understanding the human body, thinking critically, and never stopping learning.</span></div></section>
  <section className="wrap" style={{paddingTop:"30px"}}><Link href="/clinical-sim" className="study-card" style={{maxWidth:"100%",minHeight:"auto",background:"linear-gradient(110deg,#fff5e8,#fff)",borderColor:"#f1d8bd"}}><div className="card-top"><span>NEW · INTERACTIVE CLINICAL LEARNING</span><b>✚</b></div><small className="card-tag">CLINICAL SIMULATION HUB</small><h3>Practice clinical reasoning.</h3><p>Work through patient cases, choose investigations, interpret findings and make management decisions with step-by-step explanations.</p><div className="card-foot">Enter Clinical Simulation Hub <span>↗</span></div></Link></section>
  <section className="wrap study" id="study-hub"><div className="section-head"><div><div className="eyebrow">YOUR LEARNING SPACE</div><h2>Explore the <span>study hub.</span></h2></div><p>Notes, experiences, and resources designed to make the medical journey a little clearer.</p></div><div className="study-grid">{sections.map((item) => <Link href={item.href} className="study-card" key={item.n}><div className="card-top"><span>{item.n}</span><b>{item.icon}</b></div><small className="card-tag">{item.tag}</small><h3>{item.title}</h3><p>{item.text}</p><div className="card-foot">Explore section <span>↗</span></div></Link>)}</div></section>
  <section className="ai-band"><div className="wrap ai-inner"><div className="ai-copy"><div className="eyebrow light"><span className="dot" /> STUDY WITH AI</div><h2>Meet <span>Faizan AI.</span></h2><p>Your medical study companion for clear explanations, revision, visual learning, and presentation planning.</p><div className="hero-actions"><Link href="/ai-studio" className="btn btn-white">Open Faizan AI <span>↗</span></Link><Link href="/presentation-studio" className="btn btn-outline">Make a presentation <span>↗</span></Link><Link href="/study-notebook" className="btn btn-outline">Study Notebook <span>↗</span></Link></div></div><div className="ai-window"><div className="window-head"><i /> FAIZAN AI <span>•••</span></div><h3>What would you like to study today?</h3><div className="fake-prompt">Explain the cardiac cycle step by step…</div><div className="tool-chips"><span>✧ Explain a topic</span><span>▤ Create notes</span><span>▧ Plan slides</span></div><small>For education · Not a substitute for clinical judgment</small></div></div></section>
  <section className="wrap about"><div className="monogram">MF<span>.</span></div><div><div className="eyebrow">A LITTLE ABOUT ME</div><h2>Hi, I’m Faizan.</h2><p>I’m a medical student documenting what I learn, the questions I explore, and the experiences that shape my path in medicine. This website is my growing notebook — and a place to connect with fellow learners.</p><Link href="/about" className="inline-link">More about my journey ↗</Link></div></section>
  <section className="contact-band"><div className="wrap contact-inner"><div><div className="eyebrow">LET’S CONNECT</div><h2>Curious minds learn better together.</h2></div><Link href="/contact" className="btn btn-primary">Get in touch <span>↗</span></Link></div></section>
 </main>;
}
