# The SQL Archive — Next.js

200 SQL interview practice questions. Runs entirely in the browser using `sql.js` (SQLite compiled to WebAssembly). No backend, no database server — everything is client-side.

## Stack

- **Next.js 14** (App Router)
- **React 18**
- **TypeScript**
- **sql.js** v1.10.3 (loads WASM from cdnjs at runtime)

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Build for production

```bash
npm run build
npm start
```

## Deploy to Vercel

The fastest path:

```bash
npx vercel
```

Or push the repo to GitHub and import it at [vercel.com/new](https://vercel.com/new). No configuration needed — Vercel auto-detects Next.js.

## Project structure

```
.
├── app/
│   ├── layout.tsx          ← root layout, fonts
│   ├── page.tsx            ← entry; loads <SqlArchive/> client-only
│   └── globals.css         ← all styles (the Archive theme)
├── components/
│   └── SqlArchive.tsx      ← main client component (the whole app)
├── lib/
│   ├── questions.ts        ← QUESTIONS, CATEGORIES, SCHEMAS, types
│   └── setup-sql.ts        ← seed SQL for the 12 in-memory tables
├── next.config.mjs
├── tsconfig.json
└── package.json
```

## How it works

- `app/page.tsx` dynamically imports `SqlArchive` with `ssr: false` because `sql.js` is browser-only.
- On mount, `SqlArchive` initializes `sql.js`, fetching the WASM blob from cdnjs.
- Every query call rebuilds a fresh in-memory database from `SETUP_SQL` so user queries can't pollute the seed data.
- **Verify** runs both the user's query and the canonical solution against fresh DBs and compares the result sets (sorted unless `ord: true`, with numeric tolerance to 6 decimal places).
- Solved progress persists to `localStorage` under the key `sql_archive_solved`.

## Keyboard shortcuts

| Action            | Shortcut            |
| ----------------- | ------------------- |
| Run query         | `Ctrl/⌘ + Enter`    |
| Previous question | `Ctrl/⌘ + ←`        |
| Next question     | `Ctrl/⌘ + →`        |
| Indent in editor  | `Tab`               |

## Adding more questions

Each question is an object in `lib/questions.ts`:

```ts
{
  id: 201,
  cat: 'windows',           // category key from CATEGORIES
  diff: 'medium',           // 'easy' | 'medium' | 'hard'
  title: 'My new question',
  desc: 'HTML allowed for <code>inline code</code>.',
  sol: 'SELECT ...;',       // canonical answer used by Verify
  ord: false,               // true if row order is part of the answer
}
```

Tables are auto-detected from `sol` against `SCHEMAS` keys; override with an explicit `tables: ['employees', 'orders']` if needed.
