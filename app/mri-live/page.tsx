import Link from "next/link";
import MriLiveMirror from "./MriLiveMirror";

export const metadata = {
 title: "MRI Live Mirror | MD Faizan",
 description: "An educational webcam-based MRI-style visualisation and motion-tracking demo.",
};

export default function MriLivePage(){
 return <main className="wrap" style={{minHeight:"70vh",paddingTop:42,paddingBottom:64}}>
  <div style={{maxWidth:820,margin:"0 auto 18px"}}>
   <Link href="/" style={{color:"var(--muted, #64748b)",textDecoration:"none",fontSize:14}}>← Back to home</Link>
   <p className="eyebrow" style={{marginTop:18}}>INTERACTIVE · MEDICAL VISUALISATION</p>
   <h1 style={{margin:"8px 0",fontSize:"clamp(2rem, 5vw, 3rem)"}}>MRI Live Mirror</h1>
   <p style={{maxWidth:680,lineHeight:1.7,color:"var(--muted, #64748b)"}}>Explore a real-time, MRI-inspired camera visualisation with motion tracking. This is a visual learning experiment, not a medical imaging device.</p>
  </div>
  <MriLiveMirror/>
  <p style={{maxWidth:820,margin:"14px auto 0",fontSize:13,lineHeight:1.6,color:"var(--muted, #64748b)"}}>Privacy: the camera stream is processed in your browser and is not uploaded or stored by this feature. Camera access requires your permission and a secure HTTPS connection.</p>
 </main>;
}
