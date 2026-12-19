export function createRouter({ root, routes, defaultRoute = "add", onChange }) {
  let currentName = null;
  let currentCleanup = null;

  function parseRoute() {
    const raw = window.location.hash.replace(/^#\/?/, "").trim();
    return routes[raw] ? raw : defaultRoute;
  }

  function render() {
    const name = parseRoute();
    if (currentCleanup) {
      currentCleanup();
      currentCleanup = null;
    }
    currentName = name;
    root.innerHTML = "";
    const view = routes[name];
    if (view) {
      const cleanup = view.mount(root, { navigate });
      if (typeof cleanup === "function") {
        currentCleanup = cleanup;
      }
    }
    if (onChange) onChange(name);
  }

  function navigate(name) {
    if (!routes[name]) return;
    const targetHash = `#/${name}`;
    if (window.location.hash === targetHash) {
      render();
      return;
    }
    window.location.hash = targetHash;
  }

  window.addEventListener("hashchange", render);

  return {
    start() {
      if (!window.location.hash) {
        window.history.replaceState(null, "", `#/${defaultRoute}`);
      }
      render();
    },
    navigate,
    current() {
      return currentName;
    },
  };
}
