const { createClient } = supabase;
const db = createClient(window.SUPABASE_URL, window.SUPABASE_KEY);

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const countEl = document.getElementById("count");
const clearDoneBtn = document.getElementById("clear-done");
const filterButtons = document.querySelectorAll(".filter");

let todos = [];
let filter = "all";

async function load() {
  const { data, error } = await db
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showError("Görevler yüklenemedi: " + error.message);
    return;
  }
  todos = data;
  render();
}

function showError(msg) {
  list.innerHTML = "";
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = msg;
  list.appendChild(li);
}

function render() {
  list.innerHTML = "";

  const visible = todos.filter((t) => {
    if (filter === "active") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  if (visible.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Henüz görev yok.";
    list.appendChild(li);
  }

  visible.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.done ? " done" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.done;
    checkbox.addEventListener("change", () => toggle(todo));

    const span = document.createElement("span");
    span.textContent = todo.text;

    const del = document.createElement("button");
    del.className = "delete";
    del.textContent = "×";
    del.title = "Sil";
    del.addEventListener("click", () => remove(todo.id));

    li.append(checkbox, span, del);
    list.appendChild(li);
  });

  const remaining = todos.filter((t) => !t.done).length;
  countEl.textContent = `${remaining} görev kaldı`;
}

async function addTodo(text) {
  const { error } = await db.from("todos").insert({ text });
  if (error) return showError("Eklenemedi: " + error.message);
  await load();
}

async function toggle(todo) {
  const { error } = await db
    .from("todos")
    .update({ done: !todo.done })
    .eq("id", todo.id);
  if (error) return showError("Güncellenemedi: " + error.message);
  await load();
}

async function remove(id) {
  const { error } = await db.from("todos").delete().eq("id", id);
  if (error) return showError("Silinemedi: " + error.message);
  await load();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  input.focus();
  await addTodo(text);
});

clearDoneBtn.addEventListener("click", async () => {
  const { error } = await db.from("todos").delete().eq("done", true);
  if (error) return showError("Temizlenemedi: " + error.message);
  await load();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    filter = btn.dataset.filter;
    render();
  });
});

// Başka bir cihaz/sekme değişiklik yaptığında otomatik güncelle
db.channel("todos-changes")
  .on("postgres_changes", { event: "*", schema: "public", table: "todos" }, load)
  .subscribe();

load();
