# Components

## Primitives: `src/components/ui/`

These are shadcn/ui new-york components on Radix. Import them from `@/components/ui/<name>`.

| File                                                        | Exports / variants                                                                              | Used for |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------- |
| [button.tsx](../../../src/components/ui/button.tsx)          | `variant`: default · destructive · outline · secondary · ghost · link; `size`: default (h-9) · sm (h-8) · lg (h-10) · icon (9×9); `asChild` | every action |
| [badge.tsx](../../../src/components/ui/badge.tsx)            | `variant`: default · secondary · destructive · outline                                         | interview status |
| [card.tsx](../../../src/components/ui/card.tsx)              | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`             | meetings, recordings, action cards, dashboard |
| [dialog.tsx](../../../src/components/ui/dialog.tsx)          | `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, …                                  | meeting, schedule, comment, role dialogs |
| [dropdown-menu.tsx](../../../src/components/ui/dropdown-menu.tsx) | Radix dropdown menu                                                                       | theme toggle, menus |
| [select.tsx](../../../src/components/ui/select.tsx)          | Radix select                                                                                    | candidate, language, time pickers |
| [input.tsx](../../../src/components/ui/input.tsx), [textarea.tsx](../../../src/components/ui/textarea.tsx), [label.tsx](../../../src/components/ui/label.tsx), [switch.tsx](../../../src/components/ui/switch.tsx) | form controls | forms |
| [calendar.tsx](../../../src/components/ui/calendar.tsx)      | `react-day-picker` v8 calendar                                                                  | scheduling |
| [avatar.tsx](../../../src/components/ui/avatar.tsx)          | `Avatar`, `AvatarImage`, `AvatarFallback`                                                       | candidate / interviewer |
| [scroll-area.tsx](../../../src/components/ui/scroll-area.tsx) | Radix scroll area                                                                              | long lists (recordings), editor panes |
| [resizable.tsx](../../../src/components/ui/resizable.tsx)    | `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle` (`react-resizable-panels`)          | meeting room and code editor split |

**Not installed yet**: `AlertDialog`, `Skeleton`, `Tooltip`, `Tabs`, `Table`, `Form`, `Sheet`.
Add them with the shadcn CLI when needed instead of hand-rolling them. Use `AlertDialog` for
destructive confirmations and `Skeleton` for structural loading (see [patterns.md](patterns.md)).

## App components: `src/components/`

| Component | Role |
| --- | --- |
| [Navbar](../../../src/components/Navbar.tsx) | global top bar: wordmark, `ModeToggle`, Clerk `UserButton` |
| [ModeToggle](../../../src/components/ModeToggle.tsx) | light / dark / system dropdown |
| [LoaderUI](../../../src/components/LoaderUI.tsx) | full-height page loader (centered spinning `LoaderIcon`) |
| [ActionCard](../../../src/components/ActionCard.tsx) | home-page quick action tile (tinted gradient, icon circle, title, description) |
| [MeetingCard](../../../src/components/MeetingCard.tsx) | interview card with date, status badge and join button |
| [RecordingCard](../../../src/components/RecordingCard.tsx) | recording card with copy link and play actions |
| [MeetingModal](../../../src/components/MeetingModal.tsx) | start / join meeting dialog |
| [ScheduleInterviewDialog](../../../src/components/ScheduleInterviewDialog.tsx) | schedule form dialog |
| [CommentDialog](../../../src/components/CommentDialog.tsx) | star rating and comment dialog on dashboard cards |
| [RoleChooser](../../../src/components/RoleChooser.tsx) | first-run role selection dialog (mounted in the root layout) |
| [InterviewerInterviews](../../../src/components/InterviewerInterviews.tsx) | interviewer's grouped interview list |
| [MeetingSetup](../../../src/components/MeetingSetup.tsx), [MeetingRoom](../../../src/components/MeetingRoom.tsx), [EndCallButton](../../../src/components/EndCallButton.tsx) | Stream video pre-join and in-call UI |
| [CodeEditor](../../../src/components/CodeEditor.tsx) | problem statement plus Monaco editor in resizable panels |
| [TimePicker](../../../src/components/TimePicker.tsx), [UserInfo](../../../src/components/UserInfo.tsx) | small helpers |

Before writing a new component, check whether one of these already covers the need. If it does,
extend it.

## Status mapping

Use these mappings wherever an interview's state is shown, so the same state always looks the same:

| State     | `MeetingCard` status badge (`getMeetingStatus`) | Dashboard section count badge (`INTERVIEW_CATEGORY`) |
| --------- | ----------------------------------------------- | ---------------------------------------------------- |
| live      | `default`, "Live Now"                           | (no section)                                         |
| upcoming  | `secondary`, "Upcoming"                         | `outline`, "Upcoming Interviews"                     |
| completed | `outline`, "Completed"                          | `secondary`, "Completed"                             |
| succeeded | (shown as completed)                            | `default`, "Succeeded"                               |
| failed    | (shown as completed)                            | `destructive`, "Failed"                              |

The two mappings disagree for upcoming and completed. When you touch either one, align both with
`INTERVIEW_CATEGORY` in [src/constants/index.ts](../../../src/constants/index.ts) and update this table.

## Composition rules

- Use built-in variants before custom classes: `<Button variant="outline" size="icon">`, not a
  restyled default button.
- Use `className` on primitives for layout (width, margin, grid placement). Only change color or
  typography through tokens.
- Use `asChild` to render a `Button` as a `Link` instead of nesting interactive elements.
- Every `DialogContent` needs a `DialogTitle`. Size dialogs with `sm:max-w-[425px]` (simple) or
  `sm:max-w-[500px]` (forms), and let long forms scroll inside the dialog.
