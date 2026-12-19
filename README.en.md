<p align="center">
  <img src="assets/icon.png" width="64" alt="RuleKit">
</p>

<h1 align="center">RuleKit</h1>

<p align="center">
  <a href="https://github.com/52Lxcloud/RuleKit/releases"><img src="assets/version.svg" alt="v1.0.0"></a> <a href="LICENSE"><img src="assets/mit.svg" alt="MIT"></a>
</p>

<p align="center">Set proxy rules for the current website in Clash Party</p>

<p align="center">
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <img src="assets/screenshots/add.jpg" width="47%" alt="Add a site rule · Light">
  <img src="assets/screenshots/add-dark.jpg" width="47%" alt="Add a site rule · Dark">
</p>

Open a site, choose a policy in RuleKit and click **保存** (Save)<br>
RuleKit updates the Clash Party global override<br>
Reloads automatically and applies to all traffic using that override

<details>
<summary>First-time setup · Install and connect</summary>

1. Download the latest ZIP from [Releases](https://github.com/52Lxcloud/RuleKit/releases). Open `chrome://extensions/` (or `edge://extensions/`), enable **Developer mode**, and drag the file onto the page to install.
2. Enable MCP in Clash Party. Enter the URL and token in RuleKit settings and click **保存并连接** (Save and connect).

</details>

<details>
<summary>Screenshots · Settings, policy picker and rules</summary>

<p align="center">
  <img src="assets/screenshots/settings.jpg" width="47%" alt="Connection and override settings · Light">
  <img src="assets/screenshots/settings-dark.jpg" width="47%" alt="Connection and override settings · Dark">
</p>

<p align="center">
  <img src="assets/screenshots/policy.jpg" width="47%" alt="Policy picker · Light">
  <img src="assets/screenshots/policy-dark.jpg" width="47%" alt="Policy picker · Dark">
</p>

<p align="center">
  <img src="assets/screenshots/rules.jpg" width="47%" alt="Rule list · Light">
  <img src="assets/screenshots/rules-dark.jpg" width="47%" alt="Rule list · Dark">
</p>

</details>

<details>
<summary>Connection, matching and override formats</summary>

- **Gray dot** — Check that Clash Party is running, then verify the MCP token and URL (default `http://127.0.0.1:28765/mcp`). A green dot means connected.
- **Match mode** — For docs.example.com, **精确** matches only that host. **主域名** covers example.com and its subdomains.
- **Format** — JS (default) supports individual provider nodes. YAML stores rules under `+rules` for direct connections, blocking, groups and top-level proxies.

</details>

---

<div align="center">

[![Telegram](https://img.shields.io/badge/Telegram-@LxinDev-26A5E4?style=flat-square&logo=telegram&logoColor=white)](https://t.me/LxinDev)

</div>
