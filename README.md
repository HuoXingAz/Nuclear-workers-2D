# ☢ Nuclear Workers — Bay #7 Nuclear Power Plant (2D Web Edition)

**English** | [简体中文](./README.zh-CN.md)

🌐 **Play Online Now**: **[https://nuclearworkers2d.996514.xyz](https://nuclearworkers2d.996514.xyz)**

A darkly satirical 2D incremental / clicker management web game where you clock in as the overworked operator of the fictional **Bay #7 Nuclear Power Plant**. Start from a rusty hand-crank reactor, handle surging nuclear wastewater across three wildly different routes, dodge regulatory raids, survive absurd plant incidents, and race toward four distinct endings!

> **Disclaimer**: All characters, facilities, organizations, and events in this game are 100% fictional and created solely for satirical entertainment.

---

## ✨ Highlights

- **Zero External Assets**: 100% code-driven HTML5 Canvas 2D live scene (evolving plant, day/night sky, glowing ocean, three-eyed fish, bowing PR staff, and a 5-stage mutating protagonist) + procedural Web Audio API sound effects.
- **Bilingual (`EN` / `中文`)**: Instant one-click language switching in the top bar (including UI, tech trees, logs, live Canvas signs, and ending SVG illustrations).
- **Five Independent Tech Trees**:
  - **Infrastructure** (9 upgrades) — manual cranking, auto reactor core, tank capacity, grid pay rate, manual crit, spill protection, hold-to-click, and mutation reflex haste.
  - **PR & Subsidies** (7 upgrades) — eco subsidy tiers, gilded award banners, budget press bento, 90° bow training, celebrity scandal decay, 24/7 spokesperson, and Green Brand Aura.
  - **3 Disposal Routes** (5 tiers each) — *Tech · Filtration*, *PR · Dumping*, and *Ascension · Drink*.
- **Day/Night & Speedrun Clock**: Daytime dumping triggers **×2.2 Public Alert** from beachgoers and reporters; nightfall (19:00–05:59) restores normal rates.
- **Dynamic Random Events & Crisis Shutdowns**: 9 absurd incidents (tank cracks, undercover reporters, three-eyed glowfish king, midnight alien buyers, grid surges, etc.) plus full-plant regulatory seals at 100% Public Alert.
- **4 Endings + Endless Mode**: True ending, hidden satirical ending, ecological collapse ending, and cosmic flesh-ascension ending — complete with a speedrun report.

---

## 🎮 How to Play

### 1. Clock In & Hand-Crank to Start
- The reactor starts on **Standby** with `$0` funds and `0 L` wastewater.
- Click **`▶ Start Shift`** to begin. At the very beginning, automatic production is locked (`0 L/s`) — click **`☢ Manual Reaction`** to crank out your first liters of wastewater.

### 2. Choose Your Disposal Methods (Mix & Match Anytime!)
- **Proper Filtration (Tech Route)**: Slower payout, builds **Eco Reputation**, and gently lowers Public Alert.
- **Midnight Ocean Dump (Profit PR Route)**: Blazing fast and lucrative, but spikes **Public Alert** (**×2.2 during daytime**) and permanently raises **Ocean Pollution**. Once automated, you can switch auto-dump between **24/7**, **Night Only**, or **Off**.
- **Drink It Yourself (Ascension Route)**: Zero alert at low levels — raises **Radiation Mutation** to unlock monstrous perks (above `1,000` Mutation, terrified bystanders start raising Public Alert!).

### 3. Watch Your Tank & Four Core Metrics
- **Holding Tank**: Never let it hit 100% — overflowing immediately charges a cleanup fine (scaled by your net fill rate) and raises Public Alert every few seconds.
- **Eco Reputation**: Redeem manually for **Eco Subsidies**, spend to **Flash Eco Awards** (cuts Alert), or hoard with **Green Brand Aura** for a global payout boost.
- **Public Alert (`0–100%`)**: Starts with `0%/s` natural decay (unlock *Celebrity Scandal* in PR to decay passively). Use **Apology Press Conferences** or **Eco Awards** to keep it below 100% — hitting 100% triggers a **Regulator Raid** (30% cash fine + 15s mandatory shutdown!).
- **Ocean Pollution (`0–100%`)**: Completely independent of Public Alert! Higher pollution makes PR costlier (up to ×2.5) and shrinks Eco Subsidies (down to 20%).
- **Radiation Mutation**: Acts as a non-consumed threshold to unlock Ascension route tiers.

### 4. Pro Tips
- Buy **`Auto Reactor Core Lv.1`** in *Infrastructure* as soon as possible to escape pure hand-cranking.
- Unlock **`Free Your Mouse`** (one-time upgrade in *Infrastructure*) so you can **hold down** any manual button instead of rapid-clicking.
- Both *Proper Filtration* and *Drink* auto-lines can be toggled on/off independently inside their cards.
- Progress auto-saves to your browser's `localStorage` every 2 seconds. You can pause anytime from the top bar.

---

## 🏆 The 4 Endings

| Ending | How to Achieve |
| :--- | :--- |
| ✨ **Clean Utopia** *(True Ending)* | Reach `100K` Eco Reputation + max `Zero-Entropy Eternal Matrix (Lv.5)` while keeping Ocean Pollution **below 30%**. |
| 🤨 **Utopia?** *(Hidden Satirical Ending)* | Same as above, but with Ocean Pollution **≥ 30%** — enjoy your gold eco trophy in front of a glowing green bay! |
| ☢ **Neon Wasteland** | Max `Abyssal Trench Black-Box Valve (Lv.5)` and dump `5,000,000 L` total (100% Ocean Pollution). |
| 🐙 **Flesh Ascension** | Reach `200K` Mutation + max `Black-Hole Singularity Gullet (Lv.5)`, then purchase **Final Form: World-Eater Maw** (`$500M`). |

---

## 🚀 Run Locally

Requires **Node.js 18+** (or newer).

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (opens at http://localhost:5173)
npm run dev

# 3. Build for production
npm run build
```

---

## 🛠 Tech Stack

- **React 19** + **Vite 6** + **Tailwind CSS v4**
- **HTML5 Canvas 2D** (procedural live plant & mutation visuals)
- **Web Audio API** (zero-dependency synthesized SFX)
- **Inline SVG** (ending illustrations & favicon)
