# Foundations

Source: [src/app/globals.css](../../../src/app/globals.css) and
[tailwind.config.ts](../../../tailwind.config.ts). Values are HSL channels stored in CSS variables
and consumed as `hsl(var(--token))`, so opacity modifiers work (`bg-primary/10`). The hex values are
for reference only. Never use hex in code.

## Color

The palette is the shadcn **green** theme: zinc neutrals in light mode, stone-tinted surfaces in dark mode, and a green primary.

| Token                                    | Light                | Dark                  | Use for                                                    |
| ---------------------------------------- | -------------------- | --------------------- | ---------------------------------------------------------- |
| `background` / `foreground`              | #ffffff / #09090b    | #0c0a09 / #f2f2f2     | page canvas and body text (set on `body`)                  |
| `card` / `card-foreground`               | #ffffff / #09090b    | #1c1917 / #f2f2f2     | `Card`, raised panels                                       |
| `popover` / `popover-foreground`         | #ffffff / #09090b    | #171717 / #f2f2f2     | dropdowns, selects, dialogs                                |
| `primary` / `primary-foreground`         | #16a34a / #fff1f2    | #22c55e / #052e16     | the main action, live state, links, active/hover accents   |
| `secondary` / `secondary-foreground`     | #f4f4f5 / #18181b    | #27272a / #fafafa     | secondary buttons, chips (for example selected interviewers) |
| `muted` / `muted-foreground`             | #f4f4f5 / #71717a    | #262626 / #a1a1aa     | quiet fills; supporting text, metadata, spinners, empty states |
| `accent` / `accent-foreground`           | #f4f4f5 / #18181b    | #292524 / #fafafa     | hover fill on ghost/outline buttons and menu items         |
| `destructive` / `destructive-foreground` | #ef4444 / #fafafa    | #7f1d1d / #fef2f2     | failure, delete, end call, error text                      |
| `border` / `input`                       | #e4e4e7              | #27272a               | all borders (`*` defaults to `border-border`), input outlines |
| `ring`                                   | #16a34a              | #15803d               | focus rings                                                |
| `chart-1` … `chart-5`                    | coral, teal, slate, gold, orange | blue, green, orange, purple, pink | data visualisation only                        |

**Brand gradient.** The wordmark in [Navbar](../../../src/components/Navbar.tsx) and the welcome
heading on the home page use `bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text
text-transparent`, and the logo icon uses `text-emerald-500`. This is the only sanctioned use of
raw palette colors. Keep it for brand moments, and don't spread it to controls.

**Quick action tints.** `QUICK_ACTIONS` in [src/constants/index.ts](../../../src/constants/index.ts)
give each home-page action card a hue (`primary`, `purple-500`, `blue-500`, `orange-500`) shown
as a 10% to 5% gradient wash and a 10% icon circle. Reuse these four hues for the same actions.
Don't add more.

## Typography

- **Fonts loaded**: Geist Sans and Geist Mono as local variable fonts
  (`src/app/fonts/GeistVF.woff`, `GeistMonoVF.woff`). They expose `--font-geist-sans` and
  `--font-geist-mono` on `body`.
- **Fonts rendered today**: `body` sets `font-family: Arial, Helvetica, sans-serif` in
  `globals.css`, and `tailwind.config.ts` doesn't map `fontFamily` to the Geist variables. Body text
  therefore renders in Arial, and `font-mono` falls back to Tailwind's default monospace stack. See
  *Known drift*.
- **Scale in use** (Tailwind defaults, no custom sizes):

| Role                          | Classes                                                  |
| ----------------------------- | -------------------------------------------------------- |
| Hero / welcome heading        | `text-4xl font-bold` (+ brand gradient)                  |
| Page title                    | `text-3xl font-bold`                                     |
| Section title                 | `text-xl font-semibold` (dashboard groups)               |
| Card title                    | `CardTitle` (`font-semibold leading-none tracking-tight`), `text-xl` on action cards |
| Body                          | `text-sm` in components, default size on pages          |
| Supporting / meta             | `text-sm text-muted-foreground`                          |
| Badges, small buttons         | `text-xs font-semibold` / `text-xs`                      |
| Wordmark                      | `font-mono font-semibold text-2xl`                       |

`.text-balance` is available as a utility for headings.

## Spacing and layout

Use Tailwind's default 4px scale. The steps in common use are:

- **Page padding**: `p-6` inside `container max-w-7xl mx-auto`. The root `<main>` adds
  `px-4 sm:px-6 lg:px-8`.
- **Section rhythm**: `space-y-6` / `space-y-8` between sections; `pt-8` / `mt-8` before a list.
- **Card grids**: `grid gap-6 md:grid-cols-2 lg:grid-cols-3` (`gap-4` on the admin dashboard);
  quick actions use `[grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]`.
- **Inside cards**: `p-6` (shadcn default) or `p-4` for dense cards.
- **Form fields**: `space-y-2` label to control, `space-y-4` between fields.
- **Inline groups**: `gap-2` for icon and text, `gap-3` / `gap-4` for button rows.
- **Navbar height**: `h-16` plus a 1px `border-b`. Full-height views subtract it with
  `h-[calc(100vh-4rem-1px)]` (see [LoaderUI](../../../src/components/LoaderUI.tsx),
  [MeetingRoom](../../../src/components/MeetingRoom.tsx)).

New code should prefer `flex flex-col gap-*` over `space-y-*` (see the `shadcn` skill). Existing
code uses both.

## Radius

`--radius: 0.5rem`. `rounded-lg` = 8px (cards, dialogs), `rounded-md` = 6px (buttons, inputs,
badges, chips), `rounded-sm` = 4px. Use `rounded-full` only for avatars and icon circles.

## Elevation

Tailwind's default shadows, used sparingly. Use `shadow-sm` on cards and outline/secondary buttons,
`shadow` on primary buttons and badges, and `hover:shadow-md` / `hover:shadow-lg` for clickable cards.
Translucent overlays on video use `bg-background/95 backdrop-blur
supports-[backdrop-filter]:bg-background/60`.

## Iconography

Use `lucide-react` only. Size icons `size-4` (`h-4 w-4`) inline with text and in buttons (the
Button primitive forces `[&_svg]:size-4`), `size-5` / `size-6` in callouts and action cards, and
`size-8` for page-level spinners and the logo. Color icons with tokens (`text-muted-foreground`,
`text-primary`, `text-destructive`). Icon-only buttons need an accessible name (`sr-only` text or
`aria-label`), as in [ModeToggle](../../../src/components/ModeToggle.tsx).

## Motion

`tailwindcss-animate` supplies the enter/exit animations of the Radix primitives. App code uses
`transition-colors`, `transition-opacity` and `transition-transform` for hover feedback
(`group-hover:scale-110` on action icons) and `animate-spin` for loaders. The theme switch runs with
`disableTransitionOnChange`. Keep new motion to transform and opacity, and keep it short. See
the `ui-skills` and `better-ui` skills.

## Z-index

App code sets no z-index. Dialogs, dropdowns and selects stack themselves (Radix portals, `z-50`).
Don't add z-index to overlay components.

## Known drift

These are existing inconsistencies in the code. Don't copy them into new work. Fixing them is a
separate change, not part of a UI task.

- `body { font-family: Arial, ... }` overrides the loaded Geist fonts (see Typography).
- [ActionCard](../../../src/components/ActionCard.tsx) builds `bg-${action.color}/10` and
  `text-${action.color}` dynamically, and relies on a comment listing the class names so Tailwind
  generates them.
- [CodeEditor](../../../src/components/CodeEditor.tsx) uses `min-h-[calc-100vh-4rem-1px]`, which
  isn't a valid arbitrary value. It also hardcodes the Monaco theme `vs-dark` in both app themes.
- Callout icons in `CodeEditor` use raw `text-yellow-500` / `text-blue-500`.
- The icon-only copy button in [RecordingCard](../../../src/components/RecordingCard.tsx) has no
  accessible name.
- Form labels in [ScheduleInterviewDialog](../../../src/components/ScheduleInterviewDialog.tsx) are
  plain `<label>` elements rather than the `Label` primitive.
