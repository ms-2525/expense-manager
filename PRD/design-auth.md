---
version: alpha
name: "Copilot Money Auth"
description: "Copilot Money's login screen is a centered, vertically-spacious authentication shell built around a deep navy dark theme and a crisp white light theme. The brand identity is anchored by a custom typeface (Matter) and a pervasive 12px border-radius language applied to all interactive elements. The primary CTA uses a vivid blue (#4b95f7 dark / #437cef light) pill-style button, while a secondary \"Continue with Apple\" button inverts to black (light) or white (dark). The layout is minimal and focused. logo mark, heading, two CTAs, and a sign-up link. with no decorative elements beyond the app icon."
colors:
  apple-button: "#ffffff"
  deep-background-base: "#010e21"
  page-background: "#020c1b"
  primary-button-blue: "#4b95f7"
  muted-link: "#597caa"
  primary-text: "#dee4ed"
  muted-text-link: "#7f8ba4"
typography:
  page-heading:
    fontFamily: "Matter"
    fontSize: "28px"
    fontWeight: "550"
    lineHeight: "28px"
  button-label:
    fontFamily: "Matter"
    fontSize: "15px"
    fontWeight: "620"
    lineHeight: "16px"
    letterSpacing: "0.13008px"
  body-helper-text:
    fontFamily: "Matter"
    fontSize: "16px"
    fontWeight: "400"
    lineHeight: "24px"
  secondary-link:
    fontFamily: "Matter"
    fontSize: "15px"
    fontWeight: "450"
    lineHeight: "20px"
  bold-link:
    fontFamily: "Matter"
    fontSize: "15px"
    fontWeight: "700"
    lineHeight: "20px"
rounded:
  card: "12px"
  toast: "8px"
  4xl: "2rem"
spacing:
  xs: "5px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "32px"
  hero-top: "240px"
  section: "56px"
---

## Overview

Copilot Money's login screen is a centered, vertically-spacious authentication shell built around a deep navy dark theme and a crisp white light theme. The brand identity is anchored by a custom typeface (Matter) and a pervasive 12px border-radius language applied to all interactive elements. The primary CTA uses a vivid blue (#4b95f7 dark / #437cef light) pill-style button, while a secondary "Continue with Apple" button inverts to black (light) or white (dark). The layout is minimal and focused. logo mark, heading, two CTAs, and a sign-up link. with no decorative elements beyond the app icon.

---

## Phase A app implementation (canonical overrides)

> **Inspiration only.** Online auth ships in ticket **11**. When building auth UI, **`PRD/PRD.md` §28** and `ui/theme/tokens.ts` win over this extract.

| Keep from extract | App rule |
|-------------------|----------|
| Deep navy canvas, centered calm shell | Use `#000814` / surfaces from app tokens |
| Primary blue CTA pill | `colors.primary` + `Button` `primary` |
| Spacious vertical layout | Onboarding + future login reuse `Screen` |
| Minimal focus | Logo / heading / one primary path |

| Do **not** implement from extract |
|-----------------------------------|
| Matter typeface → **Manrope** only |
| Light theme login chrome |
| **Continue with Apple / Google** buttons |
| Alternate blue `#4b95f7` as a second primary |

**Shipped today:** Offline/Online **mode choice** on `/onboarding` only — no email/password yet.  
**When Online auth ships:** email + password; forgot password; logout; optional PIN — soft semantic footers and `WarningDialog` where destructive; no third-party SSO in Phase A.

*Last aligned with PRD **v4.17**.*

**Signature traits:**
- Single-family weight hierarchy: Builds hierarchy from Matter across 5 weights rather than multiple families.
- Soft, rounded geometry: Generous corner rounding up to 32px.

## Colors

The palette uses 11 validated color tokens across 2 theme profiles. Semantic roles stay attached to observed usage so generation agents can choose accents without inventing new color meaning.

**Semantic naming:**
- **surface-background** maps to `page-background`: Role "background" is grounded by usage context "Full-page background in light mode".
- **content-text** maps to `primary-text`: Role "text" is grounded by usage context "Heading and body text in light mode — deep navy".
- **action-text** maps to `muted-text-link`: Role "text" is grounded by usage context "Secondary helper text and sign-up link in footer area".
- **action-background** maps to `primary-button-blue`: Role "background" is grounded by usage context "Continue with email CTA button background in light mode".

### Dark Theme

### Text Scale
- **Muted Link** (#597caa): Sign up link and secondary text in dark mode. Role: text. {authored: rgb(89, 124, 170), space: rgb}
- **Primary Text** (#dee4ed): All heading and body text in dark mode — light blue-grey. Role: text. {authored: rgb(222, 228, 237), space: rgb}

### Surface & Shadows
- **Apple Button** (#ffffff): Continue with Apple button background in dark mode. Role: background. {authored: rgb(255, 255, 255), space: rgb}
- **Deep Background Base** (#010e21): Alternate deep surface / button overlay in dark mode. Role: background. {authored: rgb(1, 14, 33), space: rgb}
- **Page Background** (#020c1b): Root page background in dark mode — deep navy-black. Role: background. {authored: rgb(2, 12, 27), space: rgb}
- **Primary Button Blue** (#4b95f7): Continue with email CTA button background in dark mode. Role: background. {authored: rgb(75, 149, 247), space: rgb}

### Light Theme

### Text Scale
- **Muted Text / Link** (#7f8ba4): Secondary helper text and sign-up link in footer area. Role: text. {authored: rgb(127, 139, 164), space: rgb}
- **Primary Text** (#143352): Heading and body text in light mode — deep navy. Role: text. {authored: rgb(20, 51, 82), space: rgb}

### Surface & Shadows
- **Apple Button** (#000000): Continue with Apple button background in light mode. Role: background. {authored: rgb(0, 0, 0), space: rgb}
- **Page Background** (#ffffff): Full-page background in light mode. Role: background. {authored: rgb(255, 255, 255), space: rgb}
- **Primary Button Blue** (#437cef): Continue with email CTA button background in light mode. Role: background. {authored: rgb(67, 124, 239), space: rgb}

## Typography

Typography uses Matter across extracted hierarchy roles. Keep hierarchy mapped to these token rows before adding decorative type styles.

Uses Matter throughout for a uniform feel. Weight range spans semi-bold, bold, regular, medium. Sizes range from 15px to 28px.

### Font Roles
- **Headline Font**: Matter
- **Body Font**: Matter

### Type Scale Evidence
| Role | Font | Size | Weight | Line Height | Letter Spacing | Stack / Features | Notes |
|------|------|------|--------|-------------|----------------|------------------|-------|
| Primary login page heading — 'Log in to Copilot Money' | Matter | 28px | 550 | 28px | normal | Matter, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji; features: "aalt" 0, "tnum" 0 | Extracted token |
| CTA button text — 'Continue with email', 'Continue with Apple' | Matter | 15px | 620 | 16px | 0.13008px | Matter, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji; features: "aalt" 0, "tnum" 0 | Extracted token |
| General body text and helper copy | Matter | 16px | 400 | 24px | normal | Matter, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji; features: "aalt" 0, "tnum" 0 | Extracted token |
| Muted helper text — 'Don't have an account?' | Matter | 15px | 450 | 20px | normal | Matter, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji; features: "aalt" 0, "tnum" 0 | Extracted token |
| Inline bold link — 'Sign up' | Matter | 15px | 700 | 20px | normal | Matter, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji; features: "aalt" 0, "tnum" 0 | Extracted token |

## Layout

Responsive system uses 2 breakpoint tier(s): mobile, desktop.

This system uses a 8px base grid with scale values 5, 8, 12, 16, 32, 56, 240.

### Responsive Strategy
- **mobile (<= 600px)**: Constrain layout for small viewports and prioritize vertical stacking.
- **desktop (Unknown)**: Expand layout density and horizontal composition for wide viewports.

### Spacing System
| Token | Value | Px | Notes |
|------|-------|----|-------|
| xs | 5px | 5 | Extracted spacing token |
| sm | 8px | 8 | Extracted spacing token |
| md | 12px | 12 | Extracted spacing token |
| lg | 16px | 16 | Extracted spacing token |
| xl | 32px | 32 | Extracted spacing token |
| section | 56px | 56 | Extracted spacing token |
| hero-top | 240px | 240 | Extracted spacing token |

## Elevation & Depth

Keep depth flat unless validated shadow or interaction evidence appears in the extraction payload. Do not invent shadows beyond this evidence boundary.

### Shadow Evidence
| Shadow Token | Layers | Details |
|--------------|--------|---------|
| n/a | 0 | No validated shadow payload |

### Interaction Signals
| Theme | Signal | Evidence |
|-------|--------|----------|
| Light | outline-color | rgb(20, 51, 82) ; rgb(255, 255, 255) ; rgb(127, 139, 164) |
| Light | outline-width | 3px |
| Light | outline-offset | 0px |
| Dark | outline-color | rgb(222, 228, 237) ; rgb(0, 0, 0) ; rgb(1, 14, 33) |
| Dark | outline-width | 3px |
| Dark | outline-offset | 0px |

## Shapes

Shape language maps directly to rounded tokens. Keep component corners consistent with the role mapping below before introducing bespoke geometry.

### Radius Roles
| Token | Value | Px | Role Mapping |
|------|-------|----|--------------|
| toast | 8px | 8 | Control corner |
| card | 12px | 12 | Control corner |
| 4xl | 2rem | 32 | Large surface corner |

### Geometry Evidence
| Radius Token | Shape | Units |
|--------------|-------|-------|
| card | 12px | px |
| toast | 8px | px |
| 4xl | 2rem | rem |

## Components

(none detected)

## Do's and Don'ts

Guardrails protect Single-family weight hierarchy, Soft, rounded geometry without adding unsupported visual claims.

| Do | Don't |
|----|---------|
| Do maintain consistent spacing using the base grid | Don't make unsupported claims about absent visual features |
| Do maintain WCAG AA contrast ratios (4.5:1 for normal text) | Don't mix rounded and sharp corners in the same view |
| Do use the primary color only for the single most important action per screen |  |
| Do verify evidence before writing new design-system guidance |  |

## Responsive Evidence

### Breakpoints
| Name | Width | Key Changes |
|------|-------|-------------|
| Mobile | <= 600px | (max-width: 600px) |
| Breakpoint 2 | Unknown | (hover: hover) and (pointer: fine) |

## Agent Prompt Guide

### Example Component Prompts
- Create button component using validated primary color role and spacing tokens.
- Create card component with mapped radius role and evidence-backed elevation.
- Create form input component using inferred typography hierarchy and border roles.

### Iteration Guide
1. Start with extracted palette and typography roles only.
2. Map spacing and radius directly from token tables before visual polish.
3. Apply component patterns one section at a time and compare against source intent.
4. Keep elevation claims tied to explicit evidence in output.
5. Iterate with smallest diffs and re-check section hierarchy after each change.
