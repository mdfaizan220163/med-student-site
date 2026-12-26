'use client';
import { useEffect, useRef, useState } from 'react';

const W=640,H=480,SW=160,SH=120;
const FILTERS=['grayscale(1) contrast(1.5) brightness(.9)','grayscale(1) invert(1) contrast(1.4)','grayscale(1) contrast(1.3) sepia(1) hue-rotate(170deg) saturate(3)'];
const MODES=['MRI','Inverted','Heat'];

export default function MriLiveMirror(){
 const canvasRef=useRef(null),videoRef=useRef(null),stateRef=useRef({mode:0,sens:30});
 const [running,setRunning]=useState(false),[mode,setMode]=useState(0),[sens,setSens]=useState(30),[error,setError]=useState('');
 useEffect(()=>{stateRef.current.mode=mode;},[mode]);
 useEffect(()=>{stateRef.current.sens=sens;},[sens]);
 useEffect(()=>{
  if(!running)return;
  const v=videoRef.current,c=canvasRef.current,x=c.getContext('2d');
  const sm=document.createElement('canvas');sm.width=SW;sm.height=SH;
  const sx=sm.getContext('2d',{willReadFrequently:true});
  let prev=null,cx=null,cy=null,bw=0,bh=0,trail=[],raf,stream,alive=true;
  const loop=(t)=>{
   if(!alive)return;
   const vw=v.videoWidth||W,vh=v.videoHeight||H;
   sx.save();sx.translate(SW,0);sx.scale(-1,1);sx.drawImage(v,0,0,SW,SH);sx.restore();
   const d=sx.getImageData(0,0,SW,SH).data,g=new Uint8Array(SW*SH),mask=new Uint8Array(SW*SH);
   const threshold=stateRef.current.sens;
   for(let i=0;i<g.length;i++)g[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)|0;
   let n=0,mx=0,my=0,x0=SW,x1=0,y0=SH,y1=0;
   if(prev)for(let j=0;j<g.length;j++)if(Math.abs(g[j]-prev[j])>threshold){
    mask[j]=1;const px=j%SW,py=(j/SW)|0;n++;mx+=px;my+=py;
    if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
   }
   prev=g;const f=W/SW,found=n>40;
   if(found){
    const tx=mx/n*f,ty=my/n*f,tw=Math.max(60,(x1-x0)*f*.9),th=Math.max(60,(y1-y0)*f*.9);
    if(cx===null){cx=tx;cy=ty;bw=tw;bh=th;}
    cx+=(tx-cx)*.3;cy+=(ty-cy)*.3;bw+=(tw-bw)*.2;bh+=(th-bh)*.2;
    trail.push([cx,cy]);if(trail.length>25)trail.shift();
   }else if(trail.length)trail.shift();
   x.save();x.translate(W,0);x.scale(-1,1);x.filter=FILTERS[stateRef.current.mode];x.drawImage(v,0,0,W,H);x.restore();x.filter='none';
   x.fillStyle='rgba(80,220,255,.45)';
   for(let k=0;k<mask.length;k++)if(mask[k])x.fillRect((k%SW)*f,((k/SW)|0)*f,f,f);
   const gr=x.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.85);
   gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.65)');x.fillStyle=gr;x.fillRect(0,0,W,H);
   x.fillStyle='rgba(120,255,200,.25)';x.fillRect(0,(t/12)%H,W,3);
   if(trail.length>1){x.strokeStyle='rgba(255,213,74,.8)';x.lineWidth=2;x.beginPath();x.moveTo(trail[0][0],trail[0][1]);trail.forEach(p=>x.lineTo(p[0],p[1]));x.stroke();}
   if(found&&cx!==null){
    const bx=cx-bw/2,by=cy-bh/2;x.strokeStyle='#ffd54a';x.lineWidth=2;x.strokeRect(bx,by,bw,bh);
    x.beginPath();x.moveTo(cx-12,cy);x.lineTo(cx+12,cy);x.moveTo(cx,cy-12);x.lineTo(cx,cy+12);x.stroke();
    x.fillStyle='#ffd54a';x.font='bold 13px monospace';x.fillText('MOTION TRACK',Math.max(4,bx),Math.max(14,by-6));
    const iw=150,ih=Math.min(170,150*bh/bw),vx=((W-(bx+bw))/W)*vw,vy=by/H*vh,vwid=bw/W*vw,vhei=bh/H*vh;
    x.save();x.beginPath();x.rect(W-iw-10,10,iw,ih);x.clip();x.translate(W,0);x.scale(-1,1);x.filter='grayscale(1) invert(1) contrast(1.6)';
    x.drawImage(v,Math.max(0,vx),Math.max(0,vy),Math.max(10,vwid),Math.max(10,vhei),10,10,iw,ih);x.restore();x.filter='none';
    x.strokeStyle='#4ff';x.strokeRect(W-iw-10,10,iw,ih);x.fillStyle='#4ff';x.font='11px monospace';x.fillText('ZOOM · T2',W-iw-6,ih+24);
   }
   x.fillStyle='rgba(255,255,255,.8)';x.font='12px monospace';x.fillText('MRI LIVE · AXIAL · '+(found?'MOTION':'STILL'),10,H-10);
   raf=requestAnimationFrame(loop);
  };
  navigator.mediaDevices?.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
   .then(s=>{stream=s;v.srcObject=s;return v.play();})
   .then(()=>{if(alive)raf=requestAnimationFrame(loop);})
   .catch(()=>{setError('Camera blocked or unavailable. Allow camera access and use HTTPS.');setRunning(false);});
  return()=>{alive=false;cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(track=>track.stop());};
 },[running]);
 const panel={background:'#171c23',color:'#e8ecf1',border:'1px solid #2a323d',borderRadius:14,padding:12,maxWidth:820,margin:'0 auto'};
 const btn={font:'inherit',background:'#171c23',color:'#e8ecf1',border:'1px solid #394553',borderRadius:10,padding:'9px 12px',cursor:'pointer',minHeight:44};
 return <section style={panel}>
  <h2 style={{margin:'0 0 4px'}}>MRI Live Mirror</h2>
  <p style={{margin:'0 0 10px',color:'#aab4c0',fontSize:14}}>Move your hand and the visual tracker follows motion. Processing stays in your browser.</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',marginBottom:10}}>
   <button style={{...btn,background:'#4aa3ff',color:'#04121f',fontWeight:600}} onClick={()=>{setError('');setRunning(r=>!r);}}>{running?'Stop camera':'Start camera'}</button>
   <button style={btn} onClick={()=>setMode(m=>(m+1)%3)}>Mode: {MODES[mode]}</button>
   <label style={{display:'flex',gap:8,alignItems:'center',fontSize:14}}>Sensitivity <input type="range" min="10" max="80" value={sens} onChange={e=>setSens(+e.target.value)}/></label>
  </div>
  <div style={{background:'#000',borderRadius:10,minHeight:240,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
   {!running&&<p style={{color:'#9aa4b2',textAlign:'center',padding:24}}>{error||'Tap “Start camera” and allow access.'}</p>}
   <video ref={videoRef} playsInline muted style={{display:'none'}}/>
   <canvas ref={canvasRef} width={W} height={H} style={{width:'100%',maxHeight:'72vh',objectFit:'contain',display:running?'block':'none'}}/>
  </div>
 </section>;
}
