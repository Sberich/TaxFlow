---
name: TaxFlow
description: A clean, trustworthy, and minimal tax calculator.
colors:
  primary: "#3b82f6"
  secondary: "#10b981"
  error: "#ef4444"
  neutral-bg: "#f8fafc"
  neutral-text: "#1e293b"
  neutral-muted: "#64748b"
typography:
  body:
    fontFamily: "'Prompt', sans-serif"
    fontWeight: 400
  headline:
    fontFamily: "'Prompt', sans-serif"
    fontWeight: 600
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  sm: "0.5rem"
  md: "1rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-secondary:
    backgroundColor: "#ffffff"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
---

# Design System: TaxFlow

## 1. Overview

**Creative North Star: "The Modern Financial Companion"**

TaxFlow is designed to make calculating taxes stress-free and approachable. It uses a clean, light, and structured layout with glassmorphism touches to convey a modern, premium feel. The interface feels trustworthy and formal enough for finance, but minimal and accessible to prevent cognitive overload. It explicitly rejects cluttered tables and "AI-generated" dark mode gradients with generic styling.

**Key Characteristics:**
- **Clarity:** Progressive disclosure via steps.
- **Minimalism:** Use whitespace and structured cards instead of heavy lines.
- **Trust:** Blue and Emerald accents for positive, financial associations.

## 2. Colors

The palette is anchored in Trustworthy Blue and Emerald, set against a clean slate background.

### Primary
- **Trustworthy Blue** (#3b82f6): Used for primary actions, active steps, and focus states.

### Secondary
- **Success Emerald** (#10b981): Used for completed steps and positive financial outcomes (refunds).

### Neutral
- **Slate Text** (#1e293b): Primary body text for high readability.
- **Slate Muted** (#64748b): Secondary text and helper copy.
- **Slate Background** (#f8fafc): The canvas. Keeps the app feeling light and fresh.

**The Focus Rule.** Interactive elements must always have a clear, branded focus state (e.g., a primary-color ring).

## 3. Typography

**Display Font:** 'Prompt', sans-serif
**Body Font:** 'Prompt', sans-serif

**Character:** Prompt provides a modern, geometric, yet friendly appearance that works exceptionally well for Thai and English numerals.

### Hierarchy
- **Headline** (600): Used for page titles and wizard step headers.
- **Body** (400): Standard reading text.
- **Label** (500, 0.9rem): Form field labels.

## 4. Elevation

The system relies on subtle, soft shadows and glassmorphism.

### Shadow Vocabulary
- **Glass Shadow** (`0 4px 12px 0 rgba(0, 0, 0, 0.05)`): Used on the main application card to lift it gently off the canvas.
- **Interactive Shadow** (`0 4px 12px rgba(59, 130, 246, 0.2)`): Used on primary buttons during hover to signal action.

**The Lift Rule.** Only the main container and active buttons receive elevation. Everything else remains flat to reduce noise.

## 5. Components

### Buttons
- **Shape:** 8px radius
- **Primary:** Solid Trustworthy Blue with white text.
- **Hover / Focus:** Lifts up (`translateY(-1px)`) and gains a blue-tinted shadow.
- **Secondary:** White background, Slate Text, with a subtle border.

### Cards / Containers
- **Corner Style:** 12px radius
- **Background:** White or slightly translucent (`rgba(255, 255, 255, 0.7)`).
- **Shadow Strategy:** Soft glass shadow.
- **Internal Padding:** 1rem.

### Inputs / Fields
- **Style:** 6px radius, light gray border, slightly translucent white background.
- **Focus:** Border shifts to Primary Blue with a soft blue focus ring.

### Navigation (Wizard)
- **Style:** Circular step indicators with connecting lines. Active steps use Primary Blue, completed steps use Success Emerald.

## 6. Do's and Don'ts

### Do:
- **Do** ensure all text hits a minimum 4.5:1 contrast ratio against the background.
- **Do** use progressive disclosure (wizard steps) to hide complexity.
- **Do** use the established primary blue for the primary call-to-action on every screen.

### Don't:
- **Don't** use cluttered government-style tables or dense forms on a single page.
- **Don't** use overly corporate, heavy banking patterns (e.g., dense dark headers).
- **Don't** apply generic "AI-style" purple-to-blue gradients; keep it clean and minimal.
