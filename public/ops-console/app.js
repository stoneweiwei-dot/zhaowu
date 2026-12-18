(function () {
  "use strict";

  var SYDNEY_FORMATTER = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  var CATEGORY_LABELS = {
    pr: "PR",
    publish: "發布",
    spend: "支出",
    ops: "營運",
  };

  var CARD_STATUS_LABELS = {
    pending: "待拍板",
    approved: "已同意",
    skipped: "已略過",
    done: "已完成",
  };

  var TEAM_STATUS_LABELS = {
    running: "執行中",
    idle: "待命",
    waiting: "等待中",
    error: "異常",
    paused: "已暫停",
  };

  var els = {
    loadingPanel: document.getElementById("loading-panel"),
    loginPanel: document.getElementById("login-panel"),
    consolePanel: document.getElementById("console-panel"),
    refreshBtn: document.getElementById("refresh-btn"),
    updatedAt: document.getElementById("updated-at"),
    loginForm: document.getElementById("login-form"),
    ownerKeyInput: document.getElementById("owner-key-input"),
    loginSubmitBtn: document.getElementById("login-submit-btn"),
    loginError: document.getElementById("login-error"),
    errorBanner: document.getElementById("console-error-banner"),
    pendingCount: document.getElementById("pending-count"),
    decideFeedback: document.getElementById("decide-feedback"),
    cardsList: document.getElementById("cards-list"),
    teamList: document.getElementById("team-list"),
    assignForm: document.getElementById("assign-form"),
    assignInput: document.getElementById("assign-input"),
    assignCount: document.getElementById("assign-count"),
    assignSubmitBtn: document.getElementById("assign-submit-btn"),
    assignFeedback: document.getElementById("assign-feedback"),
  };

  var state = {
    cards: [],
    team: [],
    busyCardIds: {},
  };

  function formatSydney(iso) {
    if (!iso) return "尚未更新";
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "尚未更新";
    return SYDNEY_FORMATTER.format(date) + " (Sydney)";
  }

  function safeHttpUrl(raw) {
    if (!raw) return "";
    try {
      var parsed = new URL(String(raw));
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function setView(mode) {
    els.loadingPanel.hidden = mode !== "loading";
    els.loginPanel.hidden = mode !== "login";
    els.consolePanel.hidden = mode !== "console";
    els.refreshBtn.hidden = mode !== "console";
    if (mode !== "console") {
      els.updatedAt.hidden = true;
    }
  }

  function showFeedback(el, text, variant) {
    if (!text) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = text;
    el.className = "feedback" + (variant ? " feedback-" + variant : "");
  }

  function createEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderCards() {
    els.cardsList.textContent = "";
    var sorted = state.cards.slice().sort(function (a, b) {
      var ap = a.status === "pending" ? 0 : 1;
      var bp = b.status === "pending" ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0);
    });

    var pendingTotal = sorted.filter(function (c) { return c.status === "pending"; }).length;
    els.pendingCount.textContent = pendingTotal + " 待處理";

    if (sorted.length === 0) {
      els.cardsList.appendChild(createEl("div", "card muted", "目前沒有決策卡。"));
      return;
    }

    sorted.forEach(function (card) {
      var cardEl = createEl("article", "card" + (card.status !== "pending" ? " card-resolved" : ""));
      cardEl.dataset.cardId = card.id;

      var top = createEl("div", "card-top");
      top.appendChild(createEl("span", "badge badge-cat", CATEGORY_LABELS[card.category] || card.category || "營運"));
      top.appendChild(createEl("span", "badge badge-" + (card.status || "pending"), CARD_STATUS_LABELS[card.status] || card.status));
      cardEl.appendChild(top);

      cardEl.appendChild(createEl("h3", "card-title", card.title || ""));
      if (card.summary) {
        cardEl.appendChild(createEl("p", "card-summary", card.summary));
      }

      var href = safeHttpUrl(card.ref_url);
      if (href) {
        var link = createEl("a", "card-link", "查看參考連結 →");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        cardEl.appendChild(link);
      }

      if (card.status === "pending") {
        var actions = createEl("div", "card-actions");
        var isBusy = Boolean(state.busyCardIds[card.id]);

        var approveBtn = createEl("button", "btn btn-vermilion", isBusy ? "處理中…" : "同意執行");
        approveBtn.type = "button";
        approveBtn.disabled = isBusy;
        approveBtn.addEventListener("click", function () {
          submitDecision(card.id, "approve");
        });

        var skipBtn = createEl("button", "btn btn-outline", "略過");
        skipBtn.type = "button";
        skipBtn.disabled = isBusy;
        skipBtn.addEventListener("click", function () {
          submitDecision(card.id, "skip");
        });

        actions.appendChild(approveBtn);
        actions.appendChild(skipBtn);
        cardEl.appendChild(actions);
      } else {
        var metaParts = [];
        if (card.decided_by) metaParts.push("決策：" + card.decided_by);
        if (card.decided_at) metaParts.push(formatSydney(card.decided_at));
        if (card.result_note) metaParts.push(card.result_note);
        if (metaParts.length > 0) {
          cardEl.appendChild(createEl("p", "card-decision-meta", metaParts.join(" · ")));
        }
      }

      els.cardsList.appendChild(cardEl);
    });
  }

  function renderTeam() {
    els.teamList.textContent = "";
    if (state.team.length === 0) {
      els.teamList.appendChild(createEl("div", "team-card muted", "尚無 AI 團隊狀態資料。"));
      return;
    }

    state.team.forEach(function (member) {
      var row = createEl("article", "team-card");
      row.dataset.memberId = member.id;

      var top = createEl("div", "team-top");
      var identity = createEl("div", "team-identity");
      identity.appendChild(createEl("span", "team-name", member.display_name || member.id));
      if (member.role) {
        identity.appendChild(createEl("span", "team-role", member.role));
      }
      top.appendChild(identity);
      top.appendChild(
        createEl(
          "span",
          "badge badge-" + (member.status || "idle"),
          TEAM_STATUS_LABELS[member.status] || member.status || "待命"
        )
      );
      row.appendChild(top);

      if (member.current_task) {
        row.appendChild(createEl("p", "team-task", "目前任務：" + member.current_task));
      }
      if (member.progress_note) {
        row.appendChild(createEl("p", "team-note", member.progress_note));
      }
      if (member.quota_note) {
        row.appendChild(createEl("p", "team-note", "額度：" + member.quota_note));
      }
      row.appendChild(createEl("p", "team-time", "最後更新：" + formatSydney(member.updated_at)));
      els.teamList.appendChild(row);
    });
  }

  async function readJsonSafe(response) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  async function hasExistingSession() {
    try {
      var res = await fetch("/api/owner-session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return null;
      var body = await readJsonSafe(res);
      if (body && typeof body.authenticated === "boolean") {
        return body.authenticated;
      }
      return null;
    } catch {
      return null;
    }
  }

  async function loadConsole(options) {
    var skipSessionProbe = Boolean(options && options.skipSessionProbe);
    els.refreshBtn.disabled = true;
    els.refreshBtn.textContent = "更新中…";
    els.errorBanner.hidden = true;

    try {
      if (!skipSessionProbe) {
        var authed = await hasExistingSession();
        if (authed === false) {
          setView("login");
          return;
        }
      }

      var res = await fetch("/api/owner/console", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (res.status === 401) {
        setView("login");
        return;
      }

      var body = await readJsonSafe(res);
      setView("console");

      if (!res.ok || !body || body.ok === false) {
        var errCode = body && body.error;
        els.errorBanner.hidden = false;
        els.errorBanner.textContent =
          errCode === "tables_missing"
            ? "資料表尚未建立，請先執行 Supabase migration。"
            : (body && body.message) || "無法讀取總控資料，請稍後再試。";
        state.cards = [];
        state.team = [];
        renderCards();
        renderTeam();
        return;
      }

      state.cards = Array.isArray(body.cards) ? body.cards : [];
      state.team = Array.isArray(body.team) ? body.team : [];
      els.updatedAt.hidden = false;
      els.updatedAt.textContent = "最後更新：" + formatSydney(body.updatedAt);
      renderCards();
      renderTeam();
    } catch {
      setView("console");
      els.errorBanner.hidden = false;
      els.errorBanner.textContent = "網路連線異常，請按「重新整理」再試一次。";
    } finally {
      els.refreshBtn.disabled = false;
      els.refreshBtn.textContent = "重新整理";
    }
  }

  async function submitLogin(event) {
    event.preventDefault();
    var key = els.ownerKeyInput.value;
    if (!key) return;

    showFeedback(els.loginError, "", "error");
    els.loginSubmitBtn.disabled = true;
    els.loginSubmitBtn.textContent = "驗證中…";

    try {
      var res = await fetch("/api/owner/console/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: key }),
      });
      var body = await readJsonSafe(res);
      if (!res.ok || !body || !body.ok) {
        var msg =
          res.status === 429
            ? "嘗試次數過多，請稍後再試。"
            : res.status === 401
            ? "站長金鑰不正確。"
            : "登入服務暫時無法使用，請稍後再試。";
        showFeedback(els.loginError, msg, "error");
        return;
      }
      els.ownerKeyInput.value = "";
      setView("loading");
      await loadConsole({ skipSessionProbe: true });
    } catch {
      showFeedback(els.loginError, "網路異常，無法完成驗證。", "error");
    } finally {
      els.loginSubmitBtn.disabled = false;
      els.loginSubmitBtn.textContent = "進入總控";
    }
  }

  async function submitDecision(cardId, action) {
    state.busyCardIds[cardId] = true;
    renderCards();
    showFeedback(els.decideFeedback, "", "");

    try {
      var res = await fetch("/api/owner/console/decide", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ card_id: cardId, action: action }),
      });
      if (res.status === 401) {
        setView("login");
        return;
      }
      var body = await readJsonSafe(res);
      if (!res.ok || !body || !body.ok) {
        showFeedback(
          els.decideFeedback,
          (body && body.error === "tables_missing") ? "資料表尚未建立" : "操作失敗，請重新整理後再試。",
          "error"
        );
        return;
      }

      if (body.card) {
        state.cards = state.cards.map(function (c) {
          return c.id === body.card.id ? body.card : c;
        });
      }
      var actionLabel = action === "approve" ? "已同意執行" : "已略過";
      if (body.webhook_sent) {
        showFeedback(els.decideFeedback, actionLabel + "，並已通知總管。", "");
      } else if (body.reason === "webhook_env_not_configured") {
        showFeedback(els.decideFeedback, actionLabel + "（已更新資料庫；尚未設定 GROK_WEBHOOK_URL）。", "warn");
      } else {
        showFeedback(els.decideFeedback, actionLabel + "（已更新資料庫；Webhook 通知未送達）。", "warn");
      }
    } catch {
      showFeedback(els.decideFeedback, "網路異常，無法送出決策。", "error");
    } finally {
      delete state.busyCardIds[cardId];
      renderCards();
    }
  }

  async function submitAssign(event) {
    event.preventDefault();
    var text = els.assignInput.value.trim();
    if (!text) return;

    els.assignSubmitBtn.disabled = true;
    els.assignSubmitBtn.textContent = "送出中…";
    showFeedback(els.assignFeedback, "", "");

    try {
      var res = await fetch("/api/owner/console/assign", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text }),
      });
      if (res.status === 401) {
        setView("login");
        return;
      }
      var body = await readJsonSafe(res);
      if (body && body.ok && body.webhook_sent) {
        els.assignInput.value = "";
        els.assignCount.textContent = "0 / 500";
        showFeedback(els.assignFeedback, "已指派給 AI 團隊。", "");
        return;
      }
      if (body && body.reason === "webhook_env_not_configured") {
        showFeedback(els.assignFeedback, "尚未設定 GROK_WEBHOOK_URL，指令尚未轉送。", "warn");
        return;
      }
      showFeedback(els.assignFeedback, "指派送出失敗，請稍後再試。", "error");
    } catch {
      showFeedback(els.assignFeedback, "網路異常，無法送出指派。", "error");
    } finally {
      els.assignSubmitBtn.disabled = false;
      els.assignSubmitBtn.textContent = "送出";
    }
  }

  els.refreshBtn.addEventListener("click", function () {
    loadConsole({ skipSessionProbe: true });
  });
  els.loginForm.addEventListener("submit", submitLogin);
  els.assignForm.addEventListener("submit", submitAssign);
  els.assignInput.addEventListener("input", function () {
    els.assignCount.textContent = els.assignInput.value.length + " / 500";
  });

  setView("loading");
  loadConsole({ skipSessionProbe: false });
})();
