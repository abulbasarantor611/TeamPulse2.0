# TeamPulse — Project Dependency and Risk Simulator

TeamPulse is a web-based project planning and simulation system that helps teams understand task dependencies, calculate the Critical Path Method (CPM) schedule, run interactive what-if delay simulations, evaluate task risk blast radius, and compare saved scenarios.

## Tech Stack
- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS
- **Database & ORM:** PostgreSQL + Prisma ORM (runs out-of-the-box with an embedded local PostgreSQL engine persisted in `.pgdata/`, or connects to any external PostgreSQL server via `DATABASE_URL` + `USE_EXTERNAL_DB=true`)

## Quick Start (University Demo / Localhost)

1. Install dependencies (already installed if set up):
   ```bash
   npm install
   ```
2. Start the app in development or production mode:
   ```bash
   npm run build
   npm run start
   ```
   Or double-click **`start-teampulse.bat`** on Windows.
3. Open in browser:
   - **Startup Pitch & Interactive Preview:** `http://localhost:3000`
   - **Live Simulator Workspace:** `http://localhost:3000/dashboard`

## Running on a Custom Local Domain (e.g. `http://teampulse.local`)

To present TeamPulse using a clean custom domain on your laptop offline:

1. Open **Notepad as Administrator** and open `C:\Windows\System32\drivers\etc\hosts`.
2. Add this line at the bottom and save:
   ```
   127.0.0.1 teampulse.local
   ```
3. Run TeamPulse on port `80` (from an Administrator terminal inside the project folder):
   ```powershell
   $env:PORT="80"; $env:HOST="teampulse.local"; npm run start
   ```
   (Or run on default port `3000` and open `http://teampulse.local:3000` without needing port 80 / admin terminal!)
