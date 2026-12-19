export function createScrollArea(contentEl) {
  const wrap = document.createElement("div");
  wrap.className = "scroll-wrap";

  const viewport = document.createElement("div");
  viewport.className = "scroll-viewport";
  viewport.appendChild(contentEl);

  const rail = document.createElement("div");
  rail.className = "scroll-rail";

  const thumb = document.createElement("div");
  thumb.className = "scroll-thumb";
  rail.appendChild(thumb);

  wrap.appendChild(viewport);
  wrap.appendChild(rail);

  let scrollTimer = null;
  let dragging = false;
  let dragStartY = 0;
  let dragStartScrollTop = 0;

  function update() {
    const { scrollHeight, clientHeight, scrollTop } = viewport;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 1) {
      wrap.classList.remove("has-overflow");
      thumb.style.height = "0px";
      return;
    }
    wrap.classList.add("has-overflow");
    const railHeight = Math.max(rail.clientHeight, clientHeight - 8);
    const thumbHeight = Math.max(24, Math.round((clientHeight / scrollHeight) * railHeight));
    const maxThumbTop = Math.max(0, railHeight - thumbHeight);
    const top = Math.round((scrollTop / maxScroll) * maxThumbTop);
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${top}px)`;
  }

  function onScroll() {
    update();
    wrap.classList.add("is-scrolling");
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      wrap.classList.remove("is-scrolling");
    }, 650);
  }

  function onMouseMove(e) {
    if (!dragging) return;
    const { scrollHeight, clientHeight } = viewport;
    const maxScroll = scrollHeight - clientHeight;
    const railHeight = Math.max(rail.clientHeight, clientHeight - 8);
    const thumbHeight = thumb.offsetHeight || 24;
    const maxThumbTop = Math.max(1, railHeight - thumbHeight);
    const deltaY = e.clientY - dragStartY;
    viewport.scrollTop = dragStartScrollTop + (deltaY / maxThumbTop) * maxScroll;
  }

  function onMouseUp() {
    if (!dragging) return;
    dragging = false;
    wrap.classList.remove("is-dragging");
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  thumb.addEventListener("mousedown", (e) => {
    e.preventDefault();
    dragging = true;
    dragStartY = e.clientY;
    dragStartScrollTop = viewport.scrollTop;
    wrap.classList.add("is-dragging");
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  });

  viewport.addEventListener("scroll", onScroll, { passive: true });

  const ro = new ResizeObserver(update);
  ro.observe(viewport);
  ro.observe(contentEl);

  const mo = new MutationObserver(() => requestAnimationFrame(update));
  mo.observe(viewport, { childList: true, subtree: true });

  requestAnimationFrame(update);

  return {
    el: wrap,
    viewport,
    update,
    destroy() {
      clearTimeout(scrollTimer);
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    },
  };
}
