import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { supabase } from "./lib/supabase";

// Uygulama ön plandayken oturum token'ını otomatik yenile.
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color="#6366f1" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      {session ? <TodoScreen session={session} /> : <AuthScreen />}
    </SafeAreaView>
  );
}

/* ----------------------- Giriş / Kayıt ----------------------- */

function AuthScreen() {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signup = mode === "signup";

  async function submit() {
    setError("");
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalı.");
      return;
    }
    setBusy(true);
    const creds = { email: email.trim(), password };
    const { error } = signup
      ? await supabase.auth.signUp(creds)
      : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) setError(cevirHata(error.message));
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.center, { flex: 1, padding: 24 }]}
    >
      <View style={styles.card}>
        <Text style={styles.title}>{signup ? "Kaydol" : "Giriş Yap"}</Text>

        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor="#9ca3af"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Şifre (en az 6 karakter)"
          placeholderTextColor="#9ca3af"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, busy && { opacity: 0.6 }]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>{signup ? "Kaydol" : "Giriş Yap"}</Text>
          )}
        </TouchableOpacity>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.switchRow}>
          <Text style={styles.muted}>
            {signup ? "Zaten hesabın var mı?" : "Hesabın yok mu?"}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setMode(signup ? "login" : "signup");
              setError("");
            }}
          >
            <Text style={styles.link}>{signup ? "Giriş Yap" : "Kaydol"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function cevirHata(msg) {
  if (/Invalid login credentials/i.test(msg)) return "E-posta veya şifre hatalı.";
  if (/already registered/i.test(msg)) return "Bu e-posta zaten kayıtlı.";
  if (/at least 6/i.test(msg)) return "Şifre en az 6 karakter olmalı.";
  return msg;
}

/* ----------------------- Görevler ----------------------- */

function TodoScreen({ session }) {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");

  async function load() {
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setTodos(data);
  }

  useEffect(() => {
    load();
    const channel = supabase
      .channel("todos-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "todos" },
        load
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  async function add() {
    const t = text.trim();
    if (!t) return;
    setText("");
    await supabase.from("todos").insert({ text: t });
    await load();
  }

  async function toggle(todo) {
    await supabase.from("todos").update({ done: !todo.done }).eq("id", todo.id);
    await load();
  }

  async function remove(id) {
    await supabase.from("todos").delete().eq("id", id);
    await load();
  }

  async function clearDone() {
    await supabase.from("todos").delete().eq("done", true);
    await load();
  }

  const visible = todos.filter((t) => {
    if (filter === "active") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });
  const remaining = todos.filter((t) => !t.done).length;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <View style={styles.container}>
        <View style={styles.topbar}>
          <Text style={styles.title}>Yapılacaklar</Text>
          <View style={styles.userBox}>
            <Text style={styles.muted} numberOfLines={1}>
              {session.user.email}
            </Text>
            <TouchableOpacity
              style={styles.logout}
              onPress={() => supabase.auth.signOut()}
            >
              <Text style={styles.logoutText}>Çıkış</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginTop: 0 }]}
            placeholder="Yeni görev ekle..."
            placeholderTextColor="#9ca3af"
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            returnKeyType="done"
          />
          <TouchableOpacity style={styles.addBtn} onPress={add}>
            <Text style={styles.primaryBtnText}>Ekle</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filters}>
          {[
            ["all", "Tümü"],
            ["active", "Aktif"],
            ["done", "Tamamlanan"],
          ].map(([key, label]) => (
            <TouchableOpacity
              key={key}
              style={[styles.filter, filter === key && styles.filterActive]}
              onPress={() => setFilter(key)}
            >
              <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={visible}
          keyExtractor={(item) => String(item.id)}
          style={{ flex: 1 }}
          ListEmptyComponent={<Text style={styles.empty}>Henüz görev yok.</Text>}
          renderItem={({ item }) => (
            <View style={styles.todoItem}>
              <Pressable
                style={[styles.checkbox, item.done && styles.checkboxDone]}
                onPress={() => toggle(item)}
              >
                {item.done && <Text style={styles.check}>✓</Text>}
              </Pressable>
              <Text style={[styles.todoText, item.done && styles.todoTextDone]}>
                {item.text}
              </Text>
              <TouchableOpacity onPress={() => remove(item.id)} hitSlop={10}>
                <Text style={styles.delete}>×</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        <View style={styles.footer}>
          <Text style={styles.muted}>{remaining} görev kaldı</Text>
          <TouchableOpacity onPress={clearDone}>
            <Text style={styles.link}>Tamamlananları temizle</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ----------------------- Stiller ----------------------- */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f3f4f6" },
  center: { justifyContent: "center", alignItems: "center" },
  container: { flex: 1, padding: 20 },

  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },

  title: { fontSize: 22, fontWeight: "700", color: "#1f2937" },

  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#1f2937",
    backgroundColor: "#fff",
    marginTop: 12,
  },

  primaryBtn: {
    backgroundColor: "#6366f1",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 14,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },

  error: { color: "#ef4444", marginTop: 12, textAlign: "center" },

  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
  },
  muted: { color: "#6b7280", fontSize: 13 },
  link: { color: "#6366f1", fontWeight: "600", fontSize: 13 },

  topbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  userBox: { flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "55%" },
  logout: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logoutText: { color: "#6b7280", fontSize: 13 },

  formRow: { flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 16 },
  addBtn: {
    backgroundColor: "#6366f1",
    borderRadius: 8,
    paddingHorizontal: 20,
    height: 48,
    justifyContent: "center",
  },

  filters: { flexDirection: "row", gap: 6, marginBottom: 14 },
  filter: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fff",
    alignItems: "center",
  },
  filterActive: { backgroundColor: "#eef2ff", borderColor: "#6366f1" },
  filterText: { color: "#6b7280", fontSize: 13 },
  filterTextActive: { color: "#4f46e5", fontWeight: "700" },

  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#9ca3af",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxDone: { backgroundColor: "#6366f1", borderColor: "#6366f1" },
  check: { color: "#fff", fontSize: 14, fontWeight: "700" },
  todoText: { flex: 1, fontSize: 16, color: "#1f2937" },
  todoTextDone: { textDecorationLine: "line-through", color: "#9ca3af" },
  delete: { color: "#ef4444", fontSize: 24, lineHeight: 24, paddingHorizontal: 4 },

  empty: { textAlign: "center", color: "#9ca3af", paddingVertical: 24 },

  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
});
