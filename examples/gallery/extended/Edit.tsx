import { Canvas, cleanup, Clipboard, signal, View } from "nsh";
import { createRichEditor, redo, selectAll, StarterKit, toggleMark, undo } from "nsh/base";
import { DevText as Text, Icon } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

const labels = {previous: "Previous slide", next: "Next slide", keep: "Keep", remove: "Unkeep", retry: "Try again", empty: "No variants"};
function Cover(p: {warm: boolean}) {
  return (
    <Canvas class="flex-1" draw={(c, {width, height}) => {
      c.fillStyle = p.warm ? "#fff1da" : "#dfe9fe"; c.fillRect(0, 0, width, height);
      c.fillStyle = p.warm ? "#f58c52" : "#ffffff"; c.beginPath();
      c.arc(width * 0.65, height * 0.4, height * 0.24, 0, Math.PI * 2); c.fill();
      const colors = p.warm ? ["#eeaf71", "#be5f4b", "#643249"] : ["#9ea9ee", "#6d79bc", "#354379"];
      colors.forEach((color, i) => {
        c.fillStyle = color;
        c.beginPath(); c.moveTo(0, height);
        for (let x = 0; x <= 80; x++) c.lineTo(x / 80 * width,
          height * (0.52 + i * 0.15 + 0.12 * Math.sin(x * 0.08 + 2 * i)));
        c.lineTo(width, height); c.closePath(); c.fill();
      });
    }} />
  );
}

function EditorSample() {
  const editor = createRichEditor({extensions: [StarterKit], format: "markdown", content: "Review notes"});
  const preview = signal("");
  cleanup(() => editor.dispose());
  return (
    <View class="gap-2">
      <E.RichTextEditor editor={editor} label="Note editor" tools={[
        {id: "all", label: "Select all text", icon: "text-select", command: selectAll()},
        {id: "bold", label: "Bold", icon: "bold", mark: "bold", command: toggleMark("bold")},
        {id: "italic", label: "Italic", icon: "italic", mark: "italic", command: toggleMark("italic")},
        {id: "strike", label: "Strike", icon: "strikethrough", mark: "strike", command: toggleMark("strike")},
        {id: "undo", label: "Undo formatting", icon: "undo-2", command: undo()},
        {id: "redo", label: "Redo formatting", icon: "redo-2", command: redo()},
      ]} actions={[{id: "md", label: "Show Markdown", icon: "file-text", run: () => preview.set(editor.getMarkdown())}]} />
      <If when={preview()}><Text class="font-mono text-sm text-foreground">{preview()}</Text></If>
    </View>
  );
}

export function EditSamples() {
  const draft = signal<E.Draft>({subject: "Preview notes", body: "The new layout is ready.", delivery: "now"});
  const sent = signal("");
  const proposal = signal("quick");
  const decision = signal("");
  const text = signal(["We are going to review the new board.", "Please check every label."]);
  const params = signal({radius: 12, size: 18});
  const slide = signal(0);
  const saved = signal<string[]>([]);
  const request = signal<E.GenerationRequest>({prompt: "Layered hills at dawn", shape: "wide", styles: [],
    model: "local", count: 2, references: []});
  const slides: E.Slide[] = [
    {id: "sunset", label: "Dusk", detail: "Warm clay", content: <Cover warm />},
    {id: "dawn", label: "Dawn", detail: "Cool blue", content: <Cover warm={false} />},
  ];
  const images = signal<E.Slide[]>([]);
  let id = 0;
  return (
    <View class="gap-4">
      <Sample title="CodeViewer">
        <E.CodeViewer files={[
          {id: "preview", label: "preview.ts", lines: [
            {code: "export function preview() {"}, {code: "  return 25;", changed: true, note: "Show the first page"}, {code: "}"},
          ]},
          {id: "config", label: "config.ts", lines: [{code: "export const limit = 25;"}]},
        ]} lineLabel="Line" unchanged="Unchanged" copy={{label: "Copy file", copied: "Copied",
          async run(value) { if (await Clipboard.writeText(value) === "failed") throw new Error("Clipboard unavailable"); }}} />
      </Sample>
      <Sample title="DraftReview">
        <E.DraftReview title="Review draft" to={["ada@example.org"]} value={draft()} onChange={draft.set}
          labels={{subject: "Subject", body: "Content"}} delivery={[{id: "now", label: "Now"}, {id: "later", label: "Tomorrow"}]}
          attachments={[{id: "a", label: "notes.md", detail: "1 KB"}]} warning="This is a local preview."
          send={{id: "send", label: "Simulate send", variant: "primary", run: () => sent.set(draft().delivery === "now" ? "Sent locally" : "Scheduled locally")}}
          sent={sent() ? {label: sent(), undo: {id: "undo", label: "Undo send", run: () => sent.set("")}} : undefined} />
      </Sample>
      <Sample title="ProposalCard">
        <E.ProposalCard title="Switch review mode" from="Current mode · Manual" value={proposal()} onChange={proposal.set}
          options={[{id: "quick", label: "Quick", detail: "Only changed lines", confidence: "82%"},
            {id: "full", label: "Full", detail: "Read all files", confidence: "96%"}]}
          accept={{id: "accept", label: "Accept mode", variant: "primary", run: () => decision.set("Accepted " + proposal())}}
          dismiss={{id: "dismiss", label: "Dismiss", run: () => decision.set("Dismissed")}}
          decision={decision() ? {label: decision(), undo: {id: "undo", label: "Undo choice", run: () => decision.set("")}} : undefined} />
      </Sample>
      <Sample title="RewriteToolbar">
        <E.RewriteToolbar sentences={text()} onChange={text.set} labels={{accept: "Keep edit", reject: "Discard edit", undo: "Undo edit"}}
          actions={[{id: "short", label: "Shorten", icon: "wand-sparkles", rewrite: value => value.replace("We are going to review", "Review").replace("Please check", "Check")},
            {id: "upper", label: "Uppercase", icon: "type", rewrite: value => value.toUpperCase()}]} />
      </Sample>
      <Sample title="RichTextEditor"><EditorSample /></Sample>
      <Sample title="DesignTuner">
        <E.DesignTuner title="Button preview" params={[
          {id: "radius", label: "Corner radius", min: 0, max: 22, unit: " px"},
          {id: "size", label: "Icon size", min: 12, max: 28, unit: " px"},
        ]} values={params()} onChange={v => params.set({radius: v.radius!, size: v.size!})}
          preview={<View class="self-start flex-row items-center gap-2 bg-primary px-4 py-3" style={{borderRadius: params().radius}}>
            <Icon name="workflow" class="text-primary-foreground" size={params().size} />
            <Text class="text-sm font-medium text-primary-foreground">Workflow</Text>
          </View>}
          tune={{id: "tune", label: "Try larger icons", run: () => params.set({radius: 8, size: 24})}} />
      </Sample>
      <Sample title="Carousel">
        <E.Carousel label="Cover options" labels={labels} slides={slides} index={slide()} onIndex={slide.set}
          keep={{ids: saved(), onChange: saved.set}} />
      </Sample>
      <Sample title="ImageGeneration">
        <E.ImageGeneration title="Local cover variations" labels={{...labels, prompt: "Describe a cover", gallery: "Sample illustrations",
          generate: "Build variants", vary: "Vary", count: "Variations", keep: "Use as reference", remove: "Remove reference"}}
          styles={[{id: "sun", label: "Warm", icon: "sun"}, {id: "cool", label: "Cool", icon: "moon"}]}
          shapes={[{id: "wide", label: "Wide"}, {id: "square", label: "Square"}]}
          models={[{id: "local", label: "Local sample"}]} value={request()} onChange={request.set} images={images()}
          onGenerate={req => {
            const batch = ++id;
            const fresh = Array.from({length: req.count}, (_, i) => ({
              id: batch + "-" + i, label: req.prompt + " · " + batch + "." + (i + 1),
              detail: req.shape + " · " + req.references.length + " references",
              content: <View class="flex-1 items-center"><View class="h-full" style={{width: req.shape === "square" ? 200 : "100%"}}>
                <Cover warm={req.styles.includes("sun") || (!req.styles.includes("cool") && (i + batch) % 2 === 1)} />
              </View></View>,
            }));
            images.set([...fresh, ...images()]);
          }} />
      </Sample>
    </View>
  );
}
