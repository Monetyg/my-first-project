const path = require("path");
const express = require("express");
const {
  listNotes,
  insertNote,
  deleteNoteById,
  deleteAllNotes,
} = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "64kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/notes", (_req, res) => {
  try {
    res.json(listNotes());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "读取便签失败" });
  }
});

app.post("/api/notes", (req, res) => {
  const text =
    typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "内容不能为空" });
  }
  const note = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    text: text.slice(0, 2000),
    createdAt: new Date().toISOString(),
  };
  try {
    insertNote(note);
    res.status(201).json(note);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "保存便签失败" });
  }
});

app.delete("/api/notes/all", (_req, res) => {
  try {
    const deleted = deleteAllNotes();
    res.json({ deleted });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "清空便签失败" });
  }
});

app.delete("/api/notes/:id", (req, res) => {
  const id = req.params.id;
  try {
    const removed = deleteNoteById(id);
    if (!removed) {
      return res.status(404).json({ error: "便签不存在" });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "删除便签失败" });
  }
});

app.listen(PORT, () => {
  console.log(`便签墙运行在 http://localhost:${PORT}`);
});
