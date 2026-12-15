import { expect, open, test } from "nsh/test";

async function team() {
  const app = await open("./App.tsx", {platform: "macos", width: 1100, height: 4700, clock: {}});
  await app.press("id:library");
  await app.press("id:group-Team");
  return app;
}

test("scope a search with @, open a result and restore recent searches", async () => {
  const app = await team();
  await app.type("Find a review", "@fi");
  await app.press("@Files");
  await app.type("Find a review", "review");
  await app.submit("Find a review");
  expect(app.shows("text:Searching files for review")).toBe(true);
  expect(app.shows("Last review")).toBe(false);
  await app.press("Review notes.md");
  expect(app.shows("text:Opened Review notes.md")).toBe(true);
  await app.press("Clear query");
  await app.press("id:sample-SearchInput >> Files");
  await app.press("Last review");
  expect(app.shows("text:Searching team for Last review")).toBe(true);
});

test("keep the selected visibility through drafting and enforce field limits", async () => {
  const app = await team();
  await app.press("Only me");
  await app.press("Draft");
  await app.press("Create");
  expect(app.shows("text:Created Review assistant · Private")).toBe(true);
  await app.clear("Project notes");
  await app.type("Project notes", "f".repeat(110));
  expect(app.shows("text:100 / 100")).toBe(true);
  expect(app.value("Project notes")).toBe("f".repeat(100));
});

test("complete a mention with enter, reply, agree, resolve and reopen a thread", async () => {
  const app = await team();
  await app.type("Leave a comment", "@al");
  await app.submit("Leave a comment");
  await app.type("Leave a comment", "Ready?");
  await app.press("Post");
  expect(app.shows("text:@Alex Ready?")).toBe(true);
  await app.press("Agree");
  expect(app.shows("Undo agreement")).toBe(true);
  await app.type("Leave a comment", "Yes");
  await app.press("Post");
  await app.press("Resolve");
  expect(app.shows("Leave a comment")).toBe(false);
  await app.press("Reopen");
  expect(app.shows("text:Yes")).toBe(true);
  expect(app.enabled("Post")).toBe(false);
});

test("mark individual notifications, filter by unread and reach the empty state", async () => {
  const app = await team();
  await app.press("Mark read >> nth=0");
  await app.press("Mark unread");
  await app.press("Unread · 2");
  await app.press("Review ready");
  expect(app.shows("Review ready")).toBe(false);
  expect(app.shows("Unread · 1")).toBe(true);
  await app.press("Mark all read");
  expect(app.shows("text:All caught up")).toBe(true);
  expect(app.enabled("Mark all read")).toBe(false);
});

test("switch workspaces from the profile, choose a color scheme and view shortcuts", async () => {
  const app = await team();
  await app.press("id:sample-ProfileMenu >> Ada");
  expect(app.shows("text:ada@example.org")).toBe(true);
  await app.press("role:radio[Dark]");
  expect(app.accessibility("id:theme")?.label).toBe("Light");
  await app.press("Keyboard shortcuts");
  expect(app.shows("text:Ctrl K")).toBe(true);
  await app.press("role:button[Personal]");
  await app.clock!.runFor(300);
  expect(app.shows("text:ada@example.org")).toBe(false);
  await app.press("Last review");
  expect(app.shows("text:Searching solo for Last review")).toBe(true);
});

test("dismiss the banner, show a keyboard hint and use the native context menu", async () => {
  const app = await team();
  await app.press("Hide banner");
  expect(app.shows("Show banner")).toBe(true);
  await app.hover("Commands");
  await app.clock!.runFor(600);
  expect(app.shows("text:Show commands")).toBe(true);
  await app.rightClick("text:Right-click or hold for actions");
  expect(app.enabled("Archive")).toBe(false);
  await app.press("Ask agent");
  await app.press("Summarize");
  expect(app.shows("text:summarize")).toBe(true);
});

test("open the narrow context menu and use the same disabled item and nested action", async () => {
  const size = {width: 390, height: 844, clock: {}};
  let touch = true;
  const app = await open("./App.tsx", {...size, platform: "ios"}).catch(error => {
    // A real desktop target cannot impersonate iOS. Exercise its compact context menu.
    if (error.code !== "ERR_NSH_TEST_UNSUPPORTED") throw error;
    touch = false;
    return open("./App.tsx", size);
  });
  await app.press("id:library");
  await app.type("id:find-component", "ContextMenu");
  await app.press("id:pick-ContextMenu");
  const target = "text:Right-click or hold for actions";
  if (touch) await app.longPress(target);
  else await app.rightClick(target);
  await app.clock!.runFor(750);
  expect(app.enabled("Archive")).toBe(false);
  await app.press("Ask agent");
  await app.clock!.runFor(400);
  await app.press("Summarize");
  await app.clock!.runFor(400);
  expect(app.shows("text:summarize")).toBe(true);
});
