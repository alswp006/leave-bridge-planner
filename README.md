🇺🇸 [한국어](./README.ko.md)

# 연차징검다리 (Leave Bridge Planner) — Find the longest break your remaining leave can buy

Enter how many annual leave days you have left and when your leave year ends. The app finds the combinations of leave days that turn public holidays and weekends into the longest continuous breaks. It also estimates the unused-leave allowance (연차수당) at risk of being lost if you do not use it. It is built for Korean office workers on a five-day schedule who want to plan leave around 공휴일 without doing the calendar math by hand. All data stays on the device; there is no server, no login, and no sign-up.

## Features

- 🗓️ **Next long weekend (D-day)** — the home screen shows the nearest holiday break and how many days remain.
- 🧮 **Bridge combinations** — for a given number of leave days (`남은 연차`), lists the longest breaks you can create, ranked by length, then by leave days used, then by start date. Overlapping combinations are removed (greedy selection, up to 20 results).
- 🆓 **Top 3 free recommendations** — the three best combinations are shown without any gate.
- 📊 **Per-leave-count comparison (locked tier)** — for each leave count from 1 to N, shows the best break and its efficiency (break days ÷ leave days).
- 🔓 **Full combination list (locked tier)** — unlocked by watching a rewarded ad (`TossRewardAd`); fails open if the ad cannot load.
- 💰 **Unused leave allowance estimate** — multiplies your daily ordinary wage by the remaining leave days (optional input). The result is labeled as an estimate.
- 📅 **Leave plan calendar** — save a leave plan from a result (`달력에 담기`), then add, edit, and delete plans. Selected dates are summarized per plan, and up to 20 plans can be stored.
- 🔗 **Share result** — share a result message via the Toss share sheet (`shareApp`).
- 📈 **Screen and click logging** — key actions log through the Apps-in-Toss `Analytics` SDK via a wrapper; no third-party analytics are used.
- ⭐ **One-time review prompt** — after the top-3 result is shown, the app asks for a store review once.

## Tech Stack

- **Framework:** React 18 + TypeScript, built with Vite 6
- **Routing:** `react-router-dom` v7 (`/`, `/result`, `/calendar`)
- **UI:** Toss Design System (`@toss/tds-mobile`, `@toss/tds-mobile-ait`), `lucide-react` icons, Emotion
- **Platform SDK:** `@apps-in-toss/web-framework` (Analytics, share, review, rewarded ads, and in-app purchase wrapper)
- **State:** React context and hooks (`PlansContext`, `useHomeForm`, `useBridgePlan`)
- **Storage:** browser `localStorage` under the `lbp:` prefix (`lbp:input`, `lbp:plans`), versioned with validation on read
- **Testing:** Vitest with jsdom and Testing Library; Playwright for visual smoke tests

There is no database, no backend, and no external API. Holiday data is bundled in `src/data/`.

## Getting Started

Requirements: Node.js and npm.

```bash
# 1. Install dependencies
npm install

# 2. Create a production bundle
npx vite build

# 3. Run the test suite
npx vitest run

# 4. Build the Toss bundle (requires the Apps-in-Toss CLI)
npx ait build
```

To try the production bundle locally, use `npm run preview` after building. The app is a static single-page app; it does not use server-side rendering.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values. Vite inlines these values at build time, so rebuild after changing them. Leaving a value empty disables only that feature; the app does not break.

| Variable | Description | Required |
|---|---|---|
| `VITE_SHARE_OG_URL` | Preview image URL for share links (KakaoTalk and SMS). If empty, the share link has no custom preview. | No |
| `VITE_TOSS_AD_SLOT_ID` | Rewarded ad slot ID issued in the Apps-in-Toss console. If empty, the reward gate opens immediately. | No (required for ads) |
| `VITE_TOSS_AD_GROUP_ID` | Banner ad group ID issued in the console. If empty, the banner is not rendered. | No (required for ads) |
| `VITE_TOSS_IAP_SKU` | In-app purchase SKU issued in the console. Not used by the current screens. | No |
| `VITE_TOSS_PROMOTION_CODE` | Promotion code issued in the console. Not used by the current screens. | No |

## Project Structure

```
src/
├── App.tsx          # Routes, bottom tab bar, global providers
├── main.tsx         # Entry point (TDS provider, router)
├── pages/           # Home, Result, Calendar
├── components/      # Reusable UI (TDS wrappers, cards, reward-ad gate, banner)
├── lib/             # Planner logic, holidays, date/format helpers, storage, SDK wrappers
├── state/           # React hooks and context (plans, form, bridge plan)
├── data/            # Bundled holiday data (2026–2027)
├── styles/          # Global CSS and reward-ad styles
├── test/            # Test setup and shared fixtures
└── __tests__/       # Vitest packet tests
e2e/                 # Playwright visual smoke tests
```

## Deployment

The app is deployed to the Apps-in-Toss platform, which serves the static build from the Toss CDN.

1. Make sure the `appName` in `apps-in-toss.config.ts` matches the app name registered in the Apps-in-Toss developer console exactly (case-sensitive). A mismatch causes a deploy error (4031).
2. Set the `VITE_*` values from the console in your environment (see **Environment Variables**).
3. Build the Toss bundle with `npx ait build`.
4. Upload the bundle and submit it for review in the Apps-in-Toss developer console.
5. Before submitting, confirm that the app does not show ads on its first screen, that no placeholder IDs are hard-coded, and that the console logs no errors in the production build.

## License

MIT
