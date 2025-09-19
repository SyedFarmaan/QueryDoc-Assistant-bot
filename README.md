## Assistant UI Chat App

This project is based on the excellent [assistant-ui](https://github.com/Yonom/assistant-ui) library and provides a full-stack starter for a chat experience with threads, authentication, and message history stored via Prisma.

Key additions in this app:
- Auto logout when the auth token expires or when the server returns 401.
- Thread delete confirmation modal with a loader while deleting.
- Thread list that refreshes after create/delete and message sending.

### Tech Stack
- Next.js App Router
- React + TypeScript
- Assistant UI (`@assistant-ui/react` and `@assistant-ui/react-ai-sdk`)
- Prisma + PostgreSQL/SQLite (per your Prisma config)
- Firebase (Google Auth flow trigger, optional)

---

## Installation

1) Clone the repo
```bash
git clone <your-repo-url>
cd my-chat-app
```

2) Install dependencies
```bash
npm install
# or: yarn install / pnpm install / bun install
```

3) Environment variables
Create a `.env.local` in the project root with required keys. At minimum:
```bash
OPENAI_API_KEY=sk-...your-openai-key...
JWT_SECRET=your-secret
DATABASE_URL=file:./dev.db # if using SQLite; or your Postgres URL
```

If you’re using Firebase auth, configure your Firebase values in `src/lib/firebase.ts` or, preferably, source them from env vars.

4) Prisma setup (if applicable)
```bash
npx prisma migrate dev
npx prisma generate
```

---

## Running the app

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open http://localhost:3000 in your browser.

---

## How this app helps you

- Provides a polished chat UI using `assistant-ui`, including message composer, streaming assistant responses, and thread switching.
- Persists threads and messages per user using Prisma, so you can revisit conversations.
- Includes email/password auth and Google sign-in flow that returns a short-lived JWT. The client automatically logs out when the token is expired or when a 401 is returned from any API call.
- Thread deletion is safe-guarded with a confirmation modal and shows a loader while the deletion is in-flight.

Relevant files to explore:
- `src/app/page.tsx` – App entry that gates authenticated vs unauthenticated views and validates token expiration on load.
- `src/app/assistant.tsx` – Main chat shell. Wires the runtime, loads threads/messages, handles auto-logout, and listens for global refresh/logout events.
- `src/components/assistant-ui/thread-list.tsx` – Sidebar thread list with delete confirmation modal and loader.
- `src/app/api/threads/route.ts` – Returns the authenticated user’s threads.
- `src/app/api/threads/[threadId]/route.ts` – DELETE endpoint for removing a thread.
- `src/app/api/threads/[threadId]/messages/route.ts` – Fetches messages for a given thread.
- `src/app/api/auth/login/route.ts` – Issues JWT on successful login.
- `src/components/authform.tsx` – UI for login/signup and Google sign-in.

---

## Notable behaviors

- Auto logout:
  - The client decodes the JWT and sets a timer to logout at `exp`.
  - If any API returns `401`, the app clears the token and logs the user out.
- Thread deletion:
  - Clicking the archive/delete icon opens a modal. Confirming shows a loading spinner until the deletion completes.
  - On success, a global `threads:refresh` event refreshes the thread list.

---

## Troubleshooting and common errors

- Invalid or missing `JWT_SECRET`:
  - Ensure `JWT_SECRET` is set in `.env.local`. Tokens signed with a different secret will fail to verify, leading to 401s.

- 401 Unauthorized from thread/message routes:
  - Your token may be expired. Log in again. The UI should auto-logout on expiry and clear the token.

- Prisma connection errors:
  - Check `DATABASE_URL` is set correctly.
  - Run `npx prisma migrate dev` to apply schema.

- OpenAI API errors:
  - Make sure `OPENAI_API_KEY` is valid.
  - Some models or regions may be restricted; review your usage and quotas.

- Firebase auth issues (if using Google sign-in):
  - Verify your Firebase project settings and authorized domains.
  - Consider moving hardcoded values in `src/lib/firebase.ts` to environment variables.

---

## Development tips

- Check `src/components/ui/` for reusable UI primitives like `dialog`, `button`, `skeleton`, etc.
- Use the `threads:refresh` custom event to request thread list updates from anywhere in the app.
- For logout from any component, dispatch `auth:logout` or call the `LogoutButton`.

