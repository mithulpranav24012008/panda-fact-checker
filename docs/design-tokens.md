# Brand tokens — read from learningpanda.ai

Read on 3 Dec 2026 from the live page https://www.learningpanda.ai/hackathon (computed styles and the site's own CSS variables). These are the site's real values, not guesses.

Use them so the app feels like part of the same family. Do **not** use the LearningPanda logo or the panda mark, and keep the "not affiliated" line in the README.

## 1. What the page actually uses

| Role | Value | Where it appears |
|---|---|---|
| Page background | `#FFFDF7` | `--background`, body |
| Body text | `#2E3A2F` | `--foreground`, body |
| Heading text | `#223141` | h1, h2, h3, nav links |
| Muted text | `#5B6B7A` | secondary copy |
| Primary green | `#1F6D00` | buttons, badge text, links |
| Primary button | gradient 135°, `#1F6D00` → `#2A7F0A`, white text, 700 weight | "Register your team" |
| Badge background | `rgba(22, 163, 74, 0.10)` | "Registrations open" pill |
| Deep green panel | `#113F04` | "Ready to build?" call-to-action band |
| Footer | background `#2B322B`, text white at 60% | footer |

Brand palette defined in the site's `:root` CSS variables:

| Variable | Value | Variable | Value |
|---|---|---|---|
| `--panda-green` | `#4CAF50` | `--golden` | `#FFB300` |
| `--panda-green-dark` | `#388E3C` | `--golden-dark` | `#FF8F00` |
| `--panda-green-light` | `#81C784` | `--golden-light` | `#FFD54F` |
| `--panda-green-50` | `#E8F5E9` | `--cream` | `#FFF8E7` |
| `--panda-green-100` | `#C8E6C9` | `--cream-dark` | `#F5E6C8` |
| `--bamboo` | `#7CB342` | `--cream-light` | `#FFFDF5` |
| `--bamboo-dark` | `#558B2F` | `--text-primary` | `#1B5E20` |
| `--bamboo-light` | `#AED581` | `--text-secondary` | `#4E6B4F` |
| `--accent-blue` | `#42A5F5` | `--text-muted` | `#7A8F7B` |
| `--accent-orange` | `#FF7043` | `--accent-teal` | `#26A69A` |
| `--accent-pink` | `#EC407A` | `--accent-purple` | `#AB47BC` |

## 2. Type

| Role | Font | Size / weight on the page |
|---|---|---|
| Headings | **Plus Jakarta Sans** | h1 60px / 800 · h2 36px / 800 · h3 18px / 700 |
| Body and UI | **Inter** | 16px / 400; buttons 700; nav 14px / 700 |
| Also loaded | Nunito, Fredoka, Geist Mono | not used on the hackathon page itself |

All of these are on Google Fonts. For Hindi, add **Noto Sans Devanagari** (Inter has no Devanagari), with a line height of at least 1.6 so matras are not clipped.

## 3. Shapes and surfaces

| Element | Value |
|---|---|
| Buttons and badges | fully rounded pill (`border-radius: 9999px`) |
| Cards | radius 24px, background `rgba(255,255,255,0.75)`, 1px border `rgba(255,255,255,0.6)`, shadow `0 8px 32px rgba(31,38,135,0.06)` |
| Large call-to-action panel | radius 40px, background `#113F04`, shadow `0 30px 70px rgba(17,63,4,0.26)` plus a 1px inset highlight |

## 4. Token block for the app

Light values are from the site. The dark values are **ours**, derived from the same greens, because the site has no dark mode.

```css
:root {
  --color-brand: #1F6D00;
  --color-brand-2: #2A7F0A;        /* gradient end */
  --color-brand-deep: #113F04;
  --color-brand-tint: rgba(22, 163, 74, 0.10);
  --color-accent: #FFB300;          /* golden, for highlights only */
  --color-ink: #223141;             /* headings */
  --color-text: #2E3A2F;            /* body */
  --color-muted: #5B6B7A;
  --color-surface: #FFFDF7;
  --color-card: rgba(255, 255, 255, 0.75);
  --color-card-border: rgba(255, 255, 255, 0.6);
  --color-border: #E7E3D8;          /* ours: a hairline for tables on cream */
  --color-success: #388E3C;
  --color-warning: #B45309;
  --color-danger: #B91C1C;
  --font-display: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-body: "Inter", "Noto Sans Devanagari", system-ui, sans-serif;
  --radius-card: 24px;
  --radius-pill: 9999px;
  --shadow-card: 0 8px 32px rgba(31, 38, 135, 0.06);
}
@media (prefers-color-scheme: dark) {
  :root {
    --color-brand: #81C784;
    --color-brand-2: #4CAF50;
    --color-brand-deep: #0B2603;
    --color-brand-tint: rgba(129, 199, 132, 0.14);
    --color-ink: #EEF2EC;
    --color-text: #DCE3DA;
    --color-muted: #9AAA9B;
    --color-surface: #141A15;
    --color-card: rgba(30, 38, 31, 0.85);
    --color-card-border: rgba(255, 255, 255, 0.06);
    --color-border: #2A332B;
    color-scheme: dark;
  }
}
```

## 5. Contrast check

| Pair | Ratio | WCAG AA (normal text 4.5) |
|---|---|---|
| `#1F6D00` on `#FFFDF7` | ≈ 6.4 : 1 | pass |
| White on `#1F6D00` | ≈ 6.5 : 1 | pass |
| `#223141` on `#FFFDF7` | ≈ 13 : 1 | pass |
| `#5B6B7A` on `#FFFDF7` | ≈ 5.4 : 1 | pass |
| `#FFB300` on `#FFFDF7` | ≈ 1.8 : 1 | **fail**: use golden only for fills and icons, never for text |

Recheck the dark-mode pairs with the Lighthouse run during the build.
