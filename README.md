# dev-ui

NSH 0.9 components for coding agents. The package covers the 55 components in the [DesignMe component index](https://github.com/bydesignme/designme-dev/blob/4af23ba27e97c8df09dd8acde2e8dd5f71e11771/packages/react/src/index.ts) and two interactive templates. Explore a pull request as a workflow, inspect a diff, and arrange review ideas on a whiteboard. The gallery uses local example data. Approving a change in it never writes a file.

![Workflow with a review inspector](docs/workflow.png)
![Whiteboard with connected notes in dark mode](docs/whiteboard.png)

## Try the gallery

Use [NSH 0.9.0](https://github.com/longbridge/nsh/releases/tag/v0.9.0). From this checkout run these commands.

```sh
cd examples/gallery
nsh check
nsh test
nsh build
nsh dev
```

The gallery imports both examples from `dev-ui/templates`. Mount `<WorkflowEditor />` or `<WhiteboardTemplate />` in a bounded view for the complete local demo. Use `Workflow` and `Whiteboard` from `dev-ui` for application data.

Select a workflow step to inspect its inputs and output. Edit the step or insert a new one, set an upstream input and replay the run. The demo evaluates the edited graph in dependency order. Restore an earlier version or compare the log, decisions and JSON saved with each run.

Drag a card to move it or drag the background to pan. The wheel and the plus and minus buttons zoom. Fit returns to the whole graph. On the whiteboard, select a note and use Connect, then select its target. Enter text to add or replace a note. The tool rail supports pen, eraser, shapes and plain text. Shift-click to select several notes. Move or duplicate them together. Tidy straightens rough shapes. Group ideas creates labelled frames using local Chinese and English keywords. Follow Ada tracks a simulated cursor. Pin a comment, resolve a thread and reopen it from the [grouped board](docs/groups.png). Undo and redo keep up to 50 edits per session. Pass `shortcuts` to `WhiteboardTemplate` only when the board is active so hidden boards leave the keyboard to their host.

## Typography and symbols

Components use bundled Inter for Latin text and JetBrains Mono for code. Chinese text uses local PingFang, Microsoft YaHei or Noto Sans CJK. To match adjacent UI, import `DevText`, use `devFonts.sans` or `devFonts.mono` in a native style, or apply a preset from `dev-ui/themes`. Rendering a component registers both faces once. Hosts can also await `loadDevFonts()` before showing text. The library does not change the app theme.

Use `<Icon name="workflow" size={18} class="text-primary" />` for one of 137 Lucide vectors. The `IconName` union lists available names. Icons are decorative unless you set `accessibilityLabel`. Label the button that owns the action. Pass a vector name as `ToolRail`’s per-tool `icon`.

![Chinese, Latin and code samples](docs/type.png)

NSH 0.9 requires static font and image imports inside the consuming app. The package embeds the two WOFF2 files and a selection of Lucide shapes in TypeScript for both path and Git installs. No network or npm step is needed in the app. Maintainers regenerate the files from pinned packages with `cd tools && npm ci --ignore-scripts && npm run generate`. The [fonts](src/generated/LICENSE-Inter.txt) and [code font](src/generated/LICENSE-JetBrainsMono.txt) use the SIL Open Font License. The [Lucide notice](src/generated/LICENSE-Lucide.txt) includes the ISC and MIT terms.

### Theme presets

The gallery palette menu switches between Soft, [Blueprint](docs/blueprint-dark.png) and [Studio](docs/studio.png). Each preset provides light and dark NSH tokens. To opt in, call `setTheme` before mounting your app. Declare the custom success and warning tokens in [nsh.json](examples/gallery/nsh.json) so the NSH class compiler recognizes them.

```tsx
import { setTheme } from "nsh";
import { devTheme } from "dev-ui/themes";

setTheme(devTheme("soft"));
```

## Component inventory

The [export test](examples/gallery/exports.test.tsx) checks the pinned upstream list. The NSH APIs use signals, host actions, native controls and app light/dark tokens. They have their own props and styling. The controls use NSH events, layout and native motion. DOM hooks, CSS files and web animations stay upstream.

| Source | Components |
| --- | --- |
| [Activity](src/activity.tsx) | StatusPill |
| [Calendar](src/calendar.tsx) | EventCalendar, MeetingCard |
| [Chart](src/chart.tsx) | LineChart |
| [Collaboration](src/collaboration.tsx) | SegmentedControl, Tooltip, ContextMenu, Banner, ProfileMenu |
| [Composer](src/composer.tsx) | ModelPicker, AttachmentTray, Composer |
| [Content](src/content.tsx) | LiveAnswer |
| [Conversation](src/conversation.tsx) | AnswerActionBar, ResponseVersions, FeedbackSheet |
| [Data](src/data.tsx) | StatCards, HealthScore, SetLimit |
| [Dates](src/dates.tsx) | DatePicker |
| [Decisions](src/decisions.tsx) | DecisionPrompt, ActionCards, InlineTextDiff |
| [Explorer](src/explorer.tsx) | CommandPalette, FileExplorer |
| [Inputs](src/inputs.tsx) | SearchInput, Form |
| [Jobs](src/jobs.tsx) | RecurringJobs |
| [Messages](src/messages.tsx) | Comments, Notifications |
| [Notices](src/notices.tsx) | Toast, ToastStack |
| [Output](src/output.tsx) | WebSearch, TerminalStream |
| [Review](src/review.tsx) | PermissionGate, PlanReview |
| [Runs](src/runs.tsx) | ParallelAgents, DelegationTree, ApprovalQueue |
| [Sources](src/sources.tsx) | CitationHoverCard, SourceStack |
| [Thinking](src/thinking.tsx) | ThinkingStates, Thinking, ReasoningTrail, StepLoader |
| [Tools](src/tools.tsx) | ToolRail, ZoomBar, RunDrawer |
| [Trace](src/trace.tsx) | AgentRunTimeline, TraceView |
| [Usage](src/usage.tsx) | ContextMeter, RunCost |
| [Workspace](src/workspace.tsx) | TeamMemory, ToolConnections, KnowledgeSources |

Open Library and search by component name. Press Enter to isolate the first result, or select a group to see its examples together. Browse [Chat and Runs](examples/gallery/Library.tsx), [Tools](examples/gallery/Tools.tsx), [Data and Team](examples/gallery/Basics.tsx). The gallery simulates requests locally. Copy uses the clipboard only when explicitly pressed. Dictation and playback demonstrate the UI with local sample data. Supply host callbacks for jobs, billing, storage, collaboration and account actions.

![Library charts and reports in dark mode](docs/library.png)

## Use the components

```sh
# From a local checkout
nsh add --path ../nsh-dev-ui
# Or pin a reviewed commit in your app
nsh add github:aimpact-inc/nsh-dev-ui --rev <commit>
```

Use the app theme tokens in [the gallery](examples/gallery/nsh.json), including success, warning and destructive. Set `allowImportingTsExtensions` in the app's tsconfig. NSH supplies the Rust implementation of Canvas, TextView, DiffView and Progress. The package adds TSX composition and requires no extra native build.

```tsx
import { View } from "nsh";
import { Workflow, type WorkflowNode } from "dev-ui";

const nodes: WorkflowNode[] = [
  { id: "test", title: "Run tests", caption: "Passed", state: "completed", x: 0, y: 0 },
  { id: "review", title: "Review", caption: "Pending", state: "waiting", x: 260, y: 0 },
];

export function ReviewFlow(props: { inspect: (id: string) => void }) {
  return (
    <View class="h-80">
      <Workflow testID="review" nodes={nodes} edges={[{ from: "test", to: "review" }]}
        labels={{ zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit" }}
        onSelect={props.inspect} />
    </View>
  );
}
```

- **Workflow and Whiteboard** take unique node IDs, world coordinates in points and directed edges. Put them in a container with a height. Use `selected` and `onSelect` to drive an inspector. Supply `onMove` to store new positions on drop. Change `fitKey` when filtering or replacing the graph. Edges with a hidden endpoint are skipped.
- **AgentAvatar, StatusPill, StepTimeline and ToolCall** display the run. ToolCall expands the supplied output.
- **PlanReview and PermissionGate** display the plan and a host request. The host owns the decision, error and busy state. Set busy while a decision is pending.
- **FileChange, CodeBlock, DiffViewer and LiveAnswer** present content. LiveAnswer disables HTML, links and remote images. DiffViewer accepts a viewport height in points.
- **ContextMeter and RunCost** display context usage and host-formatted amounts.

### Drawing and accessibility

Workflow and Whiteboard draw the grid, links and ink on Canvas, with named NSH controls for the nodes and tools. All layers share the same viewport. Fit accounts for frames and ink as well as nodes. Use `onViewportChange` to remember the camera and pass that viewport back as `fitKey` to restore it.

LineChart uses one scale for lines, tick labels and sample selection. NSH handles device pixel scaling. Missing or nonfinite samples leave gaps. Tap or hover to inspect a point, or pass `navigate` labels for focusable previous and next controls. The point readout and legend are native text.

## Optional gen-ui integration

The [catalog example](examples/catalog) pins gen-ui v0.1.2. Run `nsh check`, `nsh test` and `nsh build` from that directory. Enable `resolveJsonModule` in the consuming tsconfig.

```tsx
import { CatalogRegistry } from "gen-ui";
import { devCatalog } from "dev-ui/catalog";

const registry = new CatalogRegistry();
registry.register(devCatalog({ sampleLabel: "AI code sample" }));
```

The [A2UI v1.0 catalog](src/catalog.json) exposes only CodeSample. It renders literal source code in a structured block. Keep approvals, tool execution, billing and task state in the host. The core dev-ui import works without gen-ui.

## License

Apache-2.0. The [MIT-licensed](docs/DesignMe-LICENSE.txt) library and templates in [DesignMe](https://github.com/bydesignme/designme-dev) inspired the interaction design. The components here use NSH APIs.
