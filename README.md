<p align="center">
  <img src="assets/icon.png" width="64" alt="RuleKit">
</p>

<h1 align="center">RuleKit</h1>

<p align="center">
  <a href="https://github.com/52Lxcloud/RuleKit/releases"><img src="assets/version.svg" alt="v1.0.0"></a> <a href="LICENSE"><img src="assets/mit.svg" alt="MIT"></a>
</p>

<p align="center">在浏览器里为当前网站设置 Clash Party 代理规则</p>

<p align="center">
  <strong>简体中文</strong> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <img src="assets/screenshots/add.jpg" width="47%" alt="添加网站规则 · 浅色">
  <img src="assets/screenshots/add-dark.jpg" width="47%" alt="添加网站规则 · 深色">
</p>

打开网站，在 RuleKit 选择策略并点击**保存**<br>
规则会写入 Clash Party 全局覆写<br>
自动重载后对使用该覆写的所有流量生效

<details>
<summary>首次使用 · 安装与连接</summary>

1. 从 [Releases](https://github.com/52Lxcloud/RuleKit/releases) 下载最新版 ZIP。打开 `chrome://extensions/`（或 `edge://extensions/`），开启**开发者模式**，直接将文件拖入页面安装。
2. 在 Clash Party 开启 MCP，将服务地址和令牌填入 RuleKit 设置，点击**保存并连接**。

</details>

<details>
<summary>更多截图 · 设置、策略选择与规则列表</summary>

<p align="center">
  <img src="assets/screenshots/settings.jpg" width="47%" alt="连接与覆写设置 · 浅色">
  <img src="assets/screenshots/settings-dark.jpg" width="47%" alt="连接与覆写设置 · 深色">
</p>

<p align="center">
  <img src="assets/screenshots/policy.jpg" width="47%" alt="策略选择器 · 浅色">
  <img src="assets/screenshots/policy-dark.jpg" width="47%" alt="策略选择器 · 深色">
</p>

<p align="center">
  <img src="assets/screenshots/rules.jpg" width="47%" alt="规则列表 · 浅色">
  <img src="assets/screenshots/rules-dark.jpg" width="47%" alt="规则列表 · 深色">
</p>

</details>

<details>
<summary>常见问题 · 连接、域名匹配与覆写格式</summary>

- **连接点是灰色？** 确认 Clash Party 正在运行，核对令牌和 MCP 地址（默认 `http://127.0.0.1:28765/mcp`）。绿点表示已连接。
- **如何匹配域名？** 以 docs.example.com 为例，**精确**只匹配该网站，**主域名**覆盖 example.com 及其所有子域名。
- **选哪种格式？** 默认 JS 支持单独选择订阅节点。YAML 将规则写入 `+rules`，适用于直连、拦截、策略组和顶层节点。

</details>

---

<div align="center">

[![Telegram](https://img.shields.io/badge/Telegram-@LxinDev-26A5E4?style=flat-square&logo=telegram&logoColor=white)](https://t.me/LxinDev)

</div>
