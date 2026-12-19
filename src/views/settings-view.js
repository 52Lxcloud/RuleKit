import { DEFAULT_SETTINGS, saveSettings, showToast, store } from "../state.js";
import { ICONS } from "../utils/icons.js";
import { createScrollArea } from "../components/scrollbar.js";

export function createSettingsView(actions) {
  return {
    mount(root, { navigate }) {
      const wrap = document.createElement("section");
      wrap.className = "view-settings";

      const inner = document.createElement("div");
      inner.className = "settings-inner";
      inner.innerHTML = `
        <div class="field">
          <label class="label" for="setMcpUrl">MCP 地址</label>
          <input id="setMcpUrl" class="input input-mono" type="text" placeholder="${DEFAULT_SETTINGS.mcpUrl}" autocomplete="off" />
        </div>

        <div class="field">
          <label class="label" for="setMcpToken">MCP 密码</label>
          <div class="input-wrap">
            <input id="setMcpToken" class="input input-mono" type="password" placeholder="留空或填写 Token" autocomplete="off" />
            <button id="toggleEye" type="button" class="input-eye" aria-label="显示密码">${ICONS.eye}</button>
          </div>
        </div>

        <div class="field">
          <label class="label" for="setOverrideName">覆写名称</label>
          <input id="setOverrideName" class="input" type="text" placeholder="${DEFAULT_SETTINGS.overrideName}" autocomplete="off" />
        </div>

        <div class="field">
          <span class="label">覆写格式</span>
          <div class="seg seg-full" role="group">
            <button type="button" id="fmtYamlBtn" class="seg-btn">YAML</button>
            <button type="button" id="fmtJsBtn" class="seg-btn">JS</button>
          </div>
          <div id="fmtHint" class="hint"></div>
        </div>

        <button id="saveSettingsBtn" type="button" class="btn-primary">保存并连接</button>
        <a class="footer-link channel-link" href="https://t.me/LxinDev" target="_blank" rel="noopener noreferrer">Telegram · @LxinDev</a>
      `;

      const scrollArea = createScrollArea(inner);
      wrap.appendChild(scrollArea.el);
      root.appendChild(wrap);

      const urlInput = inner.querySelector("#setMcpUrl");
      const tokenInput = inner.querySelector("#setMcpToken");
      const toggleEye = inner.querySelector("#toggleEye");
      const nameInput = inner.querySelector("#setOverrideName");
      const fmtYamlBtn = inner.querySelector("#fmtYamlBtn");
      const fmtJsBtn = inner.querySelector("#fmtJsBtn");
      const fmtHint = inner.querySelector("#fmtHint");
      const saveBtn = inner.querySelector("#saveSettingsBtn");

      urlInput.value = store.settings.mcpUrl;
      tokenInput.value = store.settings.mcpToken;
      nameInput.value = store.settings.overrideName;

      let selectedFormat = store.settings.overrideFormat;

      function renderFormat() {
        fmtYamlBtn.classList.toggle("active", selectedFormat === "yaml");
        fmtJsBtn.classList.toggle("active", selectedFormat === "js");
        fmtHint.textContent =
          selectedFormat === "yaml"
            ? "纯规则语法；Provider 单节点需切换 JS"
            : "兼容 Provider 单独节点";
      }

      fmtYamlBtn.addEventListener("click", () => {
        selectedFormat = "yaml";
        renderFormat();
      });

      fmtJsBtn.addEventListener("click", () => {
        selectedFormat = "js";
        renderFormat();
      });

      toggleEye.addEventListener("click", () => {
        const isPwd = tokenInput.type === "password";
        tokenInput.type = isPwd ? "text" : "password";
        toggleEye.innerHTML = isPwd ? ICONS.eyeOff : ICONS.eye;
      });

      saveBtn.addEventListener("click", async () => {
        saveBtn.disabled = true;
        saveBtn.textContent = "连接中...";
        await saveSettings({
          mcpUrl: urlInput.value,
          mcpToken: tokenInput.value,
          overrideName: nameInput.value,
          overrideFormat: selectedFormat,
        });

        const ok = await actions.connect();
        saveBtn.disabled = false;
        saveBtn.textContent = "保存并连接";
        if (ok) {
          showToast("已连接");
          navigate("add");
        }
      });

      renderFormat();
      return () => scrollArea.destroy();
    },
  };
}
