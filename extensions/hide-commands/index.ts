import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { AutocompleteProvider } from "@earendil-works/pi-tui";

function loadHiddenCommands(): Set<string> {
  const path = join(getAgentDir(), "hide-commands.json");
  let contents: string;
  try {
    contents = readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Set();
    throw error;
  }
  const config: unknown = JSON.parse(contents);
  if (!config || typeof config !== "object" || !Array.isArray((config as { commands?: unknown }).commands)) {
    throw new Error("commands must be an array of exact command names");
  }
  const commands = (config as { commands: unknown[] }).commands;
  if (!commands.every((name) => typeof name === "string" && /^\/?[^\s/]+$/.test(name))) {
    throw new Error("each command must be a non-empty name without spaces");
  }
  return new Set((commands as string[]).map((name) => name.replace(/^\//, "")));
}

function filterProvider(current: AutocompleteProvider, hidden: Set<string>): AutocompleteProvider {
  return {
    // Pi 1.8.0 は最後の provider に集約したトリガーを書き戻すため、getter にしない。
    triggerCharacters: current.triggerCharacters,
    async getSuggestions(lines, row, col, options) {
      const result = await current.getSuggestions(lines, row, col, options);
      const input = (lines[row] ?? "").slice(0, col).trimStart();
      // 強制ファイル補完や引数補完はコマンド一覧ではないため変更しない。
      if (!result || options.force || !/^\/[^\s/]*$/.test(input)) return result;
      const items = result.items.filter((item) => !hidden.has(item.value));
      return items.length ? { ...result, items } : null;
    },
    applyCompletion(...args) { return current.applyCompletion(...args); },
    shouldTriggerFileCompletion(...args) { return current.shouldTriggerFileCompletion?.(...args) ?? true; },
  };
}

export default function (pi: ExtensionAPI): void {
  let installed = false;
  pi.on("session_start", (_event, ctx) => {
    if (!ctx.hasUI || installed) return;
    try {
      const hidden = loadHiddenCommands();
      if (hidden.size) ctx.ui.addAutocompleteProvider((current) => filterProvider(current, hidden));
      installed = true;
    } catch (error) {
      ctx.ui.notify(`hide-commands: ${error instanceof Error ? error.message : String(error)}`, "warning");
    }
  });
}
