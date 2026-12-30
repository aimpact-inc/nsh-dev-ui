import type { Group } from "./inventory.ts";

/** Chinese for the group tabs of a narrow screen, which show ids in English. */
export const zhTabs: Record<Group["id"], string> = {
  Chat: "对话", Runs: "运行", Tools: "工具", Data: "数据", Team: "团队",
  Controls: "控件", Pickers: "选择器", Charts: "图表", Work: "工作区", Account: "账户", Edit: "创作", Agent: "智能体",
  Canvas: "画布",
};
