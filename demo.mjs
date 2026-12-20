import assert from "node:assert/strict";
import Note from "./BACKEND/src/models/Note.js";
import * as controllers from "./BACKEND/src/controllers/notesController.js";

// Run the same workflow against a temporary in-memory store or the local API.
const live = process.argv.includes("--live");
const notes = new Map();
if (!live) {
  Note.prototype.save = async function () {
    await this.validate();
    notes.set(this.id, this);
    return this;
  };
  Note.find = () => ({ sort: () => [...notes.values()].reverse() });
  Note.findById = id => notes.get(id);
  Note.findByIdAndUpdate = (id, data) => notes.get(id)?.set(data);
  Note.findByIdAndDelete = id => {
    const note = notes.get(id);
    notes.delete(id);
    return note;
  };
}

async function request(method, id = "", body) {
  const path = "/api/notes" + (id ? "/" + id : "");
  let status, result;
  if (live) {
    const response = await fetch("http://localhost:5001" + path, {
      method, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json" },
    });
    status = response.status;
    result = await response.json();
  } else {
    const handler = {
      POST: controllers.createANote, PUT: controllers.updateANote,
      GET: id ? controllers.getANote : controllers.getAllNotes,
      DELETE: controllers.deleteANote,
    }[method];
    await handler({ params: { id }, body }, {
      status(code) { status = code; return this; },
      json(value) { result = JSON.parse(JSON.stringify(value)); },
    });
  }
  console.log(method, path, status);
  assert.equal(status, method === "POST" ? 201 : 200);
  return result;
}

console.log(live ? "Local HTTP API" : "Offline controllers with simulated storage");
const draft = { title: "Demo " + Date.now(), content: "Bring slides" };
const { _id: id } = await request("POST", "", draft);
assert.match(id, /^[a-f0-9]{24}$/i);
try {
  assert.equal((await request("GET", id)).title, draft.title);
  assert.ok((await request("GET")).some(note => note._id === id));
  const edited = { ...draft, content: "Bring slides and projector" };
  assert.equal((await request("PUT", id, edited)).content, edited.content);
  assert.equal((await request("GET", id)).content, edited.content);
} finally {
  await request("DELETE", id);
}
assert.ok(!(await request("GET")).some(note => note._id === id));
console.log("Passed creation, retrieval, editing and removal");
