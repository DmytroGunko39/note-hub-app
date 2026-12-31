# NoteHub

A full-stack note-taking app built with Next.js 15 (App Router) and React 19. NoteHub lets users sign up, organize notes by tags, search and paginate through them, and manage their profile — all wrapped in a custom-built dark premium UI.

**Live demo:** https://note-hub-dg.vercel.app

This repository contains the **web client** only. The REST API it talks to is a separate
repository that I built as well:

**API:** [DmytroGunko39/Notehub-backend](https://github.com/DmytroGunko39/Notehub-backend) —
Express 5, MongoDB/Mongoose, token authentication with refresh, a Vitest + Supertest test
suite (unit tests and integration tests against an in-memory MongoDB), and CI on GitHub
Actions.

## Features

- **Authentication** — sign up, sign in, forgot/reset password, and session-based auth via httpOnly cookies
- **Notes management** — create, view, filter by tag, search, and paginate notes
- **Parallel routes & intercepted modals** — note details open in a modal on top of the list (via Next.js `@modal` parallel routes) while still being deep-linkable as a full page
- **Profile page** — view and manage account details
- **Custom UI components** — hand-built dropdown menus and a cross-browser custom `<select>` replacement (native option popups can't be styled consistently across browsers)
- **Dark premium design system** — CSS Modules + CSS custom properties, fully responsive (mobile-first: ≤768px, tablet 769–1024px, desktop ≥1025px)

## Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org) (App Router, Turbopack)
- **UI:** React 19, CSS Modules (no Tailwind, no inline styles)
- **State & data:** [Zustand](https://github.com/pmndrs/zustand) for auth state, [TanStack Query](https://tanstack.com/query) for server state
- **Forms & validation:** [Formik](https://formik.org) + [Yup](https://github.com/jquense/yup)
- **HTTP:** [Axios](https://axios-http.com)
- **Pagination:** [react-paginate](https://github.com/AdeleD/react-paginate)
- **Language:** TypeScript

## Architecture

The app follows a **Backend-for-Frontend (BFF) proxy pattern**:

- The browser talks only to Next.js API routes under `app/api/`
- Those route handlers proxy requests to the [NoteHub API](https://github.com/DmytroGunko39/Notehub-backend), attaching/refreshing auth tokens server-side
- This keeps the `refreshToken` in an httpOnly cookie (never exposed to client JS) and avoids CORS issues entirely

```
Browser → Next.js API routes (app/api/*) → NoteHub API (Express 5 / MongoDB)
```

### Project structure

```
app/
  (auth routes)/      sign-in, sign-up, forgot/reset password
  (private routes)/   notes, profile (require authentication)
  @modal/             intercepted modal routes for note details
  api/                BFF proxy routes (auth, notes, users)
components/           reusable UI components (CSS Modules)
lib/
  api/                axios instances & API client functions
  store/              Zustand auth store
types/                shared TypeScript types
```

## Getting Started

### Prerequisites

- Node.js 18.18+ and npm

### Setup

1. Clone the repo and install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root:

   ```bash
   NEXT_PUBLIC_API_URL=http://localhost:3000
   BACKEND_URL=http://localhost:4000
   ```

   `NEXT_PUBLIC_API_URL` should point to your running Next.js app (the BFF proxy), not the backend directly. In production (e.g. on Vercel), set it to your deployed app URL, such as `https://your-app.vercel.app`.

   `BACKEND_URL` is the address of the [NoteHub API](https://github.com/DmytroGunko39/Notehub-backend). Only the server uses it. The backend's default port is 3000, the same as Next.js, so start it with `PORT=4000`.

   Both variables are required: without them the app stops with an error.

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server (Turbopack)     |
| `npm run build` | Build the app for production         |
| `npm run start` | Start the production server          |
| `npm run lint`  | Run ESLint                           |

## Deployment

The app is deployed on [Vercel](https://vercel.com). Make sure `NEXT_PUBLIC_API_URL` is set to the deployed app's own URL (not the backend), since all client requests are proxied through the app's own API routes, and `BACKEND_URL` to the address of the API on Render. If either is missing, the build fails.

The [NoteHub API](https://github.com/DmytroGunko39/Notehub-backend) is deployed separately on [Render](https://render.com). On the free tier the first request after a period of inactivity can take up to a minute while the service wakes up.
