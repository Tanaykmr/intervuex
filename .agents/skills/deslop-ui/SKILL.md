---
name: deslop-ui
description: >-
  Use when a UI screen or component looks generic or AI-generated and needs a
  measured cleanup pass: screenshot it, measure spacing and edges, fix to the
  project's scale, then cut color, copy, and decoration. Layers on top of
  baseline-ui.
---

# Deslop UI

A measure-first pass for removing the generic AI look from a screen. Based on Rehan Ahmed's deslop process (deslopify.studio). Load `baseline-ui` first; its rules still apply. This skill adds the measuring loop and the visual judgment baseline-ui leaves out.

## 1. Ground in the project

- Find the project's design tokens before touching anything: spacing scale, radii, type scale, color tokens, shadow scale, and existing primitives (for example `tailwind.config`, `globals.css`, `components/ui`).
- If there is no spacing scale, use 4/8/12/16/24/32/48/64 and say so.
- Never invent new tokens when an existing one is close.

## 2. Screenshot and measure (before)

- Run the app and screenshot the target screen at the real viewport (desktop, and mobile if it ships there).
- Measure, don't eyeball: the gap between every pair of siblings, card padding, and the x-position of each block's left edge. Use the browser's computed styles or bounding boxes.
- List every value that isn't on the scale, every left edge that doesn't line up with its neighbours, and every one-off radius or shadow.

## 3. Fix structure first

- Snap every gap and padding value to the scale. Related things sit closer than unrelated things.
- Align left edges to a small number of shared lines. Remove padding stacks that push content off the edge line.
- Use one radius per element size and one shadow level per elevation.
- Set a clear type hierarchy: one title size, one body size, one muted meta size per view. Hierarchy comes from size and weight, not color.

## 4. Subtract

- Color: neutral base. Use the accent only where it means something (the primary action, a status, a selection). At most one accent per view. Remove decorative gradients, glows, and tinted cards.
- Copy: cut words. Replace vague labels ("Manage your items", "Get started") with specific ones that name the thing or the action. Drop subtitles that restate the title.
- Decoration: remove icons that only fill space, badges nobody needs, and emoji. Remove borders where spacing already separates things.
- Imagery: replace clip art and generic icon illustrations with real content (product images, real data, real thumbnails), or with nothing.

## 5. Feel

- Match the platform's native feel (sheet, list, and nav patterns the OS already uses).
- Add motion only where it explains a change of state (enter, exit, reorder), using transform and opacity, under 200ms for feedback. Respect reduced motion.
- Empty, loading, and error states get the same care: a skeleton that matches the layout, one clear next action, and errors next to where they happened.

## 6. Screenshot and measure (after)

- Re-screenshot the same viewports and re-run the measurements. Every gap should be on the scale and the edge lines should hold.
- Put the before and after screenshots side by side and list what changed and why.
- Check that nothing regressed: keyboard focus, contrast, truncation of long real data, and tabular numbers in data columns.

## Output

- A short list of fixes grouped by spacing, alignment, type, color, copy, and imagery, each with the file and line.
- The before and after screenshots.
- Anything left for a human design call, such as a missing token or a brand color question.

## TriPOD

Read `.agents/skills/baseline-ui/SKILL.md` before this pass. Measure against the tokens in this repo. Where baseline-ui (or this skill's generic steps, such as the fallback spacing scale in step 1) disagrees with `.agents/skills/design-system/SKILL.md` or its foundations, the design system wins: only its elevation shadows and its spacing steps.

`.agents/skills/design-system/design-system-foundations.md` lists the spacing, color, type, radius, and shadow tokens. `src/app/globals.css` defines the CSS variables. `.agents/skills/design-system/SKILL.md` maps the rest.

Vendored primitives are in `src/components/ui`. First-party composites are in `src/components/shared`. Status pills on every view, legacy staff screens included, use `StatusPill` in `src/components/shared/ds/StatusPill.tsx`.

A view uses either the platform tokens or the legacy DM Sans console on `.operations-root` and `.console-root`.
