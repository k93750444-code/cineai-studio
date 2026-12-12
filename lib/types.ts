export type Shot = {
  shot_number: number;
  camera_angle: string;
  camera_movement: string;
  description: string;
  character_ids: string[];
  image_prompt: string;
  video_motion_prompt: string;
  dialogue?: string;
  duration_seconds: number;
};

export type Scene = {
  scene_id: string;
  title: string;
  location: string;
  time_of_day: string;
  description: string;
  shots: Shot[];
};

export type Character = {
  character_id: string;
  name: string;
  role: string;
  appearance: string;
  clothing: string;
  voice_description: string;
};

export type FilmPlan = {
  title: string;
  logline: string;
  synopsis: string;
  genre: string;
  visual_style: string;
  characters: Character[];
  scenes: Scene[];
};

export type GenerationJob = {
  id: string;
  kind: "image" | "video" | "audio";
  status: "queued" | "processing" | "completed" | "failed";
  prompt: string;
  output_url?: string;
  error?: string;
  created_at: string;
};
