import { z } from "zod";
import type { FilmPlan } from "./types";

const filmPlanSchema = z.object({
  title: z.string(),
  logline: z.string(),
  synopsis: z.string(),
  genre: z.string(),
  visual_style: z.string(),
  characters: z.array(z.object({
    character_id: z.string(),
    name: z.string(),
    role: z.string(),
    appearance: z.string(),
    clothing: z.string(),
    voice_description: z.string()
  })),
  scenes: z.array(z.object({
    scene_id: z.string(),
    title: z.string(),
    location: z.string(),
    time_of_day: z.string(),
    description: z.string(),
    shots: z.array(z.object({
      shot_number: z.number(),
      camera_angle: z.string(),
      camera_movement: z.string(),
      description: z.string(),
      character_ids: z.array(z.string()),
      image_prompt: z.string(),
      video_motion_prompt: z.string(),
      dialogue: z.string().optional(),
      duration_seconds: z.number()
    }))
  }))
});


function createLocalFilmPlan(input: {
  prompt: string; genre: string; style: string; language: string; shotCount: number;
}): FilmPlan {
  const words = input.prompt.trim().split(/\\s+/).slice(0, 8).join(" ");
  const title = words.length > 2 ? words.replace(/[.!?]$/, "") : "Untitled Cinematic Journey";
  const characters = [{
    character_id: "lead-character",
    name: "The Protagonist",
    role: "Lead character",
    appearance: "Distinctive, natural human appearance with consistent facial features and realistic proportions.",
    clothing: "Practical clothing suited to the story location and time period.",
    voice_description: "Natural, expressive, clear delivery."
  }];
  const sceneTemplates = [
    { title: "The Beginning", location: "Establishing location", time: "Dawn", description: "Introduce the world, protagonist, and central situation." },
    { title: "The Turning Point", location: "A meaningful story location", time: "Day", description: "A discovery or challenge changes the protagonist's direction." },
    { title: "The Climax", location: "The decisive location", time: "Dusk", description: "The protagonist faces the central challenge and makes a defining choice." }
  ];
  const scenes = sceneTemplates.map((scene, index) => {
    const count = Math.max(1, Math.floor(input.shotCount / 3) + (index < input.shotCount % 3 ? 1 : 0));
    const angles = ["wide establishing shot", "medium character shot", "close-up reaction", "over-the-shoulder shot", "tracking shot", "detail insert"];
    return {
      scene_id: `scene-${index + 1}`,
      title: scene.title,
      location: scene.location,
      time_of_day: scene.time,
      description: scene.description,
      shots: Array.from({ length: count }, (_, shotIndex) => ({
        shot_number: shotIndex + 1,
        camera_angle: angles[(shotIndex + index) % angles.length],
        camera_movement: shotIndex % 2 ? "slow cinematic tracking movement" : "controlled slow dolly",
        description: `${scene.description} The protagonist responds naturally; maintain continuity and clear screen direction.`,
        character_ids: ["lead-character"],
        image_prompt: `Cinematic realistic film still for ${input.genre}: ${scene.description} Lead character: natural human appearance, practical story-appropriate clothing. ${input.style}, detailed environment, motivated cinematic lighting, coherent composition, no text.`,
        video_motion_prompt: `Natural subtle body movement, realistic facial expression, gentle environmental motion, smooth ${shotIndex % 2 ? "tracking camera" : "dolly camera"} movement, preserve character identity and scene continuity.`,
        dialogue: "",
        duration_seconds: 5
      }))
    };
  });
  return {
    title,
    logline: `A ${input.genre.toLowerCase()} story inspired by: ${input.prompt.slice(0, 180)}`,
    synopsis: `A short ${input.genre.toLowerCase()} concept in which the protagonist encounters a challenge, discovers what matters, and makes a decisive choice. This starter storyboard is generated locally and can be edited before production. Original idea: ${input.prompt}`,
    genre: input.genre,
    visual_style: input.style,
    characters,
    scenes
  };
}
\nexport async function createFilmPlan(input: {
  prompt: string; genre: string; style: string; language: string; shotCount: number;
}): Promise<FilmPlan> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return createLocalFilmPlan(input);
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const instruction = `You are CineAI Studio's professional film director and storyboard supervisor.
Create a coherent, producible short-film plan from the user's idea.
Return ONLY valid JSON matching this exact shape:
{"title":"string","logline":"string","synopsis":"string","genre":"string","visual_style":"string","characters":[{"character_id":"stable-kebab-id","name":"string","role":"string","appearance":"specific visual traits","clothing":"specific outfit","voice_description":"voice direction"}],"scenes":[{"scene_id":"scene-01","title":"string","location":"string","time_of_day":"string","description":"string","shots":[{"shot_number":1,"camera_angle":"wide/medium/close-up/etc","camera_movement":"static/dolly/pan/tracking/etc","description":"what happens","character_ids":["character-id"],"image_prompt":"detailed still-image prompt, self-contained, include consistent character appearance","video_motion_prompt":"specific natural movement and camera movement","dialogue":"optional line","duration_seconds":5}]}]}
Requirements: requested language ${input.language}; genre ${input.genre}; visual style ${input.style}; approximately ${input.shotCount} shots total. Keep character IDs stable across scenes. Each image prompt must repeat the relevant character's identifying appearance and clothing so it can be generated independently. Keep scene continuity. Avoid copyrighted characters and direct imitation of living artists.`;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ role: "user", parts: [{ text: input.prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
    }),
    signal: AbortSignal.timeout(90000)
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${body.slice(0, 500)}`);
  }
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p: {text?: string}) => p.text || "").join("");
  if (!text) throw new Error("Gemini returned an empty response.");
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error("Gemini returned invalid JSON. Please try again."); }
  return filmPlanSchema.parse(parsed);
}
