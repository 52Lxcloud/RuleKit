import { BUILTIN_POLICIES } from "../services/override.js";
import { store } from "../state.js";
import { ICONS } from "../utils/icons.js";
import { createScrollArea } from "./scrollbar.js";

let activeCleanup = null;

function closePolicyPicker() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export function openPolicyPicker({ currentValue, onSelect, onSwitchToJs }) {
  closePolicyPicker();

  const host = document.getElementById("pickerRoot");
  if (!host) return;

  let activeTab = "all";
  let pendingProviderNode = null;

  const backdrop = document.createElement("div");
  backdrop.className = "picker-backdrop";

  const sheet = document.createElement("div");
  sheet.className = "picker-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");

  const head = document.createElement("div");
  head.className = "picker-head";
  head.innerHTML = `
    <div class="picker-top-row">
      <div class="search-box">
        ${ICONS.search}
        <input id="pickerSearchInput" class="input search-input" type="text" placeholder="搜索策略或节点..." />
      </div>
      <button id="pickerCloseBtn" type="button" class="picker-close" aria-label="关闭">${ICONS.close}</button>
    </div>
    <div class="picker-tabs">
      <button type="button" class="picker-tab active" data-tab="all">全部</button>
      <button type="button" class="picker-tab" data-tab="builtin">直连/拦截</button>
      <button type="button" class="picker-tab" data-tab="group">策略组</button>
      <button type="button" class="picker-tab" data-tab="node">节点</button>
    </div>
  `;

  const notice = document.createElement("div");
  notice.className = "picker-notice hidden";

  const listEl = document.createElement("div");
  listEl.className = "picker-list";
  const scrollArea = createScrollArea(listEl);

  sheet.appendChild(head);
  sheet.appendChild(notice);
  sheet.appendChild(scrollArea.el);
  backdrop.appendChild(sheet);
  host.appendChild(backdrop);

  const searchInput = head.querySelector("#pickerSearchInput");
  const closeBtn = head.querySelector("#pickerCloseBtn");
  const tabBtns = [...head.querySelectorAll(".picker-tab")];

  function renderNotice() {
    notice.classList.remove("hidden");
    notice.innerHTML = "";

    const msg = document.createElement("span");
    msg.textContent = "Provider 节点需 JS 覆写";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-outline";
    btn.textContent = "切换并选用";
    btn.addEventListener("click", async () => {
      const picked = pendingProviderNode;
      btn.disabled = true;
      btn.textContent = "切换中...";
      if (onSwitchToJs) {
        const ok = await onSwitchToJs();
        if (ok) {
          closePolicyPicker();
          if (onSelect) onSelect(picked);
          return;
        }
      }
      btn.disabled = false;
      btn.textContent = "切换并选用";
    });
    notice.appendChild(msg);
    notice.appendChild(btn);
  }

  function renderList() {
    const q = searchInput.value.trim().toLowerCase();
    const isYaml = store.settings.overrideFormat === "yaml";
    listEl.innerHTML = "";

    const sections = [];
    if (activeTab === "all" || activeTab === "builtin") {
      sections.push({
        title: "直连 / 拦截",
        items: BUILTIN_POLICIES.filter(
          (x) => !q || x.name.toLowerCase().includes(q) || x.sub.includes(q)
        ),
      });
    }
    if (activeTab === "all" || activeTab === "group") {
      sections.push({
        title: "策略组",
        items: store.groups.filter(
          (x) => !q || x.name.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)
        ),
      });
    }
    if (activeTab === "all" || activeTab === "node") {
      sections.push({
        title: "单独节点",
        items: store.nodes.filter((x) => !q || x.name.toLowerCase().includes(q)),
      });
    }

    for (const sec of sections) {
      if (!sec.items.length) continue;

      const secHead = document.createElement("div");
      secHead.className = "picker-sec";
      secHead.innerHTML = `<span>${sec.title}</span><span>${sec.items.length}</span>`;
      listEl.appendChild(secHead);

      for (const item of sec.items) {
        const needsJs = isYaml && Boolean(item.providerOnly);
        const isSelected = item.name === currentValue;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "picker-opt" + (isSelected ? " selected" : "") + (needsJs ? " disabled-hint" : "");

        const main = document.createElement("span");
        main.className = "picker-opt-main";
        const nameEl = document.createElement("span");
        nameEl.className = "picker-opt-name";
        nameEl.textContent = item.name;
        main.appendChild(nameEl);
        btn.appendChild(main);

        const right = document.createElement("span");
        right.className = "picker-opt-right";

        if (needsJs) {
          const badge = document.createElement("span");
          badge.className = "tag";
          badge.textContent = "需 JS";
          right.appendChild(badge);
        } else if (item.sub) {
          const subEl = document.createElement("span");
          subEl.className = "picker-opt-sub";
          subEl.textContent = item.sub;
          right.appendChild(subEl);
        }

        if (isSelected) {
          right.insertAdjacentHTML("beforeend", ICONS.check);
        }

        btn.appendChild(right);

        btn.addEventListener("click", () => {
          if (needsJs) {
            pendingProviderNode = item.name;
            renderNotice();
            return;
          }
          closePolicyPicker();
          if (onSelect) onSelect(item.name);
        });

        listEl.appendChild(btn);
      }
    }

    if (!listEl.childElementCount) {
      listEl.innerHTML = `<div class="empty">无匹配项</div>`;
    }
    scrollArea.update();
  }

  for (const t of tabBtns) {
    t.addEventListener("click", () => {
      activeTab = t.dataset.tab;
      for (const b of tabBtns) b.classList.toggle("active", b === t);
      scrollArea.viewport.scrollTop = 0;
      renderList();
    });
  }

  searchInput.addEventListener("input", () => {
    scrollArea.viewport.scrollTop = 0;
    renderList();
  });

  function onKeyDown(e) {
    if (e.key === "Escape") closePolicyPicker();
  }

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closePolicyPicker();
  });
  closeBtn.addEventListener("click", closePolicyPicker);
  document.addEventListener("keydown", onKeyDown);

  renderList();
  setTimeout(() => searchInput.focus(), 15);

  activeCleanup = () => {
    document.removeEventListener("keydown", onKeyDown);
    scrollArea.destroy();
    backdrop.remove();
  };
}
