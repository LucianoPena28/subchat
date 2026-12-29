# SubChat

Design and build the frontend UI/UX for "SubChat", a modern, lightweight LAN chat and collaboration desktop web app inspired by Slack and Microsoft Teams—clean, crisp, low-clutter, and fast.

TECHNICAL & ARCHITECTURE CONSTRAINTS (IMPORTANT):
- Build as a pure client-side React + TypeScript + Vite SPA with Tailwind CSS. Do NOT use SSR/server functions, do NOT connect Supabase or any backend/cloud service, and do NOT load external fonts/assets that require internet access (use system font stacks or bundled CSS).
- Use hash-based routing or in-memory tab/view state so the app works reliably when embedded as static assets in a desktop WebView2 shell.
- Create a clean service layer at `src/services/subchatClient.ts` backed by local mock data and `localStorage` so the entire UI is interactive in preview mode, with clearly typed async functions (e.g., `login`, `listFeed`, `sendMessage`, `hideMessage`, `listNotes`, `saveNote`, `uploadBlob`, `listBlobs`, `listAuditRecords`, `restoreRecord`, `getSettings`, `saveSettings`) so a Rust backend can later swap in.

CORE SCREENS & LAYOUT:
1. Login Gate:
   - Clean, centered card for existing accounts (Username + Password only, no "Sign up" or "Forgot password" links).
   - Subtle status indicator showing local/LAN mode (e.g., "LAN Workspace · Sync Ready").
2. Main App Shell (3-pane desktop layout, collapsible on narrow windows):
   - Left Rail: Minimal workspace switcher / navigation icons (Home Feed, Channels, Direct Messages, Shared Notepad, Media & Files, Admin Audit, Theme & Settings) + user avatar/presence dot + sign-out.
   - Secondary Sidebar: Contextual list (channels list with unread badges, DM contacts with online/away/offline status, note folders, or media filters) + quick search bar.
   - Main Content Area + optional right-side Inspector/Thread drawer.
3. Views to include:
   - Home / Main Feed: Activity cards, pinned announcements, recent mentions, quick-jump links to channels/files.
   - Channels & 1:1 Direct Messages: Crisp message bubbles/grouped Slack-style rows, timestamps, delivery/sync status indicator (e.g., "Synced" / "Pending sync ~10s"), image/file preview cards, hover action bar (Reply, Copy, Hide from my view — clearly labeled as "Hide" rather than "Permanent delete").
   - Shared Notepad: Clean split/list editor with markdown-friendly styling, version/timestamp metadata, "Last edited by" badge, and soft-delete ("Hide note") option.
   - Media & Files Browser: Grid/list toggle, filter by type (Images, Documents, Other), upload dropzone mockup, preview modal with metadata (size, sender, upload date, hash/ID badge).
   - Admin Audit & Restore View: Table view showing hidden/soft-deleted messages, notes, and media items with filters (User, Type, Status: Active / Hidden), reason/timestamp columns, and a "Restore" action button.
   - Theme & Appearance Settings: Light Mode, Dark Mode, and System toggle, plus customizable accent color presets (e.g., Indigo, Emerald, Amber, Rose, Slate) and compact/comfortable message density.

VISUAL STYLE & POLISH:
- Use semantic CSS variables for all colors so Light, Dark, and custom accent themes switch instantaneously with strong WCAG contrast.
- Subtle borders, generous whitespace, smooth micro-interactions (hover actions, drawer transitions, toast notifications for sync/actions), and realistic mock data (a handful of coworkers, 3–4 channels like #general, #it-ops, #projects, sample DMs, notes, and hidden audit entries).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5c034f1f-737c-4e23-8200-6dffdeba8396).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
