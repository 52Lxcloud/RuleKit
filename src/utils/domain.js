const MULTI_PART_TLDS = new Set([
  "com.cn", "net.cn", "org.cn", "gov.cn", "edu.cn", "ac.cn",
  "com.hk", "org.hk", "edu.hk", "gov.hk", "net.hk",
  "com.tw", "org.tw", "edu.tw", "gov.tw", "net.tw",
  "co.uk", "org.uk", "ac.uk", "gov.uk",
  "co.jp", "ne.jp", "or.jp", "go.jp", "ac.jp",
  "com.au", "net.au", "org.au", "com.sg", "com.my", "co.kr",
]);

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isIpAddress(host) {
  const clean = String(host || "").split("/")[0];
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(clean) || clean.includes(":");
}

export function normalizeDomainInput(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split(":")[0];
}

export function extractRootDomain(host) {
  if (!host || isIpAddress(host) || !host.includes(".")) return host || "";
  const parts = host.toLowerCase().split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const last2 = parts.slice(-2).join(".");
  if (MULTI_PART_TLDS.has(last2)) {
    return parts.slice(-3).join(".");
  }
  return last2;
}

export function matchesHost(rule, host) {
  const h = String(host || "").toLowerCase();
  if (!h || !rule?.value) return false;
  const v = rule.value.toLowerCase();
  if (rule.type === "DOMAIN") return h === v;
  if (rule.type === "DOMAIN-SUFFIX") return h === v || h.endsWith("." + v);
  if (rule.type === "IP-CIDR" || rule.type === "IP-CIDR6") return h === v.split("/")[0];
  return false;
}

export function formatRuleType(type) {
  if (type === "DOMAIN-SUFFIX") return "后缀";
  if (type === "DOMAIN") return "精确";
  if (type === "IP-CIDR" || type === "IP-CIDR6") return "IP";
  return type;
}
