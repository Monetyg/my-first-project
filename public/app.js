const wall = document.getElementById("wall");
const emptyHint = document.getElementById("empty-hint");
const input = document.getElementById("note-input");
const btnAdd = document.getElementById("btn-add");
const charCount = document.getElementById("char-count");
const errorMsg = document.getElementById("error-msg");
const deleteIdInput = document.getElementById("delete-id-input");
const btnDeleteById = document.getElementById("btn-delete-by-id");
const btnDeleteAll = document.getElementById("btn-delete-all");
const filterAllBtn = document.getElementById("filter-all");
const filterTodayBtn = document.getElementById("filter-today");
const filterHint = document.getElementById("filter-hint");

/** @type {"all"|"today"} */
let dateFilterMode = "all";
/** @type {{ id: string; text: string; createdAt: string }[]} */
let cachedNotes = [];

function setError(text) {
  if (text) {
    errorMsg.textContent = text;
    errorMsg.hidden = false;
  } else {
    errorMsg.hidden = true;
  }
}

/** 创建时间是否落在「本地日历上的今天」（与筛选「今天」一致） */
function isCreatedOnLocalToday(iso) {
  try {
    const d = new Date(iso);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
}

function getFilteredNotes(notes) {
  if (dateFilterMode !== "today") return notes;
  return notes.filter((n) => isCreatedOnLocalToday(n.createdAt));
}

function formatTodayHintLine() {
  const now = new Date();
  return now.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

function updateFilterUi() {
  const onToday = dateFilterMode === "today";
  filterAllBtn.classList.toggle("segment-btn-active", !onToday);
  filterTodayBtn.classList.toggle("segment-btn-active", onToday);
  if (onToday) {
    filterHint.hidden = false;
    filterHint.textContent = `「今天」指本机时区的当天 · 当前日历日：${formatTodayHintLine()}`;
  } else {
    filterHint.hidden = true;
  }
}

function formatNoteDateParts(iso) {
  try {
    const d = new Date(iso);
    return {
      dateLine: d.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      weekday: d.toLocaleDateString("zh-CN", { weekday: "long" }),
      timeLine: d.toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    };
  } catch {
    return { dateLine: "", weekday: "", timeLine: "" };
  }
}

function stickyColorClass(index) {
  return `sticky-c${index % 5}`;
}

function rotateDeg(seed) {
  const n = seed.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return `${((n % 7) - 3) * 0.8}deg`;
}

function formatIdPreview(id) {
  if (id.length <= 22) return id;
  return `${id.slice(0, 18)}…`;
}

async function copyNoteId(id, buttonEl) {
  setError("");
  try {
    await navigator.clipboard.writeText(id);
    const prev = buttonEl.textContent;
    buttonEl.textContent = "已复制";
    setTimeout(() => {
      buttonEl.textContent = prev;
    }, 1400);
  } catch {
    setError("无法自动复制，请手动选中便签上的 ID 复制。");
  }
}

function renderNotes(filteredNotes) {
  wall.innerHTML = "";
  const total = cachedNotes.length;
  const hasRows = filteredNotes.length > 0;
  emptyHint.hidden = hasRows;

  if (!hasRows) {
    if (total > 0 && dateFilterMode === "today") {
      emptyHint.textContent =
        "今天还没有便签。切换到「全部」可查看其它日期的记录。";
    } else {
      emptyHint.textContent = "还没有便签，在上方写一条贴上墙吧。";
    }
  }

  if (btnDeleteAll) {
    btnDeleteAll.disabled = total === 0;
  }

  filteredNotes.forEach((note, i) => {
    const article = document.createElement("article");
    article.className = `sticky ${stickyColorClass(i)}`;
    article.style.setProperty("--rotate", rotateDeg(note.id));
    article.setAttribute("role", "listitem");

    const dt = document.createElement("div");
    dt.className = "sticky-datetime";
    const parts = formatNoteDateParts(note.createdAt);
    const datePrimary = document.createElement("div");
    datePrimary.className = "sticky-date-line";
    const dateMain = document.createElement("span");
    dateMain.className = "sticky-date-main";
    dateMain.textContent = parts.dateLine;
    const dateWeek = document.createElement("span");
    dateWeek.className = "sticky-date-week";
    dateWeek.textContent = parts.weekday ? ` ${parts.weekday}` : "";
    datePrimary.append(dateMain, dateWeek);
    const timeLine = document.createElement("div");
    timeLine.className = "sticky-time-line";
    timeLine.textContent = parts.timeLine;
    dt.append(datePrimary, timeLine);

    const p = document.createElement("p");
    p.className = "sticky-text";
    p.textContent = note.text;

    const idRow = document.createElement("div");
    idRow.className = "sticky-id-row";

    const idSpan = document.createElement("span");
    idSpan.className = "sticky-id-text";
    idSpan.title = note.id;
    idSpan.textContent = formatIdPreview(note.id);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-copy-id";
    copyBtn.textContent = "复制 ID";
    copyBtn.addEventListener("click", () => copyNoteId(note.id, copyBtn));

    idRow.append(idSpan, copyBtn);

    const meta = document.createElement("div");
    meta.className = "sticky-meta";

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-icon";
    del.setAttribute("aria-label", "删除便签");
    del.textContent = "撕掉";
    del.addEventListener("click", () =>
      deleteNote(note.id, { confirmMessage: "确定撕掉这条便签吗？" }),
    );

    meta.append(del);
    article.append(dt, p, idRow, meta);
    wall.appendChild(article);
  });
}

function refreshWall() {
  renderNotes(getFilteredNotes(cachedNotes));
}

async function loadNotes() {
  try {
    const res = await fetch("/api/notes");
    if (!res.ok) throw new Error("加载失败");
    cachedNotes = await res.json();
    refreshWall();
  } catch {
    setError("无法加载便签，请确认服务已启动。");
  }
}

function setDateFilter(mode) {
  if (mode !== "all" && mode !== "today") return;
  dateFilterMode = mode;
  updateFilterUi();
  refreshWall();
}

async function addNote() {
  setError("");
  const text = input.value.trim();
  if (!text) {
    setError("请先输入内容。");
    return;
  }
  btnAdd.disabled = true;
  try {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "保存失败");
      return;
    }
    input.value = "";
    charCount.textContent = "0";
    await loadNotes();
  } catch {
    setError("网络错误，请稍后重试。");
  } finally {
    btnAdd.disabled = false;
  }
}

async function deleteNote(id, options = {}) {
  const msg = options.confirmMessage;
  if (typeof msg === "string" && !window.confirm(msg)) {
    return;
  }
  setError("");
  try {
    const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.status === 404) {
      setError("该 ID 没有对应便签，列表已刷新。");
      await loadNotes();
      return;
    }
    if (!res.ok) throw new Error();
    await loadNotes();
  } catch {
    setError("删除失败，请重试。");
  }
}

async function deleteNoteBySpecifiedId() {
  setError("");
  const raw = deleteIdInput.value.trim();
  if (!raw) {
    setError("请先输入要删除的便签 ID。");
    deleteIdInput.focus();
    return;
  }
  if (
    !window.confirm(
      `确定删除 ID 为下列内容的便签吗？\n\n${raw}\n\n删除后不可恢复。`,
    )
  ) {
    return;
  }
  btnDeleteById.disabled = true;
  try {
    const res = await fetch(`/api/notes/${encodeURIComponent(raw)}`, {
      method: "DELETE",
    });
    if (res.status === 404) {
      const errBody = await res.json().catch(() => ({}));
      setError(errBody.error || "没有找到该 ID 的便签。");
      await loadNotes();
      return;
    }
    if (!res.ok) throw new Error();
    deleteIdInput.value = "";
    await loadNotes();
  } catch {
    setError("删除失败，请重试。");
  } finally {
    btnDeleteById.disabled = false;
  }
}

async function deleteAllNotes() {
  setError("");
  if (
    !window.confirm(
      "确定清空墙上全部便签吗？\n\n数据库中的记录将被删除，且不可恢复。",
    )
  ) {
    return;
  }
  btnDeleteAll.disabled = true;
  try {
    const res = await fetch("/api/notes/all", { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "清空失败");
      return;
    }
    deleteIdInput.value = "";
    await loadNotes();
  } catch {
    setError("网络错误，清空失败。");
  } finally {
    btnDeleteAll.disabled = false;
  }
}

input.addEventListener("input", () => {
  charCount.textContent = String(input.value.length);
});

btnAdd.addEventListener("click", addNote);

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    addNote();
  }
});

btnDeleteById.addEventListener("click", deleteNoteBySpecifiedId);

deleteIdInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    deleteNoteBySpecifiedId();
  }
});

btnDeleteAll.addEventListener("click", deleteAllNotes);

filterAllBtn.addEventListener("click", () => setDateFilter("all"));
filterTodayBtn.addEventListener("click", () => setDateFilter("today"));

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    refreshWall();
  }
});

updateFilterUi();
loadNotes();
