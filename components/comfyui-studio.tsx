"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, LoaderCircle, Monitor, Play, RefreshCw } from "lucide-react";

type ApiResult = { success: boolean; error?: string; connected?: boolean; prompt_id?: string; completed?: boolean; history?: Record<string, unknown> | null };

const exampleWorkflow = `{
  "3": {
    "class_type": "KSampler",
    "inputs": {
      "seed": 123456,
      "steps": 20,
      "cfg": 8,
      "sampler_name": "euler",
      "scheduler": "normal",
      "denoise": 1,
      "model": ["4", 0],
      "positive": ["6", 0],
      "negative": ["7", 0],
      "latent_image": ["5", 0]
    }
  }
}`;

export default function ComfyUIStudio() {
  const [prompt, setPrompt] = useState("");
  const [workflowText, setWorkflowText] = useState(exampleWorkflow);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [promptId, setPromptId] = useState("");
  const [message, setMessage] = useState("Connect to your local ComfyUI instance to begin.");
  const [error, setError] = useState("");

  async function checkConnection() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/comfyui", { cache: "no-store" });
      const data: ApiResult = await response.json();
      setConnected(Boolean(data.connected));
      setMessage(data.connected ? "ComfyUI is connected on this computer." : data.error || "ComfyUI is not reachable.");
      if (!response.ok) setError(data.error || "ComfyUI is not reachable.");
    } catch {
      setConnected(false); setError("Could not contact the local ComfyUI bridge."); setMessage("Connection failed.");
    } finally { setBusy(false); }
  }

  async function queueWorkflow() {
    setBusy(true); setError(""); setPromptId("");
    try {
      let workflow: Record<string, unknown>;
      try { workflow = JSON.parse(workflowText) as Record<string, unknown>; }
      catch { throw new Error("Workflow must be valid JSON exported in ComfyUI API format."); }
      if (!JSON.stringify(workflow).includes("__CINEAI_PROMPT__")) {
        throw new Error('Add __CINEAI_PROMPT__ to the text input of your workflow node, then export it again in API format.');
      }
      const response = await fetch("/api/comfyui", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "queue", prompt, workflow })
      });
      const data: ApiResult = await response.json();
      if (!response.ok || !data.success || !data.prompt_id) throw new Error(data.error || "ComfyUI could not queue this workflow.");
      setPromptId(data.prompt_id);
      setMessage("Workflow queued in ComfyUI. Open the ComfyUI tab to watch progress and view outputs.");
      setConnected(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not queue workflow."); }
    finally { setBusy(false); }
  }

  async function checkJob() {
    if (!promptId) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/comfyui", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", prompt_id: promptId })
      });
      const data: ApiResult = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Could not check the job.");
      setMessage(data.completed ? "ComfyUI has finished this workflow. Check its output panel for the generated files." : "The workflow is still queued or processing.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not check job status."); }
    finally { setBusy(false); }
  }

  return <div className="studio-page">
    <div className="page-heading"><div className="eyebrow"><Monitor size={13}/> LOCAL AI GENERATION</div><h1>Your local <em>ComfyUI studio.</em></h1><p>Run image and video workflows on your own computer without fal.ai keys or generation subscriptions.</p></div>
    <div className="panel prompt-panel">
      <div className="panel-title"><div><strong>Local connection</strong></div><span className={connected ? "live-tag" : "muted-label"}>{connected ? "CONNECTED" : "LOCAL ONLY"}</span></div>
      <p className="field-hint">This connection works when CineAI Studio is running locally on the same computer as ComfyUI. The hosted Vercel website cannot access your computer's localhost.</p>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",marginTop:14}}>
        <button className="secondary-button" disabled={busy} onClick={checkConnection}><RefreshCw size={15}/> Test ComfyUI connection</button>
        <a className="secondary-button" href="http://127.0.0.1:8188" target="_blank" rel="noreferrer">Open ComfyUI <Monitor size={15}/></a>
      </div>
      <p className="field-hint" style={{marginTop:12}}>{message}</p>
      {error && <div className="alert error"><CircleAlert size={16}/>{error}</div>}
    </div>
    <div className="panel prompt-panel" style={{marginTop:18}}>
      <div className="panel-title"><div><span className="step-number">01</span><strong>Generation prompt</strong></div><span className="muted-label">LOCAL WORKFLOW</span></div>
      <label className="field-label" htmlFor="comfy-prompt">Describe the image or video you want</label>
      <textarea id="comfy-prompt" rows={4} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Cinematic wide shot of a desert kingdom at sunset, realistic film lighting, detailed architecture..."/>
      <label className="field-label" htmlFor="comfy-workflow" style={{marginTop:16}}>ComfyUI API workflow JSON</label>
      <textarea id="comfy-workflow" rows={12} value={workflowText} onChange={e=>setWorkflowText(e.target.value)} spellCheck={false} style={{fontFamily:"monospace",fontSize:12}}/>
      <p className="field-hint">Export a workflow using ComfyUI's API format. Replace the text value in your positive-prompt node with <code>__CINEAI_PROMPT__</code>. Keep your own model and node connections in the workflow.</p>
      <button className="primary-button full-button" disabled={busy || !prompt.trim() || !workflowText.trim()} onClick={queueWorkflow}>{busy ? <><LoaderCircle className="spin" size={16}/> Working...</> : <><Play size={16}/> Queue local workflow</>}</button>
      {promptId && <div className="alert success" style={{marginTop:14}}><CheckCircle2 size={16}/> Job queued: {promptId}<button className="secondary-button" style={{marginLeft:"auto"}} disabled={busy} onClick={checkJob}>Check status</button></div>}
      <p className="fine-print">No cloud generation API is called. Model downloads, computer hardware and electricity may still have costs. Only use model files whose licences permit your intended use.</p>
    </div>
  </div>;
}
