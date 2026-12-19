import { mcpCall } from "./mcp.js";
import { escapeRegex } from "../utils/domain.js";

export const BUILTIN_POLICIES = [
  { name: "DIRECT", sub: "直连" },
  { name: "REJECT", sub: "拦截" },
];

const RESERVED_NAMES = new Set([
  "DIRECT", "REJECT", "REJECT-DROP", "PASS", "PASS-RULE", "COMPATIBLE", "GLOBAL",
]);

const GROUP_PROXY_TYPES = new Set([
  "Selector", "URLTest", "Fallback", "LoadBalance", "Smart", "Relay",
  "Direct", "Reject", "RejectDrop", "Compatible", "Pass",
]);

function parseYamlRules(yamlText) {
  const rules = [];
  if (!yamlText || typeof yamlText !== "string") return rules;
  for (const rawLine of yamlText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("- ")) continue;
    const item = line.slice(2).trim().replace(/^['"]|['"]$/g, "");
    const parts = item.split(",").map((p) => p.trim());
    if (parts.length >= 3) {
      rules.push({ type: parts[0], value: parts[1], policy: parts[2], extra: parts.slice(3) });
    }
  }
  return rules;
}

function buildYamlOverride(rules) {
  if (!rules.length) {
    return "# Managed by RuleKit\n+rules: []\n";
  }
  const lines = rules.map((r) => {
    const tail = r.extra && r.extra.length ? `,${r.extra.join(",")}` : "";
    return `  - ${r.type},${r.value},${r.policy}${tail}`;
  });
  return `# Managed by RuleKit\n+rules:\n${lines.join("\n")}\n`;
}

function parseJsRules(jsText) {
  if (!jsText || typeof jsText !== "string") return [];
  const m = jsText.match(/const\s+BROWSER_RULES\s*=\s*(\[[\s\S]*?\]);/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[1]);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((r) => r && r.type && r.value && r.policy)
      .map((r) => ({
        type: String(r.type),
        value: String(r.value),
        policy: String(r.policy),
        extra: Array.isArray(r.extra) ? r.extra.map(String) : [],
      }));
  } catch {
    return [];
  }
}

function buildJsOverride(rules) {
  const serialized = JSON.stringify(rules, null, 2);
  return `// Managed by RuleKit
const BROWSER_RULES = ${serialized};

function main(config) {
  if (!config || !BROWSER_RULES.length) return config;
  const groups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  const existing = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS"]);
  for (const p of config.proxies || []) if (p && p.name) existing.add(p.name);
  for (const g of groups) if (g && g.name) existing.add(g.name);
  const providerNames = Object.keys(config["proxy-providers"] || {});
  for (const r of BROWSER_RULES) {
    if (r.policy && !existing.has(r.policy) && providerNames.length > 0) {
      const escaped = r.policy.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&");
      groups.push({
        name: r.policy,
        type: "select",
        hidden: true,
        use: providerNames,
        filter: "^" + escaped + "$"
      });
      existing.add(r.policy);
    }
  }
  config["proxy-groups"] = groups;
  const lines = BROWSER_RULES.map((r) => {
    const tail = r.extra && r.extra.length ? "," + r.extra.join(",") : "";
    return \`\${r.type},\${r.value},\${r.policy}\${tail}\`;
  });
  config.rules = [...lines, ...(Array.isArray(config.rules) ? config.rules : [])];
  return config;
}
`;
}

export async function fetchPolicies(settings) {
  const [rt, pxResp] = await Promise.all([
    mcpCall(settings, "getRuntimeConfig"),
    mcpCall(settings, "mihomoProxies"),
  ]);

  const pxMap = pxResp?.proxies || {};
  const rtGroups = rt?.["proxy-groups"] || [];
  const providerNames = Object.keys(rt?.["proxy-providers"] || {});

  // Identify groups directly defined by the user's base config (not dynamically injected by our JS override)
  const baseDirectTargets = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS"]);
  for (const p of rt?.proxies || []) {
    if (p?.name) baseDirectTargets.add(p.name);
  }

  const groups = [];
  const visibleGroupNames = new Set();
  const nonLeafHiddenGroups = new Set();

  for (const g of rtGroups) {
    if (!g?.name) continue;
    const live = pxMap[g.name];
    const isDynamicSingleNode =
      Boolean(g.hidden) &&
      g.type === "select" &&
      Array.isArray(g.use) &&
      providerNames.length > 0 &&
      g.filter === `^${escapeRegex(g.name)}$`;

    if (!isDynamicSingleNode) {
      baseDirectTargets.add(g.name);
    }

    if (!g.hidden) {
      visibleGroupNames.add(g.name);
      const now = live?.now && live.now !== "Smart - Select"
        ? live.now
        : (g.type === "smart" ? "Smart" : g.type);
      groups.push({ name: g.name, sub: now });
    } else {
      const isSameNameNodeWrapper = g.type === "select" && live?.now === g.name;
      if (!isSameNameNodeWrapper) {
        nonLeafHiddenGroups.add(g.name);
      }
    }
  }

  const nodeSet = new Set();
  const nodes = [];
  const pushNode = (name, rawType = "") => {
    if (
      !name ||
      RESERVED_NAMES.has(name) ||
      visibleGroupNames.has(name) ||
      nonLeafHiddenGroups.has(name) ||
      nodeSet.has(name)
    ) {
      return;
    }
    nodeSet.add(name);
    const sub = rawType && !GROUP_PROXY_TYPES.has(rawType) ? rawType : "";
    nodes.push({
      name,
      sub,
      providerOnly: !baseDirectTargets.has(name),
    });
  };

  for (const p of rt?.proxies || []) {
    if (p?.name) pushNode(p.name, p.type ? p.type.toUpperCase() : "");
  }
  function pushOptions(options) {
    for (const opt of options) {
      pushNode(opt, pxMap[opt]?.type || "");
    }
  }

  for (const g of groups) {
    const options = pxMap[g.name]?.all;
    if (Array.isArray(options)) pushOptions(options);
  }
  for (const [name, info] of Object.entries(pxMap)) {
    if (RESERVED_NAMES.has(name)) continue;
    if (Array.isArray(info?.all)) {
      pushOptions(info.all);
    } else if (!GROUP_PROXY_TYPES.has(info?.type || "")) {
      pushNode(name, info?.type || "");
    }
  }

  return { groups, nodes };
}

export async function ensureAndLoadOverride(settings) {
  const ext = settings.overrideFormat === "yaml" ? "yaml" : "js";
  async function findOverride() {
    const cfg = await mcpCall(settings, "getOverrideConfig");
    return (cfg?.items || []).find((i) => i.name === settings.overrideName && i.ext === ext);
  }

  let item = await findOverride();

  if (!item) {
    const content = ext === "yaml" ? buildYamlOverride([]) : buildJsOverride([]);
    await mcpCall(settings, "addOverrideItem", [{
      name: settings.overrideName,
      type: "local",
      ext,
      global: true,
      file: content,
    }]);
    item = await findOverride();
  }

  if (!item) {
    throw new Error("无法创建覆写项");
  }

  const raw = await mcpCall(settings, "getOverride", [item.id, ext]);
  const rules = ext === "yaml" ? parseYamlRules(raw) : parseJsRules(raw);
  return { overrideId: item.id, rules };
}

export async function saveRulesOverride(settings, overrideId, rules) {
  const ext = settings.overrideFormat === "yaml" ? "yaml" : "js";
  const content = ext === "yaml" ? buildYamlOverride(rules) : buildJsOverride(rules);
  await mcpCall(settings, "setOverride", [overrideId, ext, content]);
  await mcpCall(settings, "mihomoHotReloadConfig");
}
