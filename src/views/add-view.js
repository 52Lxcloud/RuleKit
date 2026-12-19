import { classifyPolicy, connectionLabel, showToast, store, subscribe } from "../state.js";
import { isIpAddress, matchesHost, normalizeDomainInput } from "../utils/domain.js";
import { ICONS } from "../utils/icons.js";
import { openPolicyPicker } from "../components/picker.js";

export function createAddView(actions) {
  return {
    mount(root, { navigate }) {
      const wrap = document.createElement("section");
      wrap.className = "view-add";
      wrap.innerHTML = `
        <div class="add-form">
          <div class="field">
            <div class="field-head">
              <span class="label">域名</span>
              <div class="seg" role="group">
                <button type="button" id="modeSuffixBtn" class="seg-btn">主域名</button>
                <button type="button" id="modeExactBtn" class="seg-btn">精确</button>
              </div>
            </div>
            <input id="domainInput" class="input input-mono" type="text" placeholder="example.com" autocomplete="off" spellcheck="false" />
          </div>

          <div class="field">
            <div class="field-head">
              <span class="label">策略</span>
              <span id="matchedTag" class="match-tag hidden"></span>
            </div>
            <button id="policyTrigger" type="button" class="picker-trigger">
              <span class="picker-trigger-left">
                <span id="policyName" class="picker-trigger-name"></span>
                <span id="policyTag" class="tag"></span>
              </span>
              ${ICONS.chevronDown}
            </button>
          </div>

          <button id="saveRuleBtn" type="button" class="btn-primary">保存</button>
        </div>

        <footer class="add-footer">
          <span id="footerInfo"></span>
          <button id="footerFormatBtn" type="button" class="footer-link">
            <span id="footerModePill" class="mode-pill"></span>
            <span id="footerOverrideName"></span>
          </button>
        </footer>
      `;

      root.appendChild(wrap);

      const modeSuffixBtn = wrap.querySelector("#modeSuffixBtn");
      const modeExactBtn = wrap.querySelector("#modeExactBtn");
      const domainInput = wrap.querySelector("#domainInput");
      const matchedTag = wrap.querySelector("#matchedTag");
      const policyTrigger = wrap.querySelector("#policyTrigger");
      const policyName = wrap.querySelector("#policyName");
      const policyTag = wrap.querySelector("#policyTag");
      const saveRuleBtn = wrap.querySelector("#saveRuleBtn");
      const footerInfo = wrap.querySelector("#footerInfo");
      const footerFormatBtn = wrap.querySelector("#footerFormatBtn");
      const footerModePill = wrap.querySelector("#footerModePill");
      const footerOverrideName = wrap.querySelector("#footerOverrideName");

      let userEditedDomain = false;

      function syncDomainFromTab() {
        if (userEditedDomain || !store.currentHost) return;
        domainInput.value = store.ruleMode === "DOMAIN-SUFFIX" ? store.currentRoot : store.currentHost;
      }

      function render() {
        modeSuffixBtn.classList.toggle("active", store.ruleMode === "DOMAIN-SUFFIX");
        modeExactBtn.classList.toggle("active", store.ruleMode === "DOMAIN");
        syncDomainFromTab();

        const policy = store.selectedPolicy || "DIRECT";
        const meta = classifyPolicy(policy);
        policyName.textContent = policy;
        policyTag.textContent = meta.label;
        policyTag.className = "tag" + (meta.cat === "builtin" ? " tag-solid" : "");

        const matched = store.rules.find((r) => matchesHost(r, store.currentHost));
        if (matched) {
          matchedTag.classList.remove("hidden");
          matchedTag.textContent = `当前命中 · ${matched.policy}`;
          saveRuleBtn.textContent = "更新";
        } else {
          matchedTag.classList.add("hidden");
          saveRuleBtn.textContent = "保存";
        }

        saveRuleBtn.disabled = store.busy || !store.connected;
        footerInfo.textContent = connectionLabel();
        footerModePill.textContent = store.settings.overrideFormat.toUpperCase();
        footerOverrideName.textContent = store.settings.overrideName;
      }

      domainInput.addEventListener("input", () => {
        userEditedDomain = true;
      });

      modeSuffixBtn.addEventListener("click", () => {
        store.ruleMode = "DOMAIN-SUFFIX";
        userEditedDomain = false;
        render();
      });

      modeExactBtn.addEventListener("click", () => {
        store.ruleMode = "DOMAIN";
        userEditedDomain = false;
        render();
      });

      policyTrigger.addEventListener("click", () => {
        if (!store.connected) {
          showToast("请先连接 MCP");
          navigate("settings");
          return;
        }
        openPolicyPicker({
          currentValue: store.selectedPolicy,
          onSelect: (picked) => {
            store.selectedPolicy = picked;
            render();
          },
          onSwitchToJs: actions.switchToJs,
        });
      });

      async function handleSave() {
        const domain = normalizeDomainInput(domainInput.value);
        if (!domain) {
          showToast("请输入域名");
          domainInput.focus();
          return;
        }
        if (!store.connected || !store.overrideId) {
          showToast("未连接 MCP");
          navigate("settings");
          return;
        }

        let type = store.ruleMode;
        let value = domain;
        let extra = [];
        if (isIpAddress(domain)) {
          type = "IP-CIDR";
          value = `${domain}/32`;
          extra = ["no-resolve"];
        }

        const nextRules = store.rules.map((r) => ({ ...r }));
        const idx = nextRules.findIndex(
          (r) => r.type === type && r.value.toLowerCase() === value.toLowerCase()
        );
        if (idx >= 0) {
          nextRules[idx].policy = store.selectedPolicy;
        } else {
          nextRules.unshift({ type, value, policy: store.selectedPolicy, extra });
        }
        await actions.persistRules(nextRules, idx >= 0 ? "已更新" : "已保存");
      }

      saveRuleBtn.addEventListener("click", handleSave);
      domainInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") handleSave();
      });

      footerFormatBtn.addEventListener("click", () => navigate("settings"));

      render();
      return subscribe(render);
    },
  };
}
