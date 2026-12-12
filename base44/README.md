# CineAI Studio Base44 backend

This directory contains the backend-only Base44 project configuration and data entities.

## Existing architecture

- Frontend: Next.js on Vercel
- Source control: GitHub
- Backend target: Base44 app ID `6b1d4b04a63bc5210ac35850`

## Resources

- `config.jsonc`: backend-only Base44 project configuration
- `entities/project.jsonc`: user-owned film projects
- `entities/generation-job.jsonc`: user-owned image/video/audio job records

## Important migration status

These files are a backend foundation only. They do not yet replace the live Supabase authentication or API routes. Keep the existing Supabase configuration until Base44 entities, authentication, backend functions, and end-to-end ownership checks have been deployed and tested.

## Linking and deployment

Authenticate with the Base44 CLI and link this local repository to the existing app using the documented Base44 CLI workflow. Do not create a second app. Review generated files before committing. Then push the entities and deploy backend resources using the Base44 CLI.

Never commit Base44 access tokens, provider API keys, or local app-link files. Add provider secrets through Base44's secret settings.
