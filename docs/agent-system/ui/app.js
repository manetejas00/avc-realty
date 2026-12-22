(() => {
  "use strict";

  const DATA = Array.isArray(window.DOCS_DATA) ? window.DOCS_DATA : [];
  const PAGE_SIZE = 12;
  const KIND_ORDER = ["agent", "skill", "support"];
  const KIND_LABEL = { agent: "Agents", skill: "Skills", support: "Supporting files" };

  const state = {
    kind: "all",
    group: null, // department or category
    query: "",
    page: 1,
  };

  const els = {
    search: document.getElementById("search"),
    kinds: document.getElementById("kinds"),
    nav: document.getElementById("nav-list"),
    cards: document.getElementById("cards"),
    pagination: document.getElementById("pagination"),
    count: document.getElementById("result-count"),
    stats: document.getElementById("stats"),
    theme: document.getElementById("theme-toggle"),
  };

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const groupOf = (entry) => entry.department || entry.category || "Other";

  function uniqueGroups(kind) {
    const map = new Map();
    DATA.filter((e) => kind === "all" || e.kind === kind).forEach((e) => {
      const g = groupOf(e);
      map.set(g, (map.get(g) || 0) + 1);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  }

  function filtered() {
    const q = state.query.trim().toLowerCase();
    return DATA.filter((e) => {
      if (state.kind !== "all" && e.kind !== state.kind) return false;
      if (state.group && groupOf(e) !== state.group) return false;
      if (!q) return true;
      const haystack = [e.id, e.summary, groupOf(e), e.source, e.path, ...(e.details || [])].join(" ").toLowerCase();
      return q.split(/\s+/).every((term) => haystack.includes(term));
    });
  }

  function renderStats() {
    const counts = DATA.reduce((acc, e) => ({ ...acc, [e.kind]: (acc[e.kind] || 0) + 1 }), {});
    els.stats.innerHTML = [
      `<span class="stat"><strong>${DATA.length}</strong> documented entries</span>`,
      `<span class="stat"><strong>${counts.agent || 0}</strong> agents</span>`,
      `<span class="stat"><strong>${counts.skill || 0}</strong> skills</span>`,
      counts.support ? `<span class="stat"><strong>${counts.support}</strong> supporting entries</span>` : "",
      `<span class="stat">Pinned, inspected third-party content</span>`,
    ].join("");
  }

  function renderKinds() {
    const options = [{ id: "all", label: "Everything", n: DATA.length }].concat(
      KIND_ORDER.filter((k) => DATA.some((e) => e.kind === k)).map((k) => ({
        id: k, label: KIND_LABEL[k], n: DATA.filter((e) => e.kind === k).length,
      })),
    );
    els.kinds.innerHTML = options
      .map((o) => `<button class="chip" type="button" data-kind="${o.id}" aria-pressed="${state.kind === o.id}">${escapeHTML(o.label)} · ${o.n}</button>`)
      .join("");
  }

  function renderNav() {
    const parts = [`<li><button type="button" data-group="" aria-current="${state.group === null}">All entries <span class="count">${DATA.length}</span></button></li>`];
    for (const kind of KIND_ORDER) {
      const groups = uniqueGroups(kind);
      if (!groups.length) continue;
      parts.push(`<li class="nav-heading" role="presentation"><span class="nav-label" style="display:block;margin:0.7rem 0 0.3rem 0.55rem;">${escapeHTML(KIND_LABEL[kind])}</span></li>`);
      for (const [group, n] of groups) {
        parts.push(`<li><button type="button" data-group="${escapeHTML(group)}" aria-current="${state.group === group}">${escapeHTML(group)} <span class="count">${n}</span></button></li>`);
      }
    }
    els.nav.innerHTML = parts.join("");
  }

  function pageList(current, total) {
    const pages = [];
    const push = (p) => pages.push(p);
    if (total <= 9) {
      for (let i = 1; i <= total; i++) push(i);
    } else {
      push(1);
      if (current > 4) push("…");
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) push(i);
      if (current < total - 3) push("…");
      push(total);
    }
    return pages;
  }

  function renderCards(items) {
    if (!items.length) {
      els.cards.innerHTML = `<div class="empty">No entries match. Try a different search or filter.</div>`;
      return;
    }
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = items.slice(start, start + PAGE_SIZE);
    els.cards.innerHTML = pageItems
      .map((e) => {
        const kindLabel = e.kind === "agent" ? "Agent" : e.kind === "skill" ? "Skill" : "Support";
        const meta = [groupOf(e), e.role ? `${e.role}` : "", e.gated ? "gated" : ""].filter(Boolean).join(" · ");
        const permissions = e.permissions ? `<dt>Permissions</dt><dd>${escapeHTML(e.permissions)}</dd>` : "";
        const gatedNote = e.gated ? `<p class="gated-note">Gated: loads only on explicit request and may require approval.</p>` : "";
        return `
          <details class="card">
            <summary>
              <span class="badge ${escapeHTML(e.kind)}">${kindLabel}</span>
              <span>
                <span class="card-title mono">${escapeHTML(e.id)}</span>
                <span class="card-meta">${escapeHTML(meta)}</span>
              </span>
              <span class="chevron" aria-hidden="true">›</span>
              <p class="card-summary">${escapeHTML(e.summary)}</p>
            </summary>
            <div class="card-body">
              <ul>${(e.details || []).map((d) => `<li>${escapeHTML(d)}</li>`).join("")}</ul>
              <dl class="kv">
                <dt>Path</dt><dd class="mono">${escapeHTML(e.path)}</dd>
                ${permissions}
                <dt>Source</dt><dd>${escapeHTML(e.source)}</dd>
              </dl>
              ${gatedNote}
            </div>
          </details>`;
      })
      .join("");
  }

  function renderPagination(totalItems) {
    const total = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (totalItems === 0) { els.pagination.innerHTML = ""; return; }
    const btn = (label, page, opts = {}) =>
      `<button class="page-btn" type="button" data-page="${page}" ${opts.current ? 'aria-current="page"' : ""} ${opts.disabled ? "disabled" : ""} ${opts.aria ? `aria-label="${opts.aria}"` : ""}>${label}</button>`;
    const parts = [btn("Prev", state.page - 1, { disabled: state.page === 1, aria: "Previous page" })];
    pageList(state.page, total).forEach((p) =>
      p === "…" ? parts.push(`<span class="page-ellipsis">…</span>`) : parts.push(btn(String(p), p, { current: p === state.page })),
    );
    parts.push(btn("Next", state.page + 1, { disabled: state.page === total, aria: "Next page" }));
    els.pagination.innerHTML = parts.join("");
  }

  function render() {
    const items = filtered();
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    els.count.textContent = `${items.length} of ${DATA.length} entries`;
    renderKinds();
    renderNav();
    renderCards(items);
    renderPagination(items.length);
  }

  function setSearch(value) {
    state.query = value;
    state.page = 1;
    render();
  }

  let timer;
  els.search.addEventListener("input", (event) => {
    clearTimeout(timer);
    const value = event.target.value;
    timer = setTimeout(() => setSearch(value), 140);
  });

  els.kinds.addEventListener("click", (event) => {
    const button = event.target.closest("[data-kind]");
    if (!button) return;
    state.kind = button.dataset.kind;
    state.group = null;
    state.page = 1;
    render();
  });

  els.nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-group]");
    if (!button) return;
    state.group = button.dataset.group || null;
    state.page = 1;
    render();
    document.getElementById("content").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  els.pagination.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    render();
    document.getElementById("content").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  els.theme.addEventListener("click", () => {
    const root = document.documentElement;
    const current = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("docs-theme", next); } catch {}
  });

  try {
    const saved = localStorage.getItem("docs-theme");
    if (saved) document.documentElement.dataset.theme = saved;
  } catch {}

  renderStats();
  render();
})();
