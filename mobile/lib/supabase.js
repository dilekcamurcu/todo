import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

// Web uygulamasıyla aynı Supabase projesi.
// publishable (anon) anahtar istemcide kullanılmak için tasarlanmıştır,
// gerçek koruma RLS kuralları ile sağlanır.
const SUPABASE_URL = "https://viroagwparvfyxmaktru.supabase.co";
const SUPABASE_KEY = "sb_publishable_LPqPjVo3-jWpPzLXXQP_Sg_yzLKTmqS";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
