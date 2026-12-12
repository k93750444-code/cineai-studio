# CineAI Studio implementation roadmap

## Phase 1 — Foundation
- [x] Responsive dashboard shell
- [x] AI movie-maker form
- [x] Gemini director endpoint
- [x] Story-plan validation
- [x] fal.ai image/video submission adapters
- [x] Supabase SQL schema and RLS baseline
- [x] Capacitor configuration
- [ ] Supabase SSR login/logout UI
- [ ] Persist projects, scenes, characters and shots
- [ ] Auth checks on all API routes

## Phase 2 — Generation workflow
- [ ] Add provider model catalog and model-specific input schemas
- [ ] Add image job polling and output preview
- [ ] Add video job polling and output preview
- [ ] Store assets in private object storage
- [ ] Add job cancellation and safe retries
- [ ] Add licensed speech synthesis adapter
- [ ] Add music/SFX provider adapter

## Phase 3 — Editing and export
- [ ] Add clip ordering and timeline
- [ ] Add voice and music tracks
- [ ] Add subtitles and transitions
- [ ] Create isolated FFmpeg worker
- [ ] Export MP4 to object storage
- [ ] Add signed download links

## Phase 4 — Commercial readiness
- [ ] Atomic credit ledger and idempotency
- [ ] Payment provider checkout and verified webhooks
- [ ] Moderation and abuse prevention
- [ ] Usage and cost dashboard
- [ ] Privacy, deletion and retention flows
- [ ] Terms, pricing and refund policies
- [ ] Load and security testing

## Phase 5 — Android
- [ ] Deploy web backend
- [ ] Configure Capacitor server URL
- [ ] Install Android Studio and SDK
- [ ] Add native splash screen and app icon
- [ ] Test login, uploads, notifications and downloads
- [ ] Prepare Play Store listing and policy disclosures
