# Design System Strategy: The Fluid Architect

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Fluid Architect."** 

In a world of rigid, boxy task managers, we move toward an editorial, high-end experience that feels both authoritative and effortless. We are breaking the "template" look by rejecting the standard grid in favor of intentional asymmetry and tonal depth. The system prioritizes "Flow over Friction," using sophisticated layered surfaces to guide the eye. This isn't just a tool; it’s a premium workspace that commands focus through breathable layouts and a cinematic use of typography.

## 2. Colors & Tonal Logic
Our palette is anchored by a commanding blue (`primary: #0050cb`), but its power is derived from the sophisticated neutral layers surrounding it.

### The "No-Line" Rule
**Explicit Instruction:** Sectioning via 1px solid borders is strictly prohibited. 
Structural boundaries must be defined solely through background color shifts or subtle tonal transitions. For example, a sidebar should be defined by `surface_container_low` sitting against a `surface` main stage. Lines create visual noise; tonal shifts create "zones."

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of frosted glass or fine stationery.
*   **Base:** `surface` (#faf8ff)
*   **Soft Inset:** `surface_container_low` (#f2f3ff)
*   **Active Interaction Zone:** `surface_container` (#eaedff)
*   **Elevated Detail:** `surface_container_highest` (#dae2fd)

### The "Glass & Gradient" Rule
To elevate the system beyond a standard SaaS look, use **Glassmorphism** for floating elements (modals, popovers, navigation bars). Utilize `surface_container_lowest` at 80% opacity with a `backdrop-blur: 20px`. 

**Signature Texture:** Apply a subtle linear gradient from `primary` (#0050cb) to `primary_container` (#0066ff) at a 135-degree angle for primary CTAs and high-impact hero states. This adds "soul" and depth that a flat hex code cannot achieve.

## 3. Typography: The Editorial Edge
We employ a dual-font strategy to balance character with utility.

*   **Display & Headlines (Manrope):** This is our "Editorial" voice. Use `display-lg` through `headline-sm` with tighter letter-spacing (-0.02em) to create an authoritative, premium feel. This font should be used for project titles and high-level dashboard metrics.
*   **Body & Labels (Inter):** This is our "Workhorse." `body-md` and `label-md` ensure maximum readability for task descriptions and metadata. 

**Hierarchy Tip:** Pair a `headline-md` (Manrope) with a `label-sm` (Inter) in all-caps with 5% letter spacing for a sophisticated contrast that feels like a high-end magazine layout.

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering**, not structural lines.

*   **The Layering Principle:** Stacking tiers creates natural lift. Place a `surface_container_lowest` card on top of a `surface_container_low` background to create a soft, natural edge.
*   **Ambient Shadows:** For floating elements (like a task detail modal), use an ultra-diffused shadow: `box-shadow: 0 20px 40px rgba(19, 27, 46, 0.06)`. Note the color: we use a tint of `on_surface` (#131b2e) rather than pure black to mimic natural light.
*   **The "Ghost Border" Fallback:** If a boundary is absolutely required for accessibility, use the `outline_variant` token at **15% opacity**. Never use 100% opaque borders.

## 5. Components

### Cards & Task Containers
*   **Styling:** No borders. Use `surface_container_lowest` for the card body. 
*   **Interaction:** On hover, shift the background to `surface_container_high` and apply a `xl` (0.75rem) corner radius.
*   **Spacing:** Use generous padding (24px+) to allow content to breathe.

### Status Badges (The "Luminous" Badge)
Instead of heavy, solid-colored blocks, use a "Luminous" style:
*   **To Do:** `secondary_container` background with `on_secondary_container` text.
*   **In Progress:** `primary_fixed` background with `on_primary_fixed_variant` text.
*   **Done:** `tertiary_fixed` background with `on_tertiary_fixed_variant` text.
*   **Shape:** Always `full` (pill-shaped) for a soft, approachable feel.

### Collaborative Avatars
*   **Ring Detail:** Avatars should feature a 2px "gap" (using the background color) rather than a border.
*   **Stacking:** When avatars overlap, use a punctuation of `backdrop-blur` on the underlying avatar to create a sense of glass-like transparency in the stack.

### Buttons
*   **Primary:** Gradient (Primary to Primary-Container), `lg` (0.5rem) radius, `body-md` (Inter) Semi-Bold.
*   **Secondary:** `surface_container_high` background, no border.
*   **Tertiary:** Text-only with `primary` color, but use an animated underline on hover rather than a background change.

### Input Fields
*   **Logic:** Use `surface_container_low` as the field background. On focus, transition the background to `surface_container_lowest` and add a "Ghost Border" of `primary` at 30% opacity.

## 6. Do’s and Don’ts

### Do
*   **Do** use asymmetrical margins (e.g., a wider left margin for headlines) to create an editorial feel.
*   **Do** use `surface_bright` to highlight active task states.
*   **Do** prioritize vertical white space over dividers. If you feel you need a line, double the white space instead.

### Don't
*   **Don't** use pure black (#000000) for text. Use `on_surface` for high contrast and `on_surface_variant` for secondary info.
*   **Don't** use the `DEFAULT` (0.25rem) roundedness for large containers. Use `xl` for cards and `lg` for buttons to maintain the system's moderate roundedness.
*   **Don't** use standard "Drop Shadows." If an element needs to feel elevated, use tonal shifts first, then ambient shadows as a last resort.