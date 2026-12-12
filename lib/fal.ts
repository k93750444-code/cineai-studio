type FalSubmitResult = { request_id: string; status_url?: string; response_url?: string; cancel_url?: string };

function falKey() {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("fal.ai is not configured. Add FAL_KEY to .env.local.");
  return key;
}

export async function submitFalJob(model: string, input: Record<string, unknown>): Promise<FalSubmitResult> {
  const response = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`fal.ai submission failed (${response.status}): ${(await response.text()).slice(0, 400)}`);
  return response.json();
}

export async function getFalStatus(model: string, requestId: string) {
  const response = await fetch(`https://queue.fal.run/${model}/requests/${requestId}/status`, {
    headers: { Authorization: `Key ${falKey()}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`fal.ai status failed (${response.status}).`);
  return response.json();
}

export async function getFalResult(model: string, requestId: string) {
  const response = await fetch(`https://queue.fal.run/${model}/requests/${requestId}`, {
    headers: { Authorization: `Key ${falKey()}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`fal.ai result failed (${response.status}).`);
  return response.json();
}
