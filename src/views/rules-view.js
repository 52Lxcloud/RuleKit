import { store, subscribe } from "../state.js";
import { formatRuleType, matchesHost } from "../utils/domain.js";
import { ICONS } from "../utils/icons.js";
import { createScrollArea } from "../components/scrollbar.js";
import { openPolicyPicker } from "../components/picker.js";

export function createRulesView(actions) {
  return {
    mount(root) {
      const wrap = document.createElement("section");
      wrap.className = "view-rules";

      const toolbar = document.createElement("div");
      toolbar.className = "rules-toolbar";
      toolbar.innerHTML = `
        <div class="search-box">
          ${ICONS.search}
          <input id="rulesSearchInput" class="input search-input" type="text" placeholder="搜索规则..." autocomplete="off" />
          <button id="rulesSearchClear" type="button" class="search-clear hidden" aria-label="清空">${ICONS.close}</button>
        </div>
      `;

      const listEl = document.createElement("div");
      listEl.className = "rules-list";
      const scrollArea = createScrollArea(listEl);

      wrap.appendChild(toolbar);
      wrap.appendChild(scrollArea.el);
      root.appendChild(wrap);

      const searchInput = toolbar.querySelector("#rulesSearchInput");
      const clearBtn = toolbar.querySelector("#rulesSearchClear");
      searchInput.value = store.searchQuery;

      function render() {
        const q = store.searchQuery.trim().toLowerCase();
        clearBtn.classList.toggle("hidden", !q);

        const filtered = store.rules
          .map((rule, idx) => ({ rule, idx }))
          .filter(
            ({ rule }) =>
              !q ||
              rule.value.toLowerCase().includes(q) ||
              rule.policy.toLowerCase().includes(q)
          );

        listEl.innerHTML = "";

        if (!store.connected) {
          listEl.innerHTML = `<div class="empty">未连接 MCP</div>`;
          scrollArea.update();
          return;
        }

        if (!filtered.length) {
          listEl.innerHTML = `<div class="empty">${store.rules.length ? "无匹配规则" : "暂无规则"}</div>`;
          scrollArea.update();
          return;
        }

        for (const { rule, idx } of filtered) {
          const row = document.createElement("div");
          row.className = "rule-row" + (matchesHost(rule, store.currentHost) ? " matched" : "");

          const info = document.createElement("div");
          info.className = "rule-info";

          const val = document.createElement("div");
          val.className = "rule-val";
          val.textContent = rule.value;

          const sub = document.createElement("div");
          sub.className = "rule-sub";
          sub.textContent = formatRuleType(rule.type);

          info.appendChild(val);
          info.appendChild(sub);

          const actionsEl = document.createElement("div");
          actionsEl.className = "rule-actions";

          const policyBtn = document.createElement("button");
          policyBtn.type = "button";
          policyBtn.className = "rule-policy-pill";
          policyBtn.innerHTML = `<span></span>`;
          policyBtn.querySelector("span").textContent = rule.policy;
          policyBtn.addEventListener("click", () => {
            openPolicyPicker({
              currentValue: rule.policy,
              onSelect: async (picked) => {
                if (picked === rule.policy) return;
                const nextRules = store.rules.map((r) => ({ ...r }));
                nextRules[idx].policy = picked;
                await actions.persistRules(nextRules, "已更新");
              },
              onSwitchToJs: actions.switchToJs,
            });
          });

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "icon-del";
          delBtn.setAttribute("aria-label", "删除");
          delBtn.innerHTML = ICONS.trash;
          delBtn.addEventListener("click", async () => {
            const nextRules = store.rules.filter((_, i) => i !== idx);
            await actions.persistRules(nextRules, "已删除");
          });

          actionsEl.appendChild(policyBtn);
          actionsEl.appendChild(delBtn);

          row.appendChild(info);
          row.appendChild(actionsEl);
          listEl.appendChild(row);
        }

        scrollArea.update();
      }

      searchInput.addEventListener("input", () => {
        store.searchQuery = searchInput.value;
        render();
      });

      clearBtn.addEventListener("click", () => {
        store.searchQuery = "";
        searchInput.value = "";
        render();
        searchInput.focus();
      });

      render();
      const unsub = subscribe(render);
      return () => {
        unsub();
        scrollArea.destroy();
      };
    },
  };
}
