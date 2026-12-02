# Knoviq

> An AI-powered interactive learning and review platform.

**Knoviq** is a React project I'm building to learn modern web development while creating something actually useful for studying.

### Status

**Early development.** Lesson generation is live: type a topic, get a short lesson and quiz. One per user per day.

### Environment

- Client: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- API (Vercel): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `AI_WORKER_URL`, `AI_WORKER_SECRET`
- Worker (Cloudflare): `GROQ_API_KEY`, `WORKER_SECRET` (must match `AI_WORKER_SECRET`)

Lesson generation calls the Cloudflare Worker in `worker/index.js`; Groq's key never reaches Vercel or the browser.

### The Idea

Enter a topic → generate a lesson → learn → practice → see your progress.

The goal is to make studying feel a little more interactive and less like staring at a wall of notes.

### Stack

- React
- Vite
- JavaScript
- Vercel Functions
- Supabase (Postgres + Auth + RLS)
- Groq (gpt-oss-120b), called from a Cloudflare Worker (lesson generation)
- GitHub

### Note

This project is primarily being built as a learning project and portfolio piece.

More coming soon.
