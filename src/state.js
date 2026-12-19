export const DEFAULT_SETTINGS = {
  mcpUrl: "http://127.0.0.1:28765/mcp",
  mcpToken: "",
  overrideName: "Browser Rules",
  overrideFormat: "js", // "js" | "yaml"
};

const listeners = new Set();

export const store = {
  settings: { ...DEFAULT_SETTINGS },
  connected: false,
  coreVersion: "",
  overrideId: null,
  currentHost: "",
  currentRoot: "",
  ruleMode: "DOMAIN-SUFFIX",
  selectedPolicy: "DIRECT",
  groups: [],
  nodes: [],
  rules: [],
  searchQuery: "",
  busy: false,
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  for (const fn of listeners) fn(store);
}

export async function loadSettings() {
  const saved = await chrome.storage.local.get(DEFAULT_SETTINGS);
  store.settings = {
    mcpUrl: saved.mcpUrl || DEFAULT_SETTINGS.mcpUrl,
    mcpToken: saved.mcpToken || "",
    overrideName: saved.overrideName || DEFAULT_SETTINGS.overrideName,
    overrideFormat: saved.overrideFormat === "yaml" ? "yaml" : "js",
  };
}

export async function saveSettings(next) {
  store.settings = {
    mcpUrl: (next.mcpUrl || DEFAULT_SETTINGS.mcpUrl).trim(),
    mcpToken: (next.mcpToken || "").trim(),
    overrideName: (next.overrideName || DEFAULT_SETTINGS.overrideName).trim(),
    overrideFormat: next.overrideFormat === "yaml" ? "yaml" : "js",
  };
  await chrome.storage.local.set(store.settings);
  notify();
}

export function connectionLabel() {
  return store.connected ? (store.coreVersion || "已连接") : "未连接";
}

export function classifyPolicy(name) {
  if (name === "DIRECT") return { cat: "builtin", label: "直连" };
  if (name === "REJECT" || name === "REJECT-DROP") return { cat: "builtin", label: "拦截" };
  if (store.groups.some((g) => g.name === name)) return { cat: "group", label: "策略组" };
  return { cat: "node", label: "单节点" };
}

let toastTimer = null;
export function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add("hidden");
  }, 2000);
}
