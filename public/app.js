const wall = document.getElementById("wall");
const emptyHint = document.getElementById("empty-hint");
const input = document.getElementById("note-input");
const btnAdd = document.getElementById("btn-add");
const charCount = document.getElementById("char-count");
const errorMsg = document.getElementById("error-msg");
const deleteIdInput = document.getElementById("delete-id-input");
const btnDeleteById = document.getElementById("btn-delete-by-id");

function setError(text) {
  if (text) {
    errorMsg.textContent = text;
    errorMsg.hidden = false;
  } else {
    errorMsg.hidden = true;
  }
}

function formatTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("zh-CN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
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

function renderNotes(notes) {
  wall.innerHTML = "";
  emptyHint.hidden = notes.length > 0;

  notes.forEach((note, i) => {
    const article = document.createElement("article");
    article.className = `sticky ${stickyColorClass(i)}`;
    article.style.setProperty("--rotate", rotateDeg(note.id));
    article.setAttribute("role", "listitem");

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

    const time = document.createElement("span");
    time.className = "sticky-time";
    time.textContent = formatTime(note.createdAt);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-icon";
    del.setAttribute("aria-label", "删除便签");
    del.textContent = "撕掉";
    del.addEventListener("click", () =>
      deleteNote(note.id, { confirmMessage: "确定撕掉这条便签吗？" }),
    );

    meta.append(time, del);
    article.append(p, idRow, meta);
    wall.appendChild(article);
  });
}

async function loadNotes() {
  try {
    const res = await fetch("/api/notes");
    if (!res.ok) throw new Error("加载失败");
    const notes = await res.json();
    renderNotes(notes);
  } catch {
    setError("无法加载便签，请确认服务已启动。");
  }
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

loadNotes();
