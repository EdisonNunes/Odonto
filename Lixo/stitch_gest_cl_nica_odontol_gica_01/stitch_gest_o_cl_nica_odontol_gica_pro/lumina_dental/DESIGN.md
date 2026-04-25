# Design System Specification: The Clinical Curator

## 1. Overview & Creative North Star
The "Clinical Curator" is the creative North Star for this design system. We are moving away from the "grid-of-boxes" aesthetic common in medical software and moving toward a high-end, editorial experience. The goal is to balance **Clinical Precision** (the "high-tech" and "organized" requirements) with **Human Serenity** (the "trustworthy" and "clean" requirements).

To achieve this, the design system utilizes intentional asymmetry and tonal depth. Instead of traditional rigid columns, we utilize breathing room and overlapping surfaces to guide the user’s eye. This isn't just an app for managing teeth; it’s a sophisticated tool for managing health and time.

## 2. Colors & Surface Logic
The palette is rooted in medical blue and teal, but expanded into a sophisticated range of tonal containers to ensure the UI feels alive, not static.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to section content. Boundaries must be defined solely through background color shifts or subtle tonal transitions.
*   Use `surface-container-low` (#f1f4f9) for global backgrounds.
*   Use `surface-container-lowest` (#ffffff) for primary content cards to create a "raised" effect.
*   Use `surface-container-high` (#e6e8ee) for secondary navigation or sidebars.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of frosted glass. 
*   **The Base Layer:** `surface` (#f7f9ff).
*   **The Content Layer:** `surface-container-lowest` (#ffffff).
*   **The Interactive Layer:** `primary-container` (#0077b6) for high-importance actions.

### The "Glass & Gradient" Rule
To escape the "flat" look, floating elements (like modals or floating action buttons) should utilize a semi-transparent `surface` color with a `backdrop-blur` effect (20px - 40px). 
*   **Signature Textures:** For primary CTAs and hero headers, use a subtle linear gradient: `primary` (#005d90) to `primary-container` (#0077b6) at a 135-degree angle. This adds "visual soul" and depth.

## 3. Typography: The Editorial Edge
This design system pairs the structural authority of **Manrope** for displays and headlines with the clinical legibility of **Inter** for functional data.

*   **Display & Headlines (Manrope):** High-contrast scales (e.g., `display-lg` at 3.5rem) provide an editorial feel. Use these for patient names, large statistics, or welcoming headers.
*   **Titles & Body (Inter):** These are the workhorses. Use `title-md` (1.125rem) for form labels to ensure clarity under pressure.
*   **Contextual Labels:** Use `label-md` in all-caps with a 0.05rem letter-spacing for metadata (e.g., "NEXT APPOINTMENT") to give it a high-tech, curated look.

## 4. Elevation & Depth
We convey hierarchy through **Tonal Layering** rather than traditional structural shadows.

*   **The Layering Principle:** Depth is achieved by stacking. Place a `surface-container-lowest` card on a `surface-container-low` section. This creates a soft, natural lift that feels hygienic and light.
*   **Ambient Shadows:** If a floating effect is required (e.g., a dropdown), shadows must be extra-diffused. 
    *   *Blur:* 32px to 64px.
    *   *Opacity:* 4% to 8%.
    *   *Color:* Use a tinted version of `on-surface` (#181c20), never pure black.
*   **The "Ghost Border" Fallback:** If a border is required for accessibility, it must be the `outline-variant` (#bfc7d1) at **15% opacity**. 100% opaque borders are strictly forbidden.

## 5. Components
All components should feel soft yet precise, utilizing the **xl** (1.5rem) or **full** (9999px) roundedness scale.

### Buttons & Interaction
*   **Primary Button:** `primary` (#005d90) background with `on-primary` (#ffffff) text. Use `xl` roundedness.
*   **Secondary/Tertiary:** Use `secondary-container` (#9cecfb) for a softer, teal-based interaction that feels approachable.
*   **Form Fields:** Input fields should use `surface-container-highest` (#e0e2e8) as a background with no border. On focus, transition to a `primary` ghost border (20% opacity).

### Specialized Dental Components
*   **Status Indicators:**
    *   *Confirmed:* Use `secondary` (Teal #006875) for a calm, positive state.
    *   *Pending:* Use `tertiary` (Warm gold/orange #864a00) to create a subtle sense of attention needed.
    *   *Cancelled:* Use `error` (#ba1a1a) sparingly.
*   **The Patient Card:** Forbid the use of divider lines. Separate the patient's name, procedure, and time using vertical white space (use a 1.5rem spacing gap) and varying weights of Inter.
*   **Glass Modals:** Use for appointment booking. The background should blur the clinic calendar behind it, maintaining the user's context through transparency.

## 6. Do's and Don'ts

### Do:
*   **Do** use asymmetrical layouts for dashboards (e.g., a wide main view with a narrow, overlapping side panel).
*   **Do** prioritize white space. If a layout feels "crowded," remove a container background rather than adding a border.
*   **Do** use the `primary-fixed-dim` (#94ccff) for hover states on teal/blue elements to maintain the high-tech glow.

### Don't:
*   **Don't** use "Card Dividers." Use a 8px height `surface-container-low` strip if a hard break is needed.
*   **Don't** use standard drop shadows (0, 4, 8). If it doesn't look like ambient light, it's too heavy.
*   **Don't** use pure #000000 for text. Use `on-surface` (#181c20) to maintain the premium, soft-contrast look.