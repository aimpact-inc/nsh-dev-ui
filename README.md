# dev-ui

Explore a pull request as a workflow, inspect a diff and arrange review ideas on a whiteboard. This NSH 0.12 TSX library covers **all 111 component directories** in the [DesignMe snapshot](https://github.com/bydesignme/designme-dev/tree/4af23ba27e97c8df09dd8acde2e8dd5f71e11771/packages/react/src/components) and the Workflow Editor and Whiteboard templates.

- `dev-ui` covers all 55 entries in the [React index](https://github.com/bydesignme/designme-dev/blob/4af23ba27e97c8df09dd8acde2e8dd5f71e11771/packages/react/src/index.ts) and [registry](https://github.com/bydesignme/designme-dev/blob/4af23ba27e97c8df09dd8acde2e8dd5f71e11771/r/index.json), plus controlled boards and shared primitives.
- `dev-ui/extended` covers the other 56 source components. Import it explicitly to use these controls.
- `dev-ui/templates` provides the two complete local demos. Approving a change in the gallery never writes a file.

![Workflow with a review inspector](docs/workflow.png)
![Whiteboard with connected notes in dark mode](docs/whiteboard.png)

## Shared Composer interaction core

The UI library remains TSX-first. The controlled Composer is a small exception to
share the same send, stop and attachment eligibility rules with a pure-Rust
NSH app, not a second library of all 111 components.

- TSX `Composer` and `AttachmentTray` use `dev-ui/native` internally. Their
  existing presentation and callbacks stay TSX. The host built with this package
  contains the native Composer module; a new or changed native module requires
  rebuilding the app. A TSX-only update can still use static delivery when all
  native exports and the installed shell remain compatible. The first release
  containing this module needs a new minor version (bump both Cargo.toml and
  nsh.json together); do not republish the existing 0.10.0.
- Rust consumers can depend on `dev-ui` with `default-features = false` and use
  `dev_ui::composer_core::{ComposerState, ComposerPolicy, attachment_ready}`
  without a JavaScript VM or a native NSH bridge. The host still owns draft
  storage, file I/O, execution, accessibility labels and UI presentation.

Boki's current Rust composer accepts attachment-only input and may send while
an earlier turn runs; blocking input disables Stop there. The existing TSX
Composer requires text, does not send while running, and permits Stop when
sending is blocked. Neither is silently changed. A Rust host can explicitly
choose its policy, e.g. for Boki's current controlled state:

```rust
use dev_ui::composer_core::{ComposerPolicy, ComposerState};

fn eligibility(draft: &str, loaded: bool, running: bool, disabled: bool) -> (bool, bool) {
    let state = ComposerState {
        has_text: !draft.trim().is_empty(),
        has_ready_attachment: loaded,
        all_attachments_ready: true, // Host already owns attachment admission.
        running,
        blocked: disabled,
        listening: false, // Host owns voice input.
    };
    let policy = ComposerPolicy {
        attachment_only: true,
        send_while_running: true,
        stop_when_blocked: false,
    };
    (state.can_send(policy), state.can_stop(policy))
}
```

The example shows the eligibility API for the downstream integration; Boki's
own packaged-client validation is separate. No board or template migration is
implied. See [ADR-0001](docs/adr/ADR-0001-tsx-first-ecosystem-boundary.md).

## Try the gallery

Open it [in the browser](https://aimpact-inc.github.io/nsh-gallery/#dev), or run it yourself.

Use [NSH 0.12.0](https://github.com/longbridge/nsh/releases/tag/v0.12.0) and a [Rust toolchain](#rust-toolchain). From this checkout run these commands.

```sh
cd examples/gallery
nsh check
nsh test
nsh build
nsh dev
```

To check the browser build, run `nsh test --target web --browser /path/to/chromium` in the gallery directory. The web tests use a pointer drag and a right click where the headless tests use touch and a long press. Run `nsh package --target web` for a static gallery to serve over HTTP.

For a native pass on a Linux workstation with GTK, run `nsh test --target linux`. When using Xvfb, give the virtual display enough space for the tall sample groups. We tested both the gallery and catalog with `xvfb-run -a --server-args="-screen 0 1650x6630x24" nsh test --target linux`.

The gallery imports both examples from `dev-ui/templates`. Mount `<WorkflowEditor />` or `<WhiteboardTemplate />` in a bounded view for the complete local demo. Both are in English unless you pass `labels` (`WorkflowLabels` or `WhiteboardLabels`), which they read into the sample content at mount. Use `Workflow` and `Whiteboard` from `dev-ui` for application data.

Select a workflow step to inspect its inputs and output. Edit the step or insert a new one, set an upstream input and replay the run. The demo evaluates the edited graph in dependency order. Restore an earlier version or compare the log, decisions and JSON saved with each run.

Drag a card to move it or drag the background to pan. The wheel and the plus and minus buttons zoom. Fit returns to the whole graph. On the whiteboard, select a note and use Connect, then select its target. Enter text to add or replace a note. The tool rail supports pen, eraser, shapes and plain text. Shift-click to select several notes. Move or duplicate them together. Tidy straightens rough shapes. Group ideas creates labelled frames using local Chinese and English keywords. Follow Ada tracks a simulated cursor. Pin a comment, resolve a thread and reopen it from the [grouped board](docs/groups.png). Undo and redo keep up to 50 edits per session. Pass `shortcuts` to `WhiteboardTemplate` only when the board is active so hidden boards leave the keyboard to their host.

## Typography and symbols

Open **Library → [Type & icons](docs/symbols.png)** or tap the [T button on a phone](docs/icons-mobile.png). Preview mixed Chinese, English and code. Search the icon grid, select a size (16, 20, 24 or 32) and copy the TSX for one icon.

Components read `font-sans`, `font-mono` and `tracking-body` from the active NSH theme. The presets select bundled Inter for Latin text and JetBrains Mono for code, with local PingFang, Microsoft YaHei or Noto Sans CJK for Chinese. An app can select its own registered families or use the system defaults. Read `devFonts.sans` and `devFonts.mono` in render expressions to follow changes. Hosts can await `loadDevFonts()` to warm up the bundled faces. The library leaves the app theme in place.

Use `<Icon name="workflow" size={18} class="text-primary" />` for one of 197 Lucide vectors. The `IconName` union checks names at compile time. Call `iconNames()` to build a picker at runtime. Icons are decorative unless you set `accessibilityLabel`. Label the button that owns the action. Pass a vector name as `ToolRail`’s per-tool `icon`.

![Chinese, Latin and code samples](docs/type.png)

[NSH Design](https://github.com/aimpact-inc/nsh-design) supplies the typography, vector icons, theme presets, motion and shared basic controls (buttons, badges, checkboxes, icon buttons, switches, meters, progress bars, tabs, tooltips, popovers, hover cards, sheets and context menus). NSH installs it transitively with `dev-ui`. The public `DevText`, `devFonts`, `loadDevFonts`, `Icon`, `iconNames` and `devTheme` exports point to the shared implementations. A host that also imports `nsh-design` directly should use the same [pinned revision](nsh.json) so both packages share one font registration and icon cache.

The WOFF2 data and Lucide shapes travel with NSH Design. Rendering uses local assets and requires no npm step. To update assets, follow the [generation instructions](https://github.com/aimpact-inc/nsh-design#verify-a-change) in that repository. The [asset licenses](https://github.com/aimpact-inc/nsh-design/tree/bf3a6aa2544a6e1651a83be46ad61e98af79875b/src/generated) cover Inter and JetBrains Mono (SIL Open Font License) and Lucide (ISC and MIT).

### Theme presets

The gallery palette menu offers Soft, [Blueprint](docs/blueprint-dark.png), [Studio](docs/studio.png) and the example app's [Tide brand](examples/gallery/brand.ts). The app selects a theme at startup and can switch it while Workflow and Whiteboard stay mounted. Try approving a step, adding a note, changing the brand and undoing the note.

```tsx
import { setTheme } from "nsh";
import { boardTokens, devTheme, mergeTokens, type DesignTokens } from "dev-ui/themes";

const brand = {
  theme: { "font-sans": "system-ui", "note-lemon": "#f6e3b6" },
  light: { primary: "#00667b", "chart-2": "#a64925" },
  dark: { primary: "#71d9e8", "chart-2": "#f8ac89" },
} satisfies DesignTokens;

setTheme(devTheme("soft", boardTokens, brand));
```

For a fully app-owned palette, pass `{ cssVars: mergeTokens(boardTokens, appTokens) }` to
`setTheme`. The rightmost layer wins. Each call replaces the running theme, so include the
semantic colors your feature packages need. Call `setTheme(null)` to restore the manifest.
Declare the custom success and warning tokens in [nsh.json](examples/gallery/nsh.json).

| Token | Affects |
| --- | --- |
| `primary`, `border`, `scrim` | Selection, focus, outlines and sheets |
| `chart-1` through `chart-5`, `chart-grid`, `chart-axis` | Series, usage breakdowns and plots. Explicit data colors take priority. |
| `board-grid`, `board-frame`, `board-connector` | Workflow and Whiteboard canvases |
| `note-lemon`, `note-lilac`, `note-mint`, `note-sky`, `note-foreground`, `note-muted-foreground` | Whiteboard notes and captions |
| `banner-blue`, `banner-violet`, `banner-amber` | Named banner tones |

`boardTokens` provides the default drawing colors. It is optional. Hosts that import
NSH Design directly can include its `glassTokens` layer for floating controls in the same call.

## Component inventory

Each component has a searchable standalone example. The [export test](examples/gallery/exports.test.tsx) checks both entry points, the [upstream list](examples/gallery/upstream.ts) and the [gallery navigation](examples/gallery/inventory.ts). To compare a local DesignMe checkout with the snapshot, run `node tools/inventory.mjs /path/to/designme-dev` from this repository. To update the list after reviewing a newer upstream revision, append `--write` and rerun the gallery tests.

Every component keeps its state per mount. CI runs `node tools/stateless.mjs`, which fails when a module in `src/` creates state as it loads: a `let` or `var`, a Map or Set, or a signal, computed, linkedSignal, resource or context. Its tests are in [tools/stateless.test.mjs](tools/stateless.test.mjs).

The NSH APIs use signals, native controls and light and dark theme tokens. They have their own props, layout and motion. DOM hooks, CSS and web animations stay upstream.

### Public components in `dev-ui`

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

### Additional components in `dev-ui/extended`

| Source | Components | Gallery |
| --- | --- | --- |
| [Controls](src/extended/controls.tsx) | Badge, Buttons, Progress, Slider, NumberField, Stepper, MultiSelect, OtpField | [Sample](examples/gallery/extended/Controls.tsx) |
| [Pickers and filters](src/extended/pickers.tsx) | CountrySelect, CurrencyConverter, FilterMenu, DataPicker, ContextSwitcher, DateRangePicker, Agenda | [Sample](examples/gallery/extended/Pickers.tsx) |
| [More charts](src/extended/charts.tsx) | BarChart, DonutChart, RadarChart, RadialGoals, FunnelChart, ScatterChart, ActivityHeatmap, MetricInsight, TopPages, ScoreBreakdown | [Sample](examples/gallery/extended/Charts.tsx) |
| [Workspaces](src/extended/work.tsx) | WorkspaceRail, DetailsPanel, AccountTable, TaskTable, TicketList, KanbanBoard, InviteToCollaborate, Reactions | [Sample](examples/gallery/extended/Work.tsx) |
| [Account and billing](src/extended/account.tsx) | SignIn, SocialSignIn, PricingCards, PaymentForm | [Sample](examples/gallery/extended/Account.tsx) |
| [Authoring](src/extended/edit.tsx) | CodeViewer, DraftReview, ProposalCard, RewriteToolbar, RichTextEditor, DesignTuner, Carousel, ImageGeneration | [Sample](examples/gallery/extended/Edit.tsx) |
| [Agent sessions](src/extended/agent.tsx) | ToolCall, Steering, AgentSettings, EvalResults, HumanHandoff, BrowserSession, VoiceOrb, ArtifactCard, AgentHarness | [Sample](examples/gallery/extended/Agent.tsx) |
| [Canvas tools](src/extended/canvas.tsx) | CanvasToolbar, AutomationCanvas | [Sample](examples/gallery/extended/Canvas.tsx) |

Use `ToolCall` from `dev-ui` to inspect one invocation or from `dev-ui/extended` to browse multiple calls. Charts expose native labels and point controls. In [KanbanBoard](docs/kanban.png), drag a desktop card to another column or use the card actions on a narrow screen. RichTextEditor uses the native NSH rich editor.

Open Library and search by component name. Press Enter to isolate the first result, or select a group to see its examples together. Browse [Chat and Runs](examples/gallery/Library.tsx), [Tools](examples/gallery/Tools.tsx), [Data and Team](examples/gallery/Basics.tsx). The gallery simulates requests locally. Copy uses the clipboard only when explicitly pressed. Voice, image generation, browser sessions and account flows use sample data. Supply host callbacks for real services, jobs, billing, storage and collaboration. PaymentForm accepts a host-owned payment method view. The host authorizes the amount and handles payment details.

![Library charts and reports in dark mode](docs/library.png)

## Use the components

```sh
# From a local checkout
nsh add --path ../nsh-dev-ui
# Or the release from crates.io
nsh add dev-ui
# Or its Git tag
nsh add github:aimpact-inc/nsh-dev-ui --tag v0.10.0
```

To upgrade an existing app, commit the updated `nsh.json` and `nsh.lock` together.
If the app imports `nsh-design` directly, use the same release as [Dev UI](nsh.json), v0.8.0 for Dev UI 0.10,
so both packages share one set of controls and fonts.

Use the app theme tokens in [the gallery](examples/gallery/nsh.json), including success, warning and destructive. Set `allowImportingTsExtensions` in the app's tsconfig. NSH supplies the Rust implementation of Canvas, TextView, DiffView and Progress. The package itself adds TSX composition only.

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
- **Diagram** draws a graph that the host has already laid out. Each node brings its own `width` and `height`, and `renderNode` fills the box. Set `selectable: false` on groups and annotations to keep them below the edges. An edge takes layout `points`, a stroke `width`, `dashed`, `tone`, `arrows`, `dimmed` and a placed `label`. Give it an `id` and use `onSelectEdge` to make it pressable. `routePath(points)` returns the same path data as the canvas for an SVG export. Where two routes cross, the earlier edge has a gap, and `routeDashes(routes)` returns the same dash patterns for the export. Set `wheel="pan"` to scroll large maps and `readableZoom` to open them at a legible size. See the [fixture](examples/gallery/DiagramFixture.tsx).
- **AgentAvatar, StatusPill, StepTimeline and ToolCall** display the run. ToolCall expands the supplied output.
- **ToastStack** expands on hover by default. Set `expandOnHover={false}` in a scrolling group to keep the next control still while the pointer moves. The button always toggles the stack.
- **PlanReview and PermissionGate** display the plan and a host request. The host owns the decision, error and busy state. Set busy while a decision is pending.
- **FileChange, CodeBlock, DiffViewer and LiveAnswer** present content. LiveAnswer disables HTML, links and remote images. DiffViewer accepts a viewport height in points.
- **ContextMeter and RunCost** display context usage and host-formatted amounts.

### Rust toolchain

Since 0.6.0 Dev UI uses the NSH Design controls that run in Rust. Dev UI 0.10 uses NSH Design 0.8 and needs NSH 0.12. Dev UI 0.9.0 is the last release for NSH 0.11, 0.8.0 is the last release for NSH 0.10, and 0.6.0 is the last release for NSH 0.9. Every app that uses Dev UI compiles them, including an app written only in TSX.

- Install `cargo` and `rustc` 1.97 or later, the minimum for the NSH 0.12 crates, for `nsh check`, `nsh test`, `nsh build` and `nsh package`.
- On Linux, also install `clang`, `libclang-dev` and `pkg-config`. The `linux` and `web` targets need [more packages](https://github.com/aimpact-inc/nsh-design/tree/v0.8.0#packaging-and-toolchain-040).
- The first build compiles the native workspace. Cache `~/.nsh/builds` and `~/.nsh/target` in CI, as [this repository](.github/workflows/ci.yml) does. `~/.nsh/target` holds the compiled dependencies.
- The controls ship in the host binary. An app that delivers `.nshpkg` updates needs a new host build to move to 0.10.0.

Dev UI 0.5.0 with NSH Design 0.3 needs no Rust toolchain.

### Drawing and accessibility

Workflow and Whiteboard draw the grid, links and ink on Canvas, with named NSH controls for the nodes and tools. All layers share the same viewport. Fit accounts for frames and ink as well as nodes. Use `onViewportChange` to remember the camera and pass that viewport back as `fitKey` to restore it.

LineChart uses one scale for lines, tick labels and sample selection. NSH handles device pixel scaling. Missing or nonfinite samples leave gaps. Tap or hover to inspect a point, or pass `navigate` labels for focusable previous and next controls. The point readout and legend are native text.

## Optional nsh-gen-ui integration

The [catalog example](examples/catalog) pins nsh-gen-ui v0.10.0. Run `nsh check`, `nsh test` and `nsh build` from that directory. Enable `resolveJsonModule` in the consuming tsconfig.

```tsx
import { HybridCatalogRegistry } from "nsh-gen-ui";
import { DEV_CATALOG_ID, devCatalog } from "dev-ui/catalog";

const registry = new HybridCatalogRegistry()
  .registerLeafCatalog(devCatalog({ sampleLabel: "AI code sample" }));
// Surfaces name this catalog with DEV_CATALOG_ID.
```

The [A2UI v1.0 catalog](src/catalog.json) holds three passive components. The model supplies only their content.

| Component | Shows | Limits |
| --- | --- | --- |
| CodeSample | Literal source code that never runs | Up to 65,536 characters of code and a language name of up to 64 |
| MetricCards | Up to 8 figures, each with a value, an optional change and direction, and a 48-point trend line from 2 to 64 samples | Each figure has its own ID |
| StructuredDetails | A title and up to 12 sections that fold, each with up to 32 rows of a value and up to 8 tags | IDs differ within each list |

The host localizes the fixed copy through `DevCatalogOptions` (`sampleLabel`). Keep approvals, tool execution, billing and task state in the host. Pass an optional host-owned `copy` handler in `devCatalog({ sampleLabel, copy })` to add a copy button to CodeSample without exposing actions to the model. The catalog takes no callbacks, actions or inputs from the model. No component shows a verified mark, because the figures arrive as display text. A reader can fold sections, and the folding lasts for one mount.

Each renderer checks its props against the catalog schema and the rules between fields before it renders. A block that fails, such as one with a single trend sample, a repeated ID or an unknown prop, shows the failure notice or your `renderFallback` without affecting sibling surfaces. Validate model output in the host with gen-ui-host as well, so the model can correct it before it reaches the screen. The core dev-ui import works without nsh-gen-ui.

## License

Apache-2.0. The [MIT-licensed](docs/DesignMe-LICENSE.txt) library and templates in [DesignMe](https://github.com/bydesignme/designme-dev) inspired the interaction design. The components here use NSH APIs.
