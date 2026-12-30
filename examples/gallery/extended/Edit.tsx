import { Canvas, cleanup, Clipboard, signal, View } from "nsh";
import { createRichEditor, redo, selectAll, StarterKit, toggleMark, undo } from "nsh/base";
import { DevText as Text, Icon } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

const labels = {previous: t("Previous slide"), next: t("Next slide"), keep: t("Keep"), remove: t("Unkeep"), retry: t("Try again"), empty: t("No variants")};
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
  const editor = createRichEditor({extensions: [StarterKit], format: "markdown", content: t("Review notes")});
  const preview = signal("");
  cleanup(() => editor.dispose());
  return (
    <View class="gap-2">
      <E.RichTextEditor editor={editor} label={t("Note editor")} tools={[
        {id: "all", label: t("Select all text"), icon: "text-select", command: selectAll()},
        {id: "bold", label: t("Bold"), icon: "bold", mark: "bold", command: toggleMark("bold")},
        {id: "italic", label: t("Italic"), icon: "italic", mark: "italic", command: toggleMark("italic")},
        {id: "strike", label: t("Strike"), icon: "strikethrough", mark: "strike", command: toggleMark("strike")},
        {id: "undo", label: t("Undo formatting"), icon: "undo-2", command: undo()},
        {id: "redo", label: t("Redo formatting"), icon: "redo-2", command: redo()},
      ]} actions={[{id: "md", label: t("Show Markdown"), icon: "file-text", run: () => preview.set(editor.getMarkdown())}]} />
      <If when={preview()}><Text class="font-mono text-sm text-foreground">{preview()}</Text></If>
    </View>
  );
}

export function EditSamples() {
  const draft = signal<E.Draft>({subject: t("Preview notes"), body: t("The new layout is ready."), delivery: "now"});
  const sent = signal("");
  const proposal = signal("quick");
  const decision = signal("");
  const text = signal([t("We are going to review the new board."), t("Please check every label.")]);
  const params = signal({radius: 12, size: 18});
  const slide = signal(0);
  const saved = signal<string[]>([]);
  const request = signal<E.GenerationRequest>({prompt: t("Layered hills at dawn"), shape: "wide", styles: [],
    model: "local", count: 2, references: []});
  const slides: E.Slide[] = [
    {id: "sunset", label: t("Dusk"), detail: t("Warm clay"), content: <Cover warm />},
    {id: "dawn", label: t("Dawn"), detail: t("Cool blue"), content: <Cover warm={false} />},
  ];
  const images = signal<E.Slide[]>([]);
  let id = 0;
  return (
    <View class="gap-4">
      <Sample title="CodeViewer">
        <E.CodeViewer files={[
          {id: "preview", label: "preview.ts", lines: [
            {code: "export function preview() {"}, {code: "  return 25;", changed: true, note: t("Show the first page")}, {code: "}"},
          ]},
          {id: "config", label: "config.ts", lines: [{code: "export const limit = 25;"}]},
        ]} lineLabel={t("Line")} unchanged={t("Unchanged")} copy={{label: t("Copy file"), copied: t("Copied"),
          async run(value) { if (await Clipboard.writeText(value) === "failed") throw new Error(t("Clipboard unavailable")); }}} />
      </Sample>
      <Sample title="DraftReview">
        <E.DraftReview title={t("Review draft")} to={["ada@example.org"]} value={draft()} onChange={draft.set}
          labels={{subject: t("Subject"), body: t("Content")}} delivery={[{id: "now", label: t("Now")}, {id: "later", label: t("Tomorrow")}]}
          attachments={[{id: "a", label: "notes.md", detail: "1 KB"}]} warning={t("This is a local preview.")}
          send={{id: "send", label: t("Simulate send"), variant: "primary", run: () => sent.set(draft().delivery === "now" ? t("Sent locally") : t("Scheduled locally"))}}
          sent={sent() ? {label: sent(), undo: {id: "undo", label: t("Undo send"), run: () => sent.set("")}} : undefined} />
      </Sample>
      <Sample title="ProposalCard">
        <E.ProposalCard title={t("Switch review mode")} from={t("Current mode · Manual")} value={proposal()} onChange={proposal.set}
          options={[{id: "quick", label: t("Quick"), detail: t("Only changed lines"), confidence: "82%"},
            {id: "full", label: t("Full"), detail: t("Read all files"), confidence: "96%"}]}
          accept={{id: "accept", label: t("Accept mode"), variant: "primary", run: () => decision.set(lang === "zh" ? "已采用" + (proposal() === "quick" ? t("Quick") : t("Full")) : "Accepted " + proposal())}}
          dismiss={{id: "dismiss", label: t("Dismiss"), run: () => decision.set(t("Dismissed"))}}
          decision={decision() ? {label: decision(), undo: {id: "undo", label: t("Undo choice"), run: () => decision.set("")}} : undefined} />
      </Sample>
      <Sample title="RewriteToolbar">
        <E.RewriteToolbar sentences={text()} onChange={text.set} labels={{accept: t("Keep edit"), reject: t("Discard edit"), undo: t("Undo edit")}}
          actions={[{id: "short", label: t("Shorten"), icon: "wand-sparkles", rewrite: value => lang === "zh" ? value.replace("我们接下来要审阅", "审阅").replace("请检查", "检查")
              : value.replace("We are going to review", "Review").replace("Please check", "Check")},
            {id: "upper", label: lang === "zh" ? "标记待办" : "Uppercase", icon: "type",
              rewrite: value => lang === "zh" ? "待办：" + value : value.toUpperCase()}]} />
      </Sample>
      <Sample title="RichTextEditor"><EditorSample /></Sample>
      <Sample title="DesignTuner">
        <E.DesignTuner title={t("Button preview")} params={[
          {id: "radius", label: t("Corner radius"), min: 0, max: 22, unit: " px"},
          {id: "size", label: t("Icon size"), min: 12, max: 28, unit: " px"},
        ]} values={params()} onChange={v => params.set({radius: v.radius!, size: v.size!})}
          preview={<View class="self-start flex-row items-center gap-2 bg-primary px-4 py-3" style={{borderRadius: params().radius}}>
            <Icon name="workflow" class="text-primary-foreground" size={params().size} />
            <Text class="text-sm font-medium text-primary-foreground">{t("Workflow")}</Text>
          </View>}
          tune={{id: "tune", label: t("Try larger icons"), run: () => params.set({radius: 8, size: 24})}} />
      </Sample>
      <Sample title="Carousel">
        <E.Carousel label={t("Cover options")} labels={labels} slides={slides} index={slide()} onIndex={slide.set}
          keep={{ids: saved(), onChange: saved.set}} />
      </Sample>
      <Sample title="ImageGeneration">
        <E.ImageGeneration title={t("Local cover variations")} labels={{...labels, prompt: t("Describe a cover"), gallery: t("Sample illustrations"),
          generate: t("Build variants"), vary: t("Vary"), count: t("Variations"), keep: t("Use as reference"), remove: t("Remove reference")}}
          styles={[{id: "sun", label: t("Warm"), icon: "sun"}, {id: "cool", label: t("Cool"), icon: "moon"}]}
          shapes={[{id: "wide", label: t("Wide")}, {id: "square", label: t("Square")}]}
          models={[{id: "local", label: t("Local sample")}]} value={request()} onChange={request.set} images={images()}
          onGenerate={req => {
            const batch = ++id;
            const fresh = Array.from({length: req.count}, (_, i) => ({
              id: batch + "-" + i, label: req.prompt + " · " + batch + "." + (i + 1),
              detail: lang === "zh" ? (req.shape === "square" ? t("Square") : t("Wide")) + " · " + req.references.length + " 张参考图"
                : req.shape + " · " + req.references.length + " references",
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
