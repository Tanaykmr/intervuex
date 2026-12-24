# Patterns

## Page shell

[src/app/layout.tsx](../../../src/app/layout.tsx) wraps every signed-in page in this order:
`ConvexClerkProvider` → `ThemeProvider` → `Navbar` → `<main className="px-4 sm:px-6 lg:px-8">`
→ `RoleChooser` → page. Signed-out visitors are redirected to Clerk sign-in. Routes under
`src/app/(root)/` are also wrapped in `StreamClientProvider`. `<Toaster />` from
`react-hot-toast` is mounted once at the root.

## Page templates

- **List / home pages** (home, recordings, schedule): `container max-w-7xl mx-auto p-6`. Put a page
  title (`text-3xl font-bold`) with an optional `text-muted-foreground` subtitle first, then a
  responsive card grid. Put a primary action, if any, on the right of the title row
  (`flex items-center justify-between`).
- **Dashboard** (`src/app/(admin)/dashboard`): `container mx-auto py-10`. Group the page into
  sections by `INTERVIEW_CATEGORY`, each with a `text-xl font-semibold` heading plus a count
  badge and a card grid.
- **Full-height workspaces** (meeting room, code editor): `h-[calc(100vh-4rem-1px)]` with
  `ResizablePanelGroup`. Float controls over video at `absolute bottom-4` and center them. Side
  panels use the translucent `bg-background/95 backdrop-blur` surface.
- **Focused setup** (meeting setup): `min-h-screen flex items-center justify-center p-6`.

## States

- **Loading a page**: `<LoaderUI />`. **Loading a section**: center a
  `Loader2Icon className="h-8 w-8 animate-spin text-muted-foreground"` with `py-12`. Prefer a
  `Skeleton` that matches the final layout for card grids (add the primitive first).
- **Empty**: center one line of `text-muted-foreground` text with `py-12` (for example, "You have
  no scheduled interviews at the moment"). If there is a next step, add a button for it.
- **Feedback**: use `toast.success` / `toast.error` from `react-hot-toast` for the result of an
  action. Show validation errors next to the field, not only in a toast.
- **Disabled vs. hidden**: a known action that isn't available yet stays visible and disabled with a
  label that says why ("Waiting to Start"). Hide actions the user's role can never take (see
  `useUserRole`).
- **Destructive actions** (end call, fail a candidate): use the `destructive` variant. Ask for
  confirmation when the action can't be undone.

## Roles

The UI branches on interviewer vs. candidate (`useUserRole`). Both roles share the shell and the
quick actions. The home page shows interviewers the schedule button and their grouped interviews,
and shows candidates their own interview cards. `/schedule` redirects anyone who isn't an interviewer. Keep one
component and branch inside it rather than forking near-duplicate role-specific components.

## UI copy

- Use sentence case for body text, descriptions and toasts ("Recording link copied to clipboard").
  Existing headings, buttons and dialog titles use title case ("Schedule Interview", "Join Meeting",
  "Waiting to Start"). Keep a view consistent with its neighbours.
- Buttons are verbs naming the outcome: "Schedule Interview", "Join Meeting", "Start Meeting".
- Success toasts are short past-tense confirmations ("Meeting Created", "Comment submitted").
  Errors say what failed and what to do ("Failed to join meeting. Please try again.").
- Format dates with `date-fns` as `EEEE, MMMM d · h:mm a` (cards). Show times as `HH:mm` slots
  from `TIME_SLOTS`.
- Use the product terms consistently: **interview** (the scheduled event), **meeting** / **call**
  (the live video session), **recording**, **interviewer**, **candidate**. The product name is
  **IntervueX**.
