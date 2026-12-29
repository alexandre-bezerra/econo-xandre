(function () {
  const chapters = (window.HANDBOOK_PARTS || []).sort((a, b) => a.num - b.num);
  const glossary = window.HANDBOOK_GLOSSARY || [];
  const STORAGE_DONE = "eco_handbook_done_v1";
  const STORAGE_THEME = "eco_handbook_theme_v1";

  const state = {
    currentView: "chapter", // chapter | glossary
    currentId: chapters[0]?.id || "cap-01",
    done: JSON.parse(localStorage.getItem(STORAGE_DONE) || "{}"),
  };

  function saveDone() {
    localStorage.setItem(STORAGE_DONE, JSON.stringify(state.done));
  }

  function updateProgress() {
    const completed = chapters.filter((c) => state.done[c.id]).length;
    const pct = chapters.length ? Math.round((completed / chapters.length) * 100) : 0;
    document.getElementById("progressLabel").textContent = `${completed} / ${chapters.length}`;
    document.getElementById("progressFill").style.width = `${pct}%`;
    document.getElementById("progressPct").textContent = `${pct}% concluído · Trilha Nível 1 → 4`;
  }

  function renderToc(filter = "") {
    const nav = document.getElementById("tocNav");
    const q = filter.trim().toLowerCase();
    const groups = new Map();
    chapters.forEach((c) => {
      if (q && !c.title.toLowerCase().includes(q) && !c.summary.toLowerCase().includes(q) && !c.module.toLowerCase().includes(q)) {
        return;
      }
      if (!groups.has(c.module)) groups.set(c.module, []);
      groups.get(c.module).push(c);
    });

    nav.innerHTML = "";
    groups.forEach((list, modName) => {
      const box = document.createElement("div");
      box.className = "hb-toc-module";
      box.innerHTML = `<div class="hb-toc-mod-title">${modName}</div>`;
      list.forEach((c) => {
        const isDone = !!state.done[c.id];
        const isActive = state.currentView === "chapter" && state.currentId === c.id;
        const item = document.createElement("div");
        item.className = `hb-toc-item ${isActive ? "active" : ""} ${isDone ? "done" : ""}`;
        item.innerHTML = `<span class="hb-toc-check">${isDone ? "✓" : c.num}</span><span>${c.title}</span>`;
        item.onclick = () => openChapter(c.id);
        box.appendChild(item);
      });
      nav.appendChild(box);
    });
  }

  function renderOutline() {
    const ul = document.getElementById("outlineList");
    const root = document.getElementById("chapterRoot");
    const headings = root.querySelectorAll("h2");
    ul.innerHTML = "";
    headings.forEach((h, i) => {
      const anchor = `sec-${i}`;
      h.id = anchor;
      const li = document.createElement("li");
      li.innerHTML = `<a href="#${anchor}">${h.textContent}</a>`;
      ul.appendChild(li);
    });
  }

  function wireSizingSimulator() {
    const box = document.getElementById("simSizingLab");
    if (!box) return;
    const recalc = () => {
      const cap = parseFloat(document.getElementById("labCap").value || "100000");
      const riskPct = parseFloat(document.getElementById("labRisk").value || "1");
      const entry = parseFloat(document.getElementById("labEntry").value || "38");
      const stop = parseFloat(document.getElementById("labStop").value || "36");
      const rr = parseFloat(document.getElementById("labRR").value || "2.5");
      const winPct = parseFloat(document.getElementById("labWin").value || "45") / 100.0;

      const rAmt = cap * (riskPct / 100.0);
      const rPs = Math.abs(entry - stop);
      const qty = rPs > 0 ? Math.floor(Math.min(rAmt / rPs, cap / Math.max(entry, 0.01))) : 0;
      const posVal = qty * entry;
      const posW = cap > 0 ? (posVal / cap) * 100.0 : 0;
      const expectancyR = winPct * rr - (1 - winPct) * 1.0;
      const expectancyBrl = expectancyR * rAmt;
      const pf = (1 - winPct) > 0 ? (winPct * rr) / (1 - winPct) : 99;
      const dd5 = (1 - Math.pow(1 - riskPct / 100.0, 5)) * 100.0;

      const out = document.getElementById("labSizingOut");
      out.innerHTML = `
        <div class="sim-kpi"><div class="k-lbl">1R (Risco/Trade)</div><div class="k-val down">R$ ${rAmt.toLocaleString("pt-BR", {maximumFractionDigits:0})}</div></div>
        <div class="sim-kpi"><div class="k-lbl">Quantidade Exata</div><div class="k-val">${qty} ações</div></div>
        <div class="sim-kpi"><div class="k-lbl">Posição (% Capital)</div><div class="k-val">${posW.toFixed(1)}%</div></div>
        <div class="sim-kpi"><div class="k-lbl">Expectativa / Trade</div><div class="k-val ${expectancyR >= 0 ? "up" : "down"}">${expectancyR >= 0 ? "+" : ""}${expectancyR.toFixed(2)}R (R$ ${expectancyBrl.toFixed(0)})</div></div>
        <div class="sim-kpi"><div class="k-lbl">Profit Factor Teórico</div><div class="k-val ${pf >= 1.5 ? "up" : "down"}">${pf.toFixed(2)}</div></div>
        <div class="sim-kpi"><div class="k-lbl">Queda após 5 stops seguidos</div><div class="k-val ${dd5 > 12 ? "down" : ""}">-${dd5.toFixed(1)}%</div></div>
      `;
    };
    box.querySelectorAll("input").forEach((inp) => { inp.oninput = recalc; });
    recalc();
  }

  function wireRealReturnSimulator() {
    const box = document.getElementById("simRealLab");
    if (!box) return;
    const recalc = () => {
      const init = parseFloat(document.getElementById("labRInit").value || "100000");
      const nom = parseFloat(document.getElementById("labRNom").value || "14") / 100.0;
      const ipca = parseFloat(document.getElementById("labRIpca").value || "5") / 100.0;
      const cdi = parseFloat(document.getElementById("labRCdi").value || "11.5") / 100.0;
      const yrs = parseInt(document.getElementById("labRYears").value || "5", 10);

      const realRate = (1 + nom) / (1 + ipca) - 1;
      const spreadCdi = (1 + nom) / (1 + cdi) - 1;
      const endNom = init * Math.pow(1 + nom, yrs);
      const endReal = init * Math.pow(1 + realRate, yrs);
      const endCdi = init * Math.pow(1 + cdi, yrs);

      document.getElementById("labRealOut").innerHTML = `
        <div class="sim-kpi"><div class="k-lbl">Taxa Real (Acima IPCA)</div><div class="k-val ${realRate >= 0 ? "up" : "down"}">${(realRate * 100).toFixed(2)}% a.a.</div></div>
        <div class="sim-kpi"><div class="k-lbl">Prêmio vs CDI</div><div class="k-val ${spreadCdi >= 0 ? "up" : "down"}">${spreadCdi >= 0 ? "+" : ""}${(spreadCdi * 100).toFixed(2)}% a.a.</div></div>
        <div class="sim-kpi"><div class="k-lbl">Patrimônio Nominal (${yrs}a)</div><div class="k-val">R$ ${endNom.toLocaleString("pt-BR", {maximumFractionDigits:0})}</div></div>
        <div class="sim-kpi"><div class="k-lbl">Poder de Compra Real (${yrs}a)</div><div class="k-val up">R$ ${endReal.toLocaleString("pt-BR", {maximumFractionDigits:0})}</div></div>
        <div class="sim-kpi"><div class="k-lbl">Se ficasse 100% em CDI</div><div class="k-val muted">R$ ${endCdi.toLocaleString("pt-BR", {maximumFractionDigits:0})}</div></div>
      `;
    };
    box.querySelectorAll("input").forEach((inp) => { inp.oninput = recalc; });
    recalc();
  }

  function renderQuizHtml(quiz) {
    if (!quiz) return "";
    return `
      <div class="quiz-box" id="chapterQuiz">
        <div class="hb-meta-row"><span class="hb-pill hb-pill-amber">Checagem de Maestria</span></div>
        <strong style="font-size:14.5px;">${quiz.question}</strong>
        <div>
          ${quiz.options.map((opt, idx) => `<button class="quiz-opt" data-idx="${idx}">${String.fromCharCode(65 + idx)}) ${opt}</button>`).join("")}
        </div>
        <div class="quiz-feedback" id="quizFeedback"></div>
      </div>
    `;
  }

  function wireQuiz(quiz, chapterId) {
    if (!quiz) return;
    const box = document.getElementById("chapterQuiz");
    if (!box) return;
    const buttons = box.querySelectorAll(".quiz-opt");
    const fb = document.getElementById("quizFeedback");
    buttons.forEach((btn) => {
      btn.onclick = () => {
        const chosen = parseInt(btn.dataset.idx, 10);
        buttons.forEach((b, i) => {
          b.classList.remove("correct", "wrong");
          if (i === quiz.correct) b.classList.add("correct");
          else if (i === chosen && chosen !== quiz.correct) b.classList.add("wrong");
        });
        const ok = chosen === quiz.correct;
        fb.innerHTML = ok
          ? `<strong class="up">✓ Excelente!</strong> ${quiz.explanation}`
          : `<strong class="down">✕ Atenção:</strong> ${quiz.explanation}`;
        if (ok && !state.done[chapterId]) {
          state.done[chapterId] = true;
          saveDone();
          updateProgress();
          renderToc(document.getElementById("sideFilterInput").value);
          const doneBtn = document.getElementById("btnMarkDone");
          if (doneBtn) doneBtn.textContent = "✓ Capítulo Concluído";
        }
      };
    });
  }

  function openChapter(id) {
    const idx = chapters.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const ch = chapters[idx];
    state.currentView = "chapter";
    state.currentId = ch.id;
    window.location.hash = ch.id;

    const prev = idx > 0 ? chapters[idx - 1] : null;
    const next = idx < chapters.length - 1 ? chapters[idx + 1] : null;
    const isDone = !!state.done[ch.id];

    const root = document.getElementById("chapterRoot");
    root.innerHTML = `
      <div class="hb-meta-row">
        <span class="hb-pill">Capítulo ${ch.num} de ${chapters.length}</span>
        <span class="hb-pill hb-pill-green">${ch.level}</span>
        <span class="hb-pill">${ch.readTime} de leitura</span>
      </div>
      <h1>${ch.title}</h1>
      <p style="font-size:16px;color:var(--muted);margin-bottom:22px;">${ch.summary}</p>
      ${ch.html}
      ${renderQuizHtml(ch.quiz)}
      <div class="hb-chapter-nav">
        <div>
          ${prev ? `<button class="hb-btn" id="btnPrevCh">← Cap. ${prev.num}: ${prev.title.slice(0, 28)}…</button>` : ""}
        </div>
        <button class="hb-btn ${isDone ? "hb-btn-primary" : ""}" id="btnMarkDone">${isDone ? "✓ Capítulo Concluído" : "○ Marcar como Concluído"}</button>
        <div>
          ${next ? `<button class="hb-btn hb-btn-primary" id="btnNextCh">Cap. ${next.num}: ${next.title.slice(0, 28)}… →</button>` : `<button class="hb-btn hb-btn-primary" id="btnGoGloss">Ir para o Glossário A–Z →</button>`}
        </div>
      </div>
    `;

    document.getElementById("btnMarkDone").onclick = () => {
      state.done[ch.id] = !state.done[ch.id];
      saveDone();
      updateProgress();
      renderToc(document.getElementById("sideFilterInput").value);
      openChapter(ch.id);
    };
    if (prev) document.getElementById("btnPrevCh").onclick = () => openChapter(prev.id);
    if (next) document.getElementById("btnNextCh").onclick = () => openChapter(next.id);
    const goG = document.getElementById("btnGoGloss");
    if (goG) goG.onclick = () => openGlossary();

    renderOutline();
    wireSizingSimulator();
    wireRealReturnSimulator();
    wireQuiz(ch.quiz, ch.id);
    renderToc(document.getElementById("sideFilterInput").value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openGlossary(initialFilter = "") {
    state.currentView = "glossary";
    window.location.hash = "glossario";
    const root = document.getElementById("chapterRoot");
    root.innerHTML = `
      <div class="hb-meta-row"><span class="hb-pill hb-pill-green">Referência Rápida</span><span class="hb-pill">${glossary.length} termos</span></div>
      <h1>Glossário Completo A–Z do eco_workbench</h1>
      <p>Todos os conceitos técnicos, macroeconômicos, quantitativos e comportamentais usados no terminal, com indicação exata de onde encontrá-los.</p>
      <div style="margin:14px 0 18px;">
        <input type="text" id="glossFilterInput" value="${initialFilter}" placeholder="Filtrar termo, categoria ou aba (ex: ATR, Risco, Aba 4, IPCA)..." style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--border-hi);background:var(--surface);color:var(--text);font-size:14px;" />
      </div>
      <div id="glossContainer"></div>
    `;

    const draw = (q) => {
      const ql = (q || "").trim().toLowerCase();
      const filtered = glossary.filter(
        (g) => !ql || g.term.toLowerCase().includes(ql) || g.def.toLowerCase().includes(ql) || g.cat.toLowerCase().includes(ql) || g.tab.toLowerCase().includes(ql)
      );
      document.getElementById("glossContainer").innerHTML = filtered.map((g) => `
        <div class="gloss-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px;">
            <strong style="font-size:15px;">${g.term}</strong>
            <div style="display:flex;gap:6px;">
              <span class="hb-pill">${g.cat}</span>
              <span class="hb-pill hb-pill-green">${g.tab}</span>
            </div>
          </div>
          <div style="color:var(--text-soft);font-size:13.8px;">${g.def}</div>
        </div>
      `).join("") || `<p class="muted">Nenhum termo encontrado para "${q}".</p>`;
    };

    document.getElementById("glossFilterInput").oninput = (e) => draw(e.target.value);
    draw(initialFilter);
    document.getElementById("outlineList").innerHTML = `<li class="muted">Glossário filtrável (${glossary.length} itens)</li>`;
    renderToc(document.getElementById("sideFilterInput").value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setupGlobalSearch() {
    const modal = document.getElementById("searchModal");
    const input = document.getElementById("globalSearchInput");
    const results = document.getElementById("globalSearchResults");

    const open = () => {
      modal.classList.add("open");
      input.value = "";
      renderHits("");
      input.focus();
    };
    const renderHits = (q) => {
      const ql = (q || "").trim().toLowerCase();
      const hits = [];
      chapters.forEach((c) => {
        const plain = `${c.title} ${c.summary} ${c.html.replace(/<[^>]+>/g, " ")}`.toLowerCase();
        if (!ql || plain.includes(ql)) {
          hits.push({
            title: `Cap. ${c.num} · ${c.title}`,
            sub: c.summary,
            tag: c.level,
            go: () => openChapter(c.id),
          });
        }
      });
      glossary.forEach((g) => {
        if (ql && (`${g.term} ${g.def} ${g.cat}`).toLowerCase().includes(ql)) {
          hits.push({
            title: `Glossário · ${g.term}`,
            sub: g.def,
            tag: g.tab,
            go: () => openGlossary(g.term),
          });
        }
      });

      results.innerHTML = "";
      hits.slice(0, 14).forEach((h) => {
        const div = document.createElement("div");
        div.className = "hb-search-hit";
        div.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>${h.title}</strong>
            <span class="hb-pill">${h.tag}</span>
          </div>
          <div class="muted" style="font-size:12px;margin-top:3px;">${h.sub.slice(0, 130)}…</div>
        `;
        div.onclick = () => {
          modal.classList.remove("open");
          h.go();
        };
        results.appendChild(div);
      });
      if (!hits.length) {
        results.innerHTML = `<div style="padding:18px;color:var(--muted);">Nenhum resultado encontrado.</div>`;
      }
    };

    document.getElementById("btnOpenSearch").onclick = open;
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("open"); };
    input.oninput = () => renderHits(input.value);
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      } else if (e.key === "Escape") {
        modal.classList.remove("open");
      }
    });
  }

  function setupTheme() {
    const saved = localStorage.getItem(STORAGE_THEME) || "dark";
    const apply = (mode) => {
      document.body.classList.toggle("theme-paper", mode === "paper");
      document.getElementById("btnThemeToggle").textContent = mode === "paper" ? "🌙 Modo Escuro" : "☀ Modo Papel";
      localStorage.setItem(STORAGE_THEME, mode);
    };
    apply(saved);
    document.getElementById("btnThemeToggle").onclick = () => {
      const cur = localStorage.getItem(STORAGE_THEME) || "dark";
      apply(cur === "paper" ? "dark" : "paper");
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupTheme();
    setupGlobalSearch();
    updateProgress();

    document.getElementById("btnToggleSidebar").onclick = () => {
      document.getElementById("hbSidebar").classList.toggle("collapsed");
    };
    document.getElementById("sideFilterInput").oninput = (e) => renderToc(e.target.value);
    document.getElementById("btnShowGlossary").onclick = () => openGlossary();
    document.getElementById("btnResetProgress").onclick = () => {
      if (window.confirm("Resetar progresso de leitura do curso?")) {
        state.done = {};
        saveDone();
        updateProgress();
        renderToc(document.getElementById("sideFilterInput").value);
      }
    };

    const hash = window.location.hash.replace("#", "");
    if (hash === "glossario") openGlossary();
    else if (chapters.some((c) => c.id === hash)) openChapter(hash);
    else openChapter(chapters[0].id);
  });
})();
