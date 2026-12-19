export async function mcpCall(settings, method, args = []) {
  const { mcpUrl, mcpToken } = settings;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (mcpToken) {
    headers.Authorization = `Bearer ${mcpToken}`;
  }

  const resp = await fetch(mcpUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name: "call", arguments: { method, args } },
    }),
  });

  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  const data = await resp.json();
  if (data.error) {
    throw new Error(data.error.message || JSON.stringify(data.error));
  }

  const text = (data.result?.content || []).map((c) => c.text || "").join("\n");
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
