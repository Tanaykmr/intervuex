---
name: design-system
description: "IntervueX design system (shadcn/ui new-york on Tailwind v3, CSS-variable theme with green primary, light/dark via next-themes, lucide icons): tokens, the component inventory in src/components, page layout and state patterns, and UI copy. Use when building or restyling any IntervueX page or component (buttons, badges, cards, dialogs, dropdowns, forms, meeting room, code editor) or when choosing a color, font, spacing, radius or UI text."
---

# IntervueX design system

IntervueX has no designer handoff. The design system is the code, and these files describe it. When a
file here disagrees with the code, the code wins. Fix the file in the same PR.

- **Tokens**: CSS variables in [src/app/globals.css](../../../src/app/globals.css) (`:root` and `.dark`),
  exposed as Tailwind colors and radii in [tailwind.config.ts](../../../tailwind.config.ts). A token
  `--primary` is used as `bg-primary`, `text-primary`, `border-primary/50` and so on.
- **Primitives**: shadcn/ui (new-york style, `cssVariables: true`, base color neutral, lucide icons),
  configured in [components.json](../../../components.json) and generated into
  [src/components/ui/](../../../src/components/ui/).
- **Theme**: `next-themes` with `attribute="class"`, `defaultTheme="system"`, set up in
  [src/app/layout.tsx](../../../src/app/layout.tsx) through
  [ThemeProvider](../../../src/components/providers/ThemeProvider.tsx). Users switch through
  [ModeToggle](../../../src/components/ModeToggle.tsx) in the navbar.
- **Class helper**: `cn()` from [src/lib/utils.ts](../../../src/lib/utils.ts) (`clsx` + `tailwind-merge`).

## Map

| File                             | Read it when                                                        |
| -------------------------------- | ------------------------------------------------------------------- |
| [foundations.md](foundations.md) | you need a color, font, spacing, radius, elevation, icon or motion value |
| [components.md](components.md)   | you use or add a primitive (`src/components/ui`) or an app component |
| [patterns.md](patterns.md)       | you lay out a page, show loading/empty/error states, or write UI text |

## Rules

1. **Assemble, don't invent.** Use an existing token and an existing component. Use semantic
   colors (`bg-background`, `text-muted-foreground`, `bg-primary`, `border`), not raw palette
   classes (`bg-zinc-900`, `text-green-600`) or hex values. If you need a value that has no token,
   add the variable to both `:root` and `.dark` in `globals.css` and register it in
   `tailwind.config.ts`. Don't hardcode it at the call site.
2. **Both themes, every time.** Every surface must work in light and dark. Semantic tokens handle
   this. Don't add `dark:` color overrides; fix the token instead.
3. **Primitives come from shadcn.** Add new ones with the shadcn CLI (see the `shadcn` skill). This
   repo is on Tailwind v3, so theme changes go in `tailwind.config.ts` and not in `@theme`. Customize
   at the call site with `className` and variants. Edit a file in `src/components/ui/` only to add a
   variant the whole app needs, and only in its own commit.
4. **App components** live in `src/components/` (PascalCase, one component per file, default
   export). Providers go in `src/components/providers/`. Data hooks go in `src/hooks/`. Shared
   constants such as quick actions, interview categories, languages and time slots live in
   [src/constants/index.ts](../../../src/constants/index.ts).
5. **No dynamic class names.** Tailwind only generates classes it can find as literal strings. Map
   variants to full class strings (`{ primary: "bg-primary/10 text-primary" }`) instead of building
   `\`bg-${color}/10\``. See *Known drift* in [foundations.md](foundations.md#known-drift).
6. **Third-party UI keeps its own styling.** Stream video (`@stream-io/video-react-sdk` CSS,
   imported in the root layout), Monaco (`@monaco-editor/react`) and Clerk's prebuilt components
   (`UserButton`, `RedirectToSignIn`) are themed through their own APIs. For Clerk, see the
   `clerk-custom-ui` skill. Don't target their internals with global CSS.

The general UI skills (`baseline-ui`, `ui-skills`, `better-ui`, `better-layout`,
`better-accessibility`, `deslop-ui`) apply on top of these rules. Where they conflict with this
repo's existing tokens or primitives, this skill wins.

## Updating

Update these files in the same PR that changes a token, adds or removes a primitive in
`src/components/ui/`, or introduces a new app-wide pattern.
