import Link from "next/link";
import {ArrowLeft,BookOpen,ExternalLink,Library,ShieldCheck} from "lucide-react";
const chapters=["Reality Check","Fragility","Through the Tides","Reasons and Reality","Through the Milestone","Gratitude","The Verdict","The Written Words","The Four Letters of Love","The Cost of Freedom","Collision"];
export default function NovelPage(){
 return <main style={{minHeight:"100vh",background:"#0d0c18",color:"#f5f3ff",padding:"28px 18px 60px",fontFamily:"Arial,sans-serif"}}>
  <div style={{maxWidth:850,margin:"0 auto"}}>
   <Link href="/" style={{display:"inline-flex",alignItems:"center",gap:8,color:"#c4b5fd",textDecoration:"none",marginBottom:28}}><ArrowLeft size={17}/> Back to dashboard</Link>
   <div style={{border:"1px solid #34304d",borderRadius:20,padding:"clamp(22px,5vw,42px)",background:"linear-gradient(135deg,#211d3b,#141323)"}}>
    <div style={{display:"flex",alignItems:"center",gap:10,color:"#c4b5fd",fontSize:12,fontWeight:700,letterSpacing:2}}><Library size={17}/> 3FOURTH READING ROOM</div>
    <h1 style={{fontSize:"clamp(32px,7vw,52px)",lineHeight:1.08,margin:"18px 0 10px"}}>Wounds to Wings</h1>
    <p style={{fontSize:18,color:"#d0cce0",margin:0}}>A Journey of Reclamation and Rise</p>
    <p style={{color:"#aaa5bf",marginTop:12}}>By Adekoya Samuel Ebunoluwa · 2027 UTME prescribed reading text</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:24}}>
     <a href="https://www.jamb.gov.ng/uploads/news/4e9e0d7e-3c1c-48ad-8c50-36264d9670b0.pdf" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:8,padding:"12px 16px",borderRadius:9,background:"#a78bfa",color:"#171329",fontWeight:700,textDecoration:"none"}}><ExternalLink size={17}/> JAMB official notice</a>
     <a href="https://varsity.ng/wounds-to-wings-study-guide-pdf/" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:8,padding:"12px 16px",borderRadius:9,border:"1px solid #625b80",color:"#eeeaff",fontWeight:600,textDecoration:"none"}}><BookOpen size={17}/> Open chapter study guide</a>
    </div>
   </div>
   <section style={{marginTop:24,padding:22,border:"1px solid #37334c",borderRadius:14,background:"#171525"}}>
    <h2 style={{marginTop:0,fontSize:21}}>Where to read the complete novel</h2>
    <p style={{color:"#c4bfd4",lineHeight:1.7}}>This page is your separate novel-reading area. The links here include JAMB's official notice and an independent revision guide. The revision guide is not the full novel.</p>
    <div style={{display:"flex",gap:12,alignItems:"flex-start",padding:14,borderRadius:10,background:"#211f32"}}>
     <ShieldCheck size={22} color="#a78bfa"/>
     <p style={{margin:0,color:"#d6d1e5",lineHeight:1.6}}>For the complete text, use the official copy supplied through JAMB's approved process or a legitimate copy from the publisher. Avoid unofficial PDF copies.</p>
    </div>
   </section>
   <section style={{marginTop:24,padding:22,border:"1px solid #37334c",borderRadius:14,background:"#171525"}}>
    <h2 style={{marginTop:0,fontSize:21}}>Chapter checklist</h2>
    <p style={{color:"#aaa5bf",marginTop:0}}>Use this list to track your reading. Open the chapter study guide for revision notes.</p>
    <ol style={{paddingLeft:22,display:"grid",gap:12,color:"#e7e3f2"}}>{chapters.map((chapter,i)=><li key={chapter} style={{padding:"4px 0"}}><span style={{fontWeight:600}}>Chapter {i+1}: </span>{chapter}</li>)}</ol>
    <a href="https://varsity.ng/wounds-to-wings-study-guide-pdf/" target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:8,color:"#c4b5fd",marginTop:12}}>Read chapter summaries and revision questions <ExternalLink size={15}/></a>
   </section>
   <p style={{color:"#89839f",fontSize:12,lineHeight:1.6,marginTop:22}}>3FOURTH provides links to external learning resources. External sites are not operated by 3FOURTH.</p>
  </div>
 </main>;
}