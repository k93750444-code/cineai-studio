"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Aperture, AudioLines, Clapperboard, Film, FolderOpen, Image as ImageIcon,
  LayoutDashboard, Menu, Mic2, Plus, Settings, Sparkles, Users, Video,
  Wallet, WandSparkles, ArrowUpRight, Play, LoaderCircle, CheckCircle2, Save,
  AlertCircle, Download, ChevronDown, PanelLeftClose
} from "lucide-react";
import type { FilmPlan } from "@/lib/types";

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "AI Movie Maker", icon: Clapperboard },
  { label: "Storyboard", icon: Film },
  { label: "Image Studio", icon: ImageIcon },
  { label: "Video Studio", icon: Video },
  { label: "Audio Studio", icon: AudioLines },
  { label: "Characters", icon: Users },
  { label: "My Projects", icon: FolderOpen }
];

const demoProjects = [
  { title: "The Last Kingdom", type: "Fantasy short film", date: "Today", status: "Draft", color: "purple" },
  { title: "A Journey Beyond", type: "Cinematic trailer", date: "Yesterday", status: "Storyboard", color: "blue" },
  { title: "Midnight in Mumbai", type: "Short film", date: "2 days ago", status: "Images ready", color: "orange" }
];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("Fantasy");
  const [style, setStyle] = useState("Cinematic realism");
  const [language, setLanguage] = useState("English");
  const [shotCount, setShotCount] = useState(8);
  const [plan, setPlan] = useState<FilmPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageJob, setImageJob] = useState("");
  const [imageResultUrl, setImageResultUrl] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [savedProjectId, setSavedProjectId] = useState("");
  const [projects, setProjects] = useState<Array<{id:string;title:string;genre:string|null;status:string;created_at:string}>>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  const totalShots = useMemo(() => plan?.scenes.reduce((n, s) => n + s.shots.length, 0) || 0, [plan]);

  async function generatePlan() {
    setError(""); setNotice(""); setLoading(true); setPlan(null);
    try {
      const response = await fetch("/api/director", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, genre, style, language, shotCount })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Could not generate the film plan.");
      setPlan(data.plan);
      setNotice("Your film plan is ready. Review the scenes and shots below.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  async function generateImage() {
    setError(""); setNotice(""); setImageJob(""); setImageResultUrl(""); setImageLoading(true);
    try {
      const response = await fetch("/api/generate/image", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: imagePrompt, image_size: "landscape_16_9" })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Image job could not be submitted.");
      setImageJob(data.job_id);
      setNotice("Image generation started. Waiting for the result...");
      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 4000));
        const statusResponse = await fetch("/api/generate/status", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ job_id: data.job_id })
        });
        const statusData = await statusResponse.json();
        if (!statusResponse.ok || !statusData.success) throw new Error(statusData.error || "Could not check image status.");
        if (statusData.status === "completed") {
          const url = statusData.result?.images?.[0]?.url;
          if (typeof url === "string") {
            setImageResultUrl(url);
            setNotice("Your image is ready.");
          } else {
            setNotice("Generation completed. The provider returned an output, but no standard image URL was found.");
          }
          return;
        }
        if (statusData.status === "failed") throw new Error(statusData.error || "Image generation failed at the provider.");
      }
      setNotice("Your image is still processing. You can leave this page and check your generation history later.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image generation failed.");
    } finally { setImageLoading(false); }
  }

  useEffect(() => {
    if (active !== "My Projects") return;
    let cancelled = false;
    setProjectsLoading(true);
    fetch("/api/projects")
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.error || "Could not load projects.");
        if (!cancelled) setProjects(data.projects || []);
      })
      .catch(error => { if (!cancelled) setError(error instanceof Error ? error.message : "Could not load projects."); })
      .finally(() => { if (!cancelled) setProjectsLoading(false); });
    return () => { cancelled = true; };
  }, [active]);

  async function openProject(id: string) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/projects/${id}`);
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Could not open project.");
      setPrompt(data.project.prompt || "");
      setGenre(data.project.genre || "Adventure");
      setStyle(data.project.visual_style || "Cinematic realism");
      setLanguage(data.project.language || "English");
      setPlan(data.project.film_plan as FilmPlan);
      setSavedProjectId(data.project.id);
      setActive("AI Movie Maker");
      setNotice("Saved project loaded.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not open project.");
    }
  }

  async function saveProject() {
    if (!plan) return;
    setSavingProject(true); setError(""); setNotice(""); setSavedProjectId("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: plan.title,
          prompt,
          genre,
          visual_style: style,
          language,
          film_plan: plan
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Could not save this project.");
      setSavedProjectId(data.project.id);
      setNotice("Project saved to your CineAI account.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save project.");
    } finally {
      setSavingProject(false);
    }
  }

  const startMovie = () => { setActive("AI Movie Maker"); setPlan(null); setError(""); setNotice(""); };
  const sectionTitle = active === "Overview" ? "Your creative workspace" : active;

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Aperture size={23}/></div>
          <div><strong>CineAI</strong><span>STUDIO</span></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><PanelLeftClose size={18}/></button>
        </div>
        <button className="new-project" onClick={startMovie}><Plus size={17}/> Create new movie</button>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${active === item.label ? "active" : ""}`} onClick={() => {setActive(item.label); setMobileNav(false); setError(""); setNotice("");}}>
              <Icon size={17}/><span>{item.label}</span>{item.label === "AI Movie Maker" && <span className="nav-new">NEW</span>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="credit-card">
            <div className="credit-icon"><Sparkles size={16}/></div>
            <div><strong>Starter workspace</strong><span>Connect your account to enable credits</span></div>
            <ArrowUpRight size={15}/>
          </div>
          <button className="nav-item"><Settings size={17}/><span>Settings</span></button>
          <div className="profile">
            <div className="avatar">C</div>
            <div><strong>Creator account</strong><span>Local preview</span></div>
            <ChevronDown size={15}/>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-button mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Open menu"><Menu size={20}/></button>
            <div className="breadcrumb">Workspace <span>/</span> <strong>{sectionTitle}</strong></div>
          </div>
          <div className="top-actions">
            <Link className="sign-in-link" href="/login">Sign in</Link>
            <div className="plan-pill"><span className="status-dot"/> Prototype mode</div>
            <button className="icon-button" aria-label="Settings"><Settings size={18}/></button>
            <div className="avatar small">C</div>
          </div>
        </header>

        <div className="content">
          {active === "Overview" && <>
            <div className="welcome-row">
              <div><div className="eyebrow"><Sparkles size={13}/> YOUR AI FILMMAKING WORKSPACE</div><h1>Make something <em>cinematic.</em></h1><p>From a single idea to a complete film production workflow.</p></div>
              <button className="primary-button" onClick={startMovie}><Plus size={17}/> New project</button>
            </div>
            <div className="hero-panel">
              <div className="hero-copy">
                <div className="hero-tag"><WandSparkles size={14}/> AI FILM DIRECTOR</div>
                <h2>Your next film<br/>starts with an idea.</h2>
                <p>Write a prompt. Build a story. Generate scenes, shots and cinematic visuals with one creative workflow.</p>
                <button className="hero-button" onClick={startMovie}>Create your first movie <ArrowUpRight size={16}/></button>
              </div>
              <div className="hero-art">
                <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
                <div className="film-card card-back"><div className="fake-scene scene-two"/><span>SCENE 02 · WIDE</span></div>
                <div className="film-card card-front"><div className="fake-scene scene-one"><div className="scene-glow"/></div><span><i/> SCENE 01 · ESTABLISHING</span></div>
                <div className="floating-chip"><Sparkles size={13}/> Story to screen</div>
              </div>
            </div>
            <div className="section-heading"><div><h3>Creative tools</h3><p>Everything you need to shape your next production.</p></div><span className="muted-label">8 TOOLS</span></div>
            <div className="tools-grid">
              {[
                {name:"AI Movie Maker",desc:"Turn a story prompt into a film plan.",icon:Clapperboard,accent:"violet"},
                {name:"Storyboard",desc:"Plan scenes, shots and camera moves.",icon:Film,accent:"blue"},
                {name:"Image Studio",desc:"Create cinematic still images.",icon:ImageIcon,accent:"pink"},
                {name:"Video Studio",desc:"Bring your stills to life with motion.",icon:Video,accent:"cyan"},
                {name:"Audio Studio",desc:"Plan voice, dialogue and sound.",icon:Mic2,accent:"orange"},
                {name:"Characters",desc:"Build a consistent cast of characters.",icon:Users,accent:"green"}
              ].map(tool => {const Icon = tool.icon; return <button className="tool-card" key={tool.name} onClick={() => setActive(tool.name)}><div className={`tool-icon ${tool.accent}`}><Icon size={19}/></div><div><strong>{tool.name}</strong><p>{tool.desc}</p></div><ArrowUpRight size={16} className="tool-arrow"/></button>;})}
            </div>
            <div className="section-heading projects-heading"><div><h3>Recent projects</h3><p>Pick up where your creativity left off.</p></div><button className="text-button" onClick={() => setActive("My Projects")}>View all <ArrowUpRight size={14}/></button></div>
            <div className="projects-grid">{demoProjects.map((p,i) => <button className="project-card" key={p.title} onClick={() => {setActive("My Projects");setNotice("Project library is in prototype mode. Connect Supabase to persist projects.");}}><div className={`project-thumb thumb-${i}`}><div className="thumb-grain"/><span className="thumb-index">0{i+1}</span><span className="thumb-type">{p.type}</span></div><div className="project-meta"><div><strong>{p.title}</strong><span>{p.date}</span></div><span className="project-status">{p.status}</span></div></button>)}</div>
          </>}

          {active === "AI Movie Maker" && <div className="studio-page">
            <div className="page-heading"><div className="eyebrow"><Clapperboard size={13}/> AI FILM DIRECTOR</div><h1>Turn your idea into a <em>film plan.</em></h1><p>Describe your story. Your AI director will create characters, scenes and camera-ready shots.</p></div>
            <div className="maker-layout">
              <div className="panel prompt-panel">
                <div className="panel-title"><div><span className="step-number">01</span><strong>Your story</strong></div><span className="muted-label">REQUIRED</span></div>
                <label className="field-label" htmlFor="story">What should happen in your film?</label>
                <textarea id="story" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="A lone explorer discovers an ancient city hidden beneath the desert. As night falls, the city begins to awaken..." rows={7}/>
                <div className="field-hint">Tip: Include the main character, setting, conflict and mood.</div>
                <div className="form-grid">
                  <div><label className="field-label">Genre</label><select value={genre} onChange={e=>setGenre(e.target.value)}>{["Fantasy","Adventure","Sci-fi","Drama","Thriller","Documentary","Horror","Romance"].map(x=><option key={x}>{x}</option>)}</select></div>
                  <div><label className="field-label">Visual style</label><select value={style} onChange={e=>setStyle(e.target.value)}>{["Cinematic realism","3D animation","Anime-inspired","Documentary","Photorealistic","Stylized illustration"].map(x=><option key={x}>{x}</option>)}</select></div>
                  <div><label className="field-label">Language</label><select value={language} onChange={e=>setLanguage(e.target.value)}>{["English","Hindi","Kannada","Urdu","Tamil","Telugu","Bengali"].map(x=><option key={x}>{x}</option>)}</select></div>
                  <div><label className="field-label">Approx. shots</label><select value={shotCount} onChange={e=>setShotCount(Number(e.target.value))}>{[4,6,8,12,16,20,24].map(x=><option key={x} value={x}>{x} shots</option>)}</select></div>
                </div>
                <button className="primary-button full-button" disabled={loading || prompt.trim().length < 10} onClick={generatePlan}>{loading ? <><LoaderCircle className="spin" size={17}/> Directing your story...</> : <><Sparkles size={17}/> Generate film plan</>}</button>
                <p className="fine-print">Uses your configured Gemini API key. API usage may incur charges.</p>
              </div>
              <div className="panel director-notes">
                <div className="panel-title"><div><span className="step-number">02</span><strong>Director&apos;s brief</strong></div><span className="live-tag">READY</span></div>
                <div className="brief-visual"><div className="brief-sun"/><div className="brief-mountain m1"/><div className="brief-mountain m2"/><div className="brief-horizon"/></div>
                <h3>A thoughtful film starts with a strong visual plan.</h3>
                <p>Your director will build a connected sequence with shot descriptions, camera direction and character references.</p>
                <div className="brief-points"><span><CheckCircle2 size={15}/> Story continuity</span><span><CheckCircle2 size={15}/> Camera language</span><span><CheckCircle2 size={15}/> Character profiles</span></div>
              </div>
            </div>
            {error && <div className="alert error"><AlertCircle size={17}/>{error}</div>}
            {notice && <div className="alert success"><CheckCircle2 size={17}/>{notice}</div>}
            {plan && <div className="plan-results">
              <div className="result-header"><div><div className="eyebrow">YOUR FILM PLAN</div><h2>{plan.title}</h2><p>{plan.logline}</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="secondary-button" onClick={()=>navigator.clipboard?.writeText(JSON.stringify(plan,null,2))}><Download size={15}/> Copy JSON</button><button className="primary-button" disabled={savingProject || !!savedProjectId} onClick={saveProject}>{savingProject ? <><LoaderCircle className="spin" size={15}/> Saving...</> : savedProjectId ? <><CheckCircle2 size={15}/> Saved</> : <><Save size={15}/> Save project</>}</button></div></div>
              <div className="stats-row"><div><strong>{plan.scenes.length}</strong><span>Scenes</span></div><div><strong>{totalShots}</strong><span>Shots</span></div><div><strong>{plan.characters.length}</strong><span>Characters</span></div><div><strong>{plan.genre}</strong><span>Genre</span></div></div>
              <div className="synopsis"><span className="muted-label">SYNOPSIS</span><p>{plan.synopsis}</p></div>
              <h3 className="result-section-title">Character bible</h3>
              <div className="character-grid">{plan.characters.map(c=><div className="character-card" key={c.character_id}><div className="character-avatar"><Users size={20}/></div><div><strong>{c.name}</strong><span>{c.role}</span><p>{c.appearance}</p><small>{c.clothing}</small></div></div>)}</div>
              <h3 className="result-section-title">Scene breakdown</h3>
              {plan.scenes.map(scene=><div className="scene-card" key={scene.scene_id}><div className="scene-head"><div><span className="muted-label">{scene.scene_id.toUpperCase()}</span><h3>{scene.title}</h3><p>{scene.location} · {scene.time_of_day}</p></div><span className="shot-count">{scene.shots.length} shots</span></div><p className="scene-desc">{scene.description}</p>{scene.shots.map(shot=><div className="shot-row" key={shot.shot_number}><div className="shot-num">{String(shot.shot_number).padStart(2,"0")}</div><div className="shot-info"><strong>{shot.camera_angle} <span>·</span> {shot.camera_movement}</strong><p>{shot.description}</p><small>IMAGE PROMPT · {shot.image_prompt}</small></div><span className="duration">{shot.duration_seconds}s</span></div>)}</div>)}
            </div>}
          </div>}

          {active === "Image Studio" && <div className="studio-page"><div className="page-heading"><div className="eyebrow"><ImageIcon size={13}/> IMAGE GENERATION</div><h1>Build your visual <em>world.</em></h1><p>Create cinematic keyframes, character references and concept art.</p></div><div className="panel prompt-panel"><label className="field-label">Image prompt</label><textarea rows={5} value={imagePrompt} onChange={e=>setImagePrompt(e.target.value)} placeholder="A cinematic wide shot of an ancient desert kingdom at golden hour, atmospheric dust, realistic film lighting..."/><button className="primary-button full-button" disabled={imageLoading || imagePrompt.trim().length < 5} onClick={generateImage}>{imageLoading ? <><LoaderCircle className="spin" size={17}/> Submitting...</> : <><Sparkles size={17}/> Generate image job</>}</button><p className="fine-print">Requires FAL_KEY and a configured image model. Generation is billed by the provider.</p>{imageJob && <div className="alert success">Generation job: {imageJob}</div>}{imageResultUrl && <div style={{marginTop:18}}><img src={imageResultUrl} alt="Generated cinematic image" style={{display:"block",width:"100%",height:"auto",borderRadius:10,border:"1px solid #343746"}}/></div>}</div>{error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}</div>}

          {active === "My Projects" && <div className="studio-page">
            <div className="page-heading"><div className="eyebrow"><FolderOpen size={13}/> YOUR LIBRARY</div><h1>Your saved <em>projects.</em></h1><p>Film plans saved to your signed-in CineAI account.</p></div>
            {projectsLoading && <div className="panel">Loading your projects...</div>}
            {!projectsLoading && projects.length === 0 && <div className="panel placeholder-panel"><div className="placeholder-icon"><FolderOpen size={27}/></div><h2>No saved projects yet</h2><p>Generate a film plan, then choose Save project to keep it in your account.</p><button className="secondary-button" onClick={()=>setActive("AI Movie Maker")}>Create a film plan <ArrowUpRight size={15}/></button></div>}
            <div className="projects-grid">{projects.map(project=><button className="project-card" key={project.id} onClick={()=>openProject(project.id)}><div className="project-thumb thumb-0"><div className="thumb-grain"/><span className="thumb-index">FILM PLAN</span><span className="thumb-type">{project.genre || "Creative project"}</span></div><div className="project-meta"><div><strong>{project.title}</strong><span>{new Date(project.created_at).toLocaleDateString()}</span></div><span className="project-status">{project.status}</span></div></button>)}</div>
            {error && <div className="alert error"><AlertCircle size={17}/>{error}</div>}
          </div>}
          {active !== "Overview" && active !== "AI Movie Maker" && active !== "Image Studio" && active !== "My Projects" && <div className="studio-page"><div className="page-heading"><div className="eyebrow"><Sparkles size={13}/> CINEAI WORKSPACE</div><h1>{active} <em>studio.</em></h1><p>This workspace is included in the project foundation. Connect the relevant provider and complete its workflow in the next development phase.</p></div><div className="panel placeholder-panel"><div className="placeholder-icon"><WandSparkles size={27}/></div><h2>{active} is ready for implementation</h2><p>The navigation and application foundation are in place. This module will be connected to the generation pipeline as the next step.</p><button className="secondary-button" onClick={()=>setActive("AI Movie Maker")}>Open AI Movie Maker <ArrowUpRight size={15}/></button></div>{notice && <div className="alert success">{notice}</div>}</div>}
        </div>
        <footer className="footer"><span>© 2026 CineAI Studio</span><span>Creative tools for the next generation of filmmakers</span><span>Prototype · Provider setup required</span></footer>
      </section>
    </main>
  );
}
