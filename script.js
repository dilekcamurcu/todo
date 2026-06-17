const { createClient } = supabase;
const db = createClient(window.SUPABASE_URL, window.SUPABASE_KEY);

// --- Auth elemanları ---
const authView = document.getElementById("auth-view");
const todoView = document.getElementById("todo-view");
const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authSubmit = document.getElementById("auth-submit");
const authTitle = document.getElementById("auth-title");
const authError = document.getElementById("auth-error");
const authSwitchText = document.getElementById("auth-switch-text");
const authSwitchBtn = document.getElementById("auth-switch-btn");
const userEmailEl = document.getElementById("user-email");
const logoutBtn = document.getElementById("logout-btn");

// --- Todo elemanları ---
const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const countEl = document.getElementById("count");
const clearDoneBtn = document.getElementById("clear-done");
const filterButtons = document.querySelectorAll(".filter");

let todos = [];
let filter = "all";
let mode = "login"; // "login" | "signup"
let realtimeChannel = null;

/* ----------------------- Kimlik Doğrulama ----------------------- */

authSwitchBtn.addEventListener("click", () => {
  mode = mode === "login" ? "signup" : "login";
  authError.textContent = "";
  if (mode === "signup") {
    authTitle.textContent = "Kaydol";
    authSubmit.textContent = "Kaydol";
    authSwitchText.textContent = "Zaten hesabın var mı?";
    authSwitchBtn.textContent = "Giriş Yap";
  } else {
    authTitle.textContent = "Giriş Yap";
    authSubmit.textContent = "Giriş Yap";
    authSwitchText.textContent = "Hesabın yok mu?";
    authSwitchBtn.textContent = "Kaydol";
  }
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.textContent = "";
  authSubmit.disabled = true;

  const email = authEmail.value.trim();
  const password = authPassword.value;

  const { error } =
    mode === "signup"
      ? await db.auth.signUp({ email, password })
      : await db.auth.signInWithPassword({ email, password });

  authSubmit.disabled = false;

  if (error) {
    authError.textContent = cevirHata(error.message);
    return;
  }
  authForm.reset();
  // onAuthStateChange ekranı otomatik değiştirir
});

logoutBtn.addEventListener("click", async () => {
  await db.auth.signOut();
});

function cevirHata(msg) {
  if (/Invalid login credentials/i.test(msg)) return "E-posta veya şifre hatalı.";
  if (/already registered/i.test(msg)) return "Bu e-posta zaten kayıtlı.";
  if (/at least 6/i.test(msg)) return "Şifre en az 6 karakter olmalı.";
  return msg;
}

// Oturum durumunu dinle ve ekranı güncelle
db.auth.onAuthStateChange((_event, session) => {
  if (session) {
    showApp(session.user);
  } else {
    showAuth();
  }
});

function showAuth() {
  if (realtimeChannel) {
    db.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  todos = [];
  todoView.hidden = true;
  authView.hidden = false;
}

function showApp(user) {
  authView.hidden = true;
  todoView.hidden = false;
  userEmailEl.textContent = user.email;
  subscribeRealtime();
  load();
}

/* ----------------------- Görevler ----------------------- */

async function load() {
  const { data, error } = await db
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return showError("Görevler yüklenemedi: " + error.message);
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
  // user_id veritabanında auth.uid() ile otomatik atanır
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

function subscribeRealtime() {
  if (realtimeChannel) return;
  realtimeChannel = db
    .channel("todos-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "todos" }, load)
    .subscribe();
}
