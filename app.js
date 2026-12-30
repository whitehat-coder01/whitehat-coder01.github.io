(() => {
  "use strict";

  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Mobile Nav Toggle ---------- */
  const navToggle = $("#nav-toggle");
  const navLinks = $("#nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", navLinks).forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Active Nav Highlight on Scroll ---------- */
  const sections = $$("main section[id]");
  const navAnchors = $$(".nav-links a");
  if ("IntersectionObserver" in window && sections.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navAnchors.forEach((a) => {
              a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- Project Filter ---------- */
  const projectChips = $$("#project-filters .chip");
  const projectCards = $$("#projects-grid .project-card");
  projectChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.dataset.filter;
      projectChips.forEach((c) => c.classList.toggle("active", c === chip));
      projectCards.forEach((card) => {
        const cats = (card.dataset.category || "").split(/\s+/);
        card.hidden = filter !== "all" && !cats.includes(filter);
      });
    });
  });

  /* ---------- Explorer Tab Switching ---------- */
  const tabButtons = $$("#explorer-tabs .tab-btn");
  const explorerPanes = $$(".explorer-pane");

  function activateTab(tabId) {
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    explorerPanes.forEach((pane) => {
      pane.hidden = pane.id !== `pane-${tabId}`;
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  /* Deep-dive buttons on project cards jump directly to the matching tab */
  $$("[data-open-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTab = btn.dataset.openTab;
      const subMode = btn.dataset.flowMode;
      activateTab(targetTab);
      if (subMode) {
        setFlowMode(subMode);
      }
      const explorer = $("#explorer");
      if (explorer) explorer.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ---------- Tab 1: OpsPilot AI Pipelines ---------- */
  let opsDomain = "all";
  let opsQuery = "";
  const opsBody = $("#ops-tbody");

  function domainBadgeClass(domain) {
    if (domain === "Healthcare") return "badge-healthcare";
    if (domain === "Finance") return "badge-finance";
    return "badge-medcom";
  }

  function renderOpsPipelines() {
    if (!opsBody) return;
    const q = opsQuery.trim().toLowerCase();
    const rows = data.opspilotPipelines.filter((p) => {
      const matchDomain = opsDomain === "all" || p.domain === opsDomain;
      const matchQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.source.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q);
      return matchDomain && matchQuery;
    });

    if (!rows.length) {
      opsBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No pipelines match your filter.</td></tr>`;
      return;
    }

    opsBody.innerHTML = rows
      .map(
        (p, idx) => `
      <tr>
        <td class="num" style="text-align:left;color:var(--text-faint);width:42px;">${String(idx + 1).padStart(2, "0")}</td>
        <td><code>${p.id}</code></td>
        <td><span class="badge-domain ${domainBadgeClass(p.domain)}">${p.domain}</span></td>
        <td>${p.source}</td>
      </tr>`
      )
      .join("");
  }

  $$("#ops-filters .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      opsDomain = chip.dataset.domain;
      $$("#ops-filters .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderOpsPipelines();
    });
  });

  const opsSearch = $("#ops-search");
  if (opsSearch) {
    opsSearch.addEventListener("input", (e) => {
      opsQuery = e.target.value;
      renderOpsPipelines();
    });
  }
  renderOpsPipelines();

  /* ---------- Tab 2: CareCost ML Benchmark ---------- */
  let ccTask = "reg";
  let ccSort = { key: "cv", dir: "desc" };
  const ccHead = $("#carecost-thead");
  const ccBody = $("#carecost-tbody");

  function renderCareCost() {
    if (!ccHead || !ccBody) return;
    const isReg = ccTask === "reg";
    const rows = [...(isReg ? data.carecostReg : data.carecostClf)];

    rows.sort((a, b) => {
      const av = a[ccSort.key];
      const bv = b[ccSort.key];
      if (typeof av === "string") {
        return ccSort.dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return ccSort.dir === "asc" ? av - bv : bv - av;
    });

    const sortArrow = (k) => (ccSort.key === k ? (ccSort.dir === "desc" ? "↓" : "↑") : "↕");

    if (isReg) {
      ccHead.innerHTML = `
        <tr>
          <th><button class="sort-btn" data-sort="model">Model <span>${sortArrow("model")}</span></button></th>
          <th style="min-width:190px;"><button class="sort-btn" data-sort="cv">5-Fold CV R² <span>${sortArrow("cv")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="std">Std <span>${sortArrow("std")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="r2">Holdout R² <span>${sortArrow("r2")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="rmse">RMSE (₹k) <span>${sortArrow("rmse")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="mae">MAE (₹k) <span>${sortArrow("mae")}</span></button></th>
        </tr>`;
      ccBody.innerHTML = rows
        .map(
          (r) => `
        <tr class="${r.best ? "row-highlight" : ""}">
          <td>${r.model}</td>
          <td>
            <div class="bar-cell">
              <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.min(100, r.cv * 100)).toFixed(1)}%"></div></div>
              <span class="num" style="min-width:48px;">${r.cv.toFixed(3)}</span>
            </div>
          </td>
          <td class="num">±${r.std.toFixed(3)}</td>
          <td class="num">${r.r2.toFixed(3)}</td>
          <td class="num">${r.rmse.toFixed(2)}</td>
          <td class="num">${r.mae.toFixed(2)}</td>
        </tr>`
        )
        .join("");
    } else {
      ccHead.innerHTML = `
        <tr>
          <th><button class="sort-btn" data-sort="model">Model <span>${sortArrow("model")}</span></button></th>
          <th style="min-width:190px;"><button class="sort-btn" data-sort="cv">5-Fold CV AUC <span>${sortArrow("cv")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="std">Std <span>${sortArrow("std")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="auc">Holdout AUC <span>${sortArrow("auc")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="acc">Acc @0.5 <span>${sortArrow("acc")}</span></button></th>
          <th class="num"><button class="sort-btn" data-sort="f1">F1 @0.5 <span>${sortArrow("f1")}</span></button></th>
        </tr>`;
      ccBody.innerHTML = rows
        .map(
          (r) => `
        <tr class="${r.best ? "row-highlight" : ""}">
          <td>${r.model}</td>
          <td>
            <div class="bar-cell">
              <div class="bar-track"><div class="bar-fill sky" style="width:${Math.max(4, Math.min(100, ((r.cv - 0.5) / 0.3) * 100)).toFixed(1)}%"></div></div>
              <span class="num" style="min-width:48px;">${r.cv.toFixed(3)}</span>
            </div>
          </td>
          <td class="num">±${r.std.toFixed(3)}</td>
          <td class="num">${r.auc.toFixed(3)}</td>
          <td class="num">${(r.acc * 100).toFixed(1)}%</td>
          <td class="num">${r.f1.toFixed(3)}</td>
        </tr>`
        )
        .join("");
    }

    $$("#carecost-thead .sort-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        if (ccSort.key === key) {
          ccSort.dir = ccSort.dir === "desc" ? "asc" : "desc";
        } else {
          ccSort = { key, dir: key === "model" || key === "rmse" || key === "mae" || key === "std" ? "asc" : "desc" };
        }
        renderCareCost();
      });
    });
  }

  $$("#cc-task-toggle .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      ccTask = chip.dataset.task;
      ccSort = { key: "cv", dir: "desc" };
      $$("#cc-task-toggle .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderCareCost();
    });
  });
  renderCareCost();

  /* ---------- Tab 3: Lending Risk Age Bands + Hypothesis Tests ---------- */
  const ageBarsEl = $("#age-bars");
  if (ageBarsEl) {
    const maxRate = Math.max(...data.lendingAgeBands.map((b) => b.rate));
    ageBarsEl.innerHTML =
      `<div class="age-bars-title">Observed Payment-Difficulty Rate (<code>TARGET = 1</code>) by Age Band · N = 307,511</div>` +
      data.lendingAgeBands
        .map(
          (b) => `
      <div class="age-row">
        <span class="age-label">${b.band}</span>
        <div class="bar-track" style="height:10px;"><div class="bar-fill sky" style="width:${((b.rate / maxRate) * 100).toFixed(1)}%"></div></div>
        <span class="age-stat"><strong>${b.rate.toFixed(2)}%</strong> · ${b.count.toLocaleString()}</span>
      </div>`
        )
        .join("");
  }

  const lendingBody = $("#lending-tbody");
  if (lendingBody) {
    lendingBody.innerHTML = data.lendingTests
      .map(
        (t) => `
      <tr>
        <td style="color:var(--text);font-weight:500;">${t.name}</td>
        <td>${t.test}</td>
        <td class="num">${t.n}</td>
        <td class="num">${t.effect} <span style="color:var(--text-faint);font-size:0.74rem;">(${t.measure})</span></td>
        <td class="num">${t.fdr}</td>
        <td><span class="badge-domain ${t.rejected ? "badge-pass" : "badge-neutral"}">${t.rejected ? "Reject H₀" : "Fail to reject"}</span></td>
      </tr>`
      )
      .join("");
  }

  /* ---------- Tab 4: AWS & GridSense Interactive Flow + SQL ---------- */
  let flowMode = "aws";
  let activeStepIdx = 0;
  const flowStepsEl = $("#flow-steps");
  const flowDetailEl = $("#flow-detail");
  const sqlCardEl = $("#athena-sql-card");

  function renderFlow() {
    if (!flowStepsEl || !flowDetailEl) return;
    const steps = flowMode === "aws" ? data.awsFlow : data.gridsenseFlow;
    if (activeStepIdx >= steps.length) activeStepIdx = 0;

    flowStepsEl.innerHTML = steps
      .map(
        (s, i) => `
      <button type="button" class="flow-step ${i === activeStepIdx ? "active" : ""}" data-step="${i}">
        <span class="flow-step-num">${s.num}</span>
        <span class="flow-step-title">${s.title}</span>
      </button>`
      )
      .join("");

    const active = steps[activeStepIdx];
    flowDetailEl.innerHTML = `
      <h4>Step ${active.num} · ${active.title}</h4>
      <p>${active.detail}</p>`;

    $$("#flow-steps .flow-step").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeStepIdx = Number(btn.dataset.step);
        renderFlow();
      });
    });

    if (sqlCardEl) sqlCardEl.hidden = flowMode !== "aws";
  }

  function setFlowMode(mode) {
    flowMode = mode;
    activeStepIdx = 0;
    $$("#flow-mode-toggle .chip").forEach((c) => c.classList.toggle("active", c.dataset.mode === mode));
    renderFlow();
  }

  $$("#flow-mode-toggle .chip").forEach((chip) => {
    chip.addEventListener("click", () => setFlowMode(chip.dataset.mode));
  });
  renderFlow();

  /* Athena SQL tabs + copy button */
  let activeSqlIdx = 0;
  const sqlTabsEl = $("#sql-tabs");
  const sqlCodeEl = $("#sql-code");
  const copySqlBtn = $("#copy-sql-btn");

  function renderSql() {
    if (!sqlTabsEl || !sqlCodeEl) return;
    sqlTabsEl.innerHTML = data.athenaQueries
      .map(
        (q, i) =>
          `<button type="button" class="code-tab ${i === activeSqlIdx ? "active" : ""}" data-sql="${i}">${q.label}</button>`
      )
      .join("");
    sqlCodeEl.textContent = data.athenaQueries[activeSqlIdx].sql;

    $$("#sql-tabs .code-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSqlIdx = Number(btn.dataset.sql);
        renderSql();
      });
    });
  }

  if (copySqlBtn) {
    copySqlBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(data.athenaQueries[activeSqlIdx].sql);
        copySqlBtn.textContent = "Copied";
        setTimeout(() => (copySqlBtn.textContent = "Copy SQL"), 1500);
      } catch {
        copySqlBtn.textContent = "Copy unavailable";
        setTimeout(() => (copySqlBtn.textContent = "Copy SQL"), 1500);
      }
    });
  }
  renderSql();

  /* ---------- Tab 5: UPI DBMS Schema ---------- */
  const upiGrid = $("#upi-schema-grid");
  let upiFilter = "all";

  function renderUpiSchema() {
    if (!upiGrid) return;
    upiGrid.innerHTML = data.upiSchema
      .map(
        (obj) => `
      <div class="schema-card" ${upiFilter !== "all" && obj.type !== upiFilter ? "hidden" : ""}>
        <span class="schema-type">${obj.type}</span>
        <span class="schema-name">${obj.name}</span>
        <p class="schema-note">${obj.note}</p>
      </div>`
      )
      .join("");
  }

  $$("#upi-filters .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      upiFilter = chip.dataset.type;
      $$("#upi-filters .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderUpiSchema();
    });
  });
  renderUpiSchema();

  /* ---------- Charts Gallery + Lightbox ---------- */
  const chartsGrid = $("#charts-grid");
  let chartGroup = "all";
  let visibleCharts = [...data.charts];
  let lightboxIdx = 0;

  function renderCharts() {
    if (!chartsGrid) return;
    visibleCharts = data.charts.filter((c) => chartGroup === "all" || c.group === chartGroup);
    chartsGrid.innerHTML = visibleCharts
      .map(
        (c, i) => `
      <article class="chart-card">
        <button type="button" class="chart-thumb" data-chart-idx="${i}" aria-label="Enlarge ${c.title}">
          <img src="${c.src}" alt="${c.title}" loading="lazy" />
        </button>
        <div class="chart-caption">
          <div class="chart-caption-top">
            <h3>${c.title}</h3>
            <span class="badge-domain ${c.group === "carecost" ? "badge-healthcare" : "badge-finance"}">${c.project}</span>
          </div>
          <p>${c.caption}</p>
        </div>
      </article>`
      )
      .join("");

    $$("#charts-grid .chart-thumb").forEach((btn) => {
      btn.addEventListener("click", () => openLightbox(Number(btn.dataset.chartIdx)));
    });
  }

  $$("#chart-filters .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      chartGroup = chip.dataset.group;
      $$("#chart-filters .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderCharts();
    });
  });
  renderCharts();

  const lightbox = $("#lightbox");
  const lbImg = $("#lb-img");
  const lbTitle = $("#lb-title");
  const lbCaption = $("#lb-caption");
  const lbClose = $("#lb-close");
  const lbPrev = $("#lb-prev");
  const lbNext = $("#lb-next");
  const lbLink = $("#lb-repo-link");

  function updateLightbox() {
    const item = visibleCharts[lightboxIdx];
    if (!item || !lbImg) return;
    lbImg.src = item.src;
    lbImg.alt = item.title;
    lbTitle.textContent = item.title;
    lbCaption.textContent = item.caption;
    lbLink.href = item.repo;
  }

  function openLightbox(idx) {
    lightboxIdx = idx;
    updateLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  if (lightbox) {
    lbClose.addEventListener("click", closeLightbox);
    lbPrev.addEventListener("click", () => {
      lightboxIdx = (lightboxIdx - 1 + visibleCharts.length) % visibleCharts.length;
      updateLightbox();
    });
    lbNext.addEventListener("click", () => {
      lightboxIdx = (lightboxIdx + 1) % visibleCharts.length;
      updateLightbox();
    });
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") {
        lightboxIdx = (lightboxIdx - 1 + visibleCharts.length) % visibleCharts.length;
        updateLightbox();
      }
      if (e.key === "ArrowRight") {
        lightboxIdx = (lightboxIdx + 1) % visibleCharts.length;
        updateLightbox();
      }
    });
  }
})();
