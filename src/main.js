import { createRouter } from "./router.js";
import { connectionLabel, loadSettings, notify, saveSettings, showToast, store, subscribe } from "./state.js";
import { mcpCall } from "./services/mcp.js";
import { ensureAndLoadOverride, fetchPolicies, saveRulesOverride } from "./services/override.js";
import { extractRootDomain, isIpAddress, matchesHost } from "./utils/domain.js";
import { createAddView } from "./views/add-view.js";
import { createRulesView } from "./views/rules-view.js";
import { createSettingsView } from "./views/settings-view.js";

const connStatusEl = document.getElementById("connStatus");
const navRuleCountEl = document.getElementById("navRuleCount");
const navButtons = [...document.querySelectorAll("[data-route]")];

function updateShell(activeRoute) {
  connStatusEl.className = "conn-dot" + (store.connected ? " ok" : " err");
  connStatusEl.title = connectionLabel();
  navRuleCountEl.textContent = String(store.rules.length);

  if (activeRoute) {
    for (const btn of navButtons) {
      btn.classList.toggle("active", btn.dataset.route === activeRoute);
    }
  }
}

async function detectActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) return;
    const url = new URL(tab.url);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    store.currentHost = url.hostname;
    store.currentRoot = extractRootDomain(url.hostname);
    store.ruleMode = isIpAddress(url.hostname) ? "DOMAIN" : "DOMAIN-SUFFIX";
  } catch {
    // Ignore non-web tabs
  }
}

async function connect({ silent = false } = {}) {
  store.busy = true;
  notify();
  try {
    const ver = await mcpCall(store.settings, "mihomoVersion");
    store.connected = true;
    store.coreVersion = ver?.version ? ver.version.replace(/^alpha-/, "") : "";

    const [{ overrideId, rules }, { groups, nodes }] = await Promise.all([
      ensureAndLoadOverride(store.settings),
      fetchPolicies(store.settings),
    ]);

    store.groups = groups;
    store.nodes = nodes;
    store.overrideId = overrideId;
    store.rules = rules;

    const matched = rules.find((r) => matchesHost(r, store.currentHost));
    if (matched) {
      store.selectedPolicy = matched.policy;
    } else if (
      !store.selectedPolicy ||
      (store.selectedPolicy !== "DIRECT" &&
        store.selectedPolicy !== "REJECT" &&
        !groups.some((g) => g.name === store.selectedPolicy) &&
        !nodes.some((n) => n.name === store.selectedPolicy))
    ) {
      store.selectedPolicy = groups[0]?.name || "DIRECT";
    }

    store.busy = false;
    notify();
    return true;
  } catch (err) {
    store.connected = false;
    store.coreVersion = "";
    store.busy = false;
    notify();
    if (!silent) showToast(`连接失败：${err.message}`);
    return false;
  }
}

async function persistRules(nextRules, okMessage) {
  store.busy = true;
  notify();
  try {
    await saveRulesOverride(store.settings, store.overrideId, nextRules);
    store.rules = nextRules;
    store.busy = false;
    notify();
    showToast(okMessage);
  } catch (err) {
    store.busy = false;
    notify();
    showToast(`失败：${err.message}`);
  }
}

async function switchToJs() {
  if (store.settings.overrideFormat === "js") return true;
  await saveSettings({ ...store.settings, overrideFormat: "js" });
  const ok = await connect();
  if (ok) showToast("已切换 JS 覆写");
  return ok;
}

const actions = { connect, persistRules, switchToJs };

const router = createRouter({
  root: document.getElementById("viewRoot"),
  routes: {
    add: createAddView(actions),
    rules: createRulesView(actions),
    settings: createSettingsView(actions),
  },
  onChange: updateShell,
});

for (const btn of navButtons) {
  btn.addEventListener("click", () => router.navigate(btn.dataset.route));
}

subscribe(() => updateShell(router.current()));

async function bootstrap() {
  await Promise.all([loadSettings(), detectActiveTab()]);
  const hasToken = Boolean(store.settings.mcpToken);
  if (!hasToken) {
    window.history.replaceState(null, "", "#/settings");
  }
  router.start();
  await connect({ silent: !hasToken });
}

bootstrap();
