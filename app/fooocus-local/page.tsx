"use client";

import { useState } from "react";

export default function FooocusLocalPage() {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState("Not checked");
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function checkConnection() {
    setConnection("Checking...");
    try {
      const response = await fetch("/api/fooocus/health", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.connected) throw new Error(data.error || "Fooocus API is unavailable.");
      setConnection("Connected");
      setMessage(data.message || "Fooocus API is responding.");
    } catch (error) {
      setConnection("Not connected");
      setMessage(error instanceof Error ? error.message : "Could not reach Fooocus-API.");
    }
  }

  async function generate() {
    setBusy(true);
    setMessage("");
    setImageUrl("");
    try {
      const response = await fetch("/api/fooocus/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Could not start generation.");
      setMessage("Generation started. Waiting for Fooocus...");
      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        const statusResponse = await fetch(`/api/fooocus/status?job_id=${encodeURIComponent(data.job_id)}`, { cache: "no-store" });
        const statusData = await statusResponse.json();
        if (!statusResponse.ok || !statusData.success) throw new Error(statusData.error || "Could not check generation status.");
        const status = String(statusData.status || "").toUpperCase();
        if (["SUCCESS", "FINISHED", "COMPLETED"].includes(status)) {
          if (!statusData.image_url) throw new Error("Fooocus finished but returned no image URL.");
          setImageUrl(statusData.image_url);
          setMessage("Image generated successfully.");
          return;
        }
        if (["FAILED", "ERROR"].includes(status)) throw new Error(statusData.error || "Fooocus generation failed.");
      }
      setMessage("Still processing. Check the Fooocus service for progress.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Image generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 860, margin: "48px auto", padding: 24, color: "var(--foreground, #eee)" }}>
      <p style={{ opacity: 0.7 }}>CineAI Studio / Local tools</p>
      <h1>Fooocus local image generation</h1>
      <p>This page is for local development only. Run CineAI Studio and Fooocus-API on the same computer.</p>
      <button onClick={checkConnection} style={{ padding: "10px 16px", margin: "12px 0" }}>Check Fooocus connection</button>
      <p>Connection: <strong>{connection}</strong></p>
      <label htmlFor="fooocus-prompt">Image prompt</label>
      <textarea id="fooocus-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={5} maxLength={2000} style={{ display: "block", width: "100%", margin: "10px 0", padding: 12 }} placeholder="A cinematic wide shot of an ancient desert kingdom at golden hour..." />
      <button disabled={busy || prompt.trim().length < 5} onClick={generate} style={{ padding: "12px 18px" }}>{busy ? "Generating..." : "Generate with local Fooocus"}</button>
      {message && <p role="status" style={{ marginTop: 16 }}>{message}</p>}
      {imageUrl && <img src={imageUrl} alt="Generated with local Fooocus" style={{ display: "block", maxWidth: "100%", height: "auto", marginTop: 24, borderRadius: 12 }} />}
      <p style={{ marginTop: 28, opacity: 0.7 }}>The deployed Vercel app cannot access your computer's localhost. This page will not generate images on the hosted preview.</p>
    </main>
  );
}
