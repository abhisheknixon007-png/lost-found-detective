# Lost & Found Detective

An AI-powered Lost & Found platform that uses multimodal Gemini analysis to extract structured item attributes, autonomously match Lost and Found reports across visual, semantic, temporal, and spatial dimensions, verify ownership via owner-only questions, and coordinate safe item recovery.

## Setup & Running Locally

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Add your Gemini API key**
   - In Google AI Studio, configure `GEMINI_API_KEY` via **Settings > Secrets**.
   - For local development, copy `.env.example` to `.env` and set your key:
     ```bash
     cp .env.example .env
     ```
     ```env
     GEMINI_API_KEY="your-gemini-api-key"
     ```
   All Gemini requests run server-side through Express endpoints (`/api/analyze-item`, `/api/match-items`, `/api/verification/generate`, `/api/verification/evaluate`).

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build**
   ```bash
   npm run build
   npm start
   ```

## Full End-to-End Demo Script

The app ships with 11 realistic pre-loaded demo reports stored in `localStorage` (wallet, backpack, earbuds, laptop, car keys, smartphone, and umbrella). Use **Reset Demo Data** in the sidebar at any time to replay cleanly.

1. **Report Found Item (or inspect pre-loaded `FND-211`)**
   - Click **Report Item**, switch to **Found Item**, upload a photo (optional), enter description + **Sealed Custody Details** (hidden from claimants), or inspect the pre-loaded **FND-211** (*Car Key Fob & Brass Keys on Braided Leather Strap* found at Northside Park).
2. **Report Lost Item**
   - Click **Report Item** → choose **Lost Item** (or click **Quick fill: Lost Keys**).
   - Click **Analyze with Gemini** to preview extracted attributes (category, color, material, brand, distinguishing features), then click **Submit Report & Run Match Engine**.
3. **Smart Match**
   - Gemini compares your new Lost report against all active Found reports and scores each candidate on **Visual & Attributes**, **Description Similarity**, **Time Proximity**, and **Location Proximity** (0–100).
   - The new Lost report automatically links with **FND-211** and updates both timelines to **Matched**.
4. **Agentic Ownership Verification**
   - Open the matched case and click **Generate Verification Questions**.
   - Gemini crafts 4 owner-only questions tailored to the sealed custody notes without leaking the answers.
   - Answer as the true owner (for `FND-211`: *Subaru fob, tiny brass dog tag engraved "Biscuit", gym locker tag "#412"*) and click **Submit Answers for AI Verification** — Gemini evaluates and returns **Verified** with reasoning. (Try wrong or vague answers to see **Rejected** or **Needs More Info**.)
5. **Notifications**
   - Open the **Notifications** tab to inspect the timestamped dispatch log showing the match alert, verification request, and claim approval.
6. **Safe Handover & Recovery**
   - Back on the verified case, select a monitored **Safe Pickup Location** (e.g., *Northside Park — Ranger & Visitor Pavilion*), set a pickup time, click **Schedule Handover**, and click **Mark Recovered & Close Case**.
   - Both linked cases advance to **Recovered**, the visual timeline completes all 5 stages, and dashboard stats update immediately.

## Design Tokens

All theme variables are defined at the top of `src/index.css` inside `:root` so colors, radii, spacing, and glows can be adjusted in one place:

- **Base & Surfaces**: `--bg-base` (`#0b0710`), `--bg-elevated` (`#130e1c`), `--bg-surface` (`#181124`), `--bg-input` (`#0f0a17`)
- **Primary Gradient**: `--accent-coral` (`#ff5e7e`), `--accent-amber` (`#ffc107`), `--accent-gradient`
- **Status Colors**: `--status-reported` (blue), `--status-matched` (purple), `--status-pending` (amber), `--status-verified` (green), `--status-closed` (gray)
- **Geometry & Glow**: `--radius-card` (`16px`), `--radius-control` (`12px`), `--radius-pill`, `--space-section`, `--space-card`, `--border-subtle`, `--glow-accent`

