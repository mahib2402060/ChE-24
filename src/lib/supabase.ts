import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY).');
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export async function logEditHistory(
  section: string,
  action: 'created' | 'updated' | 'deleted',
  itemTitle: string,
  editedBy: string
): Promise<void> {
  try {
    await supabase.from('edit_history').insert({
      section,
      action,
      item_title: itemTitle.slice(0, 120),
      edited_by: editedBy || 'CR',
    });
  } catch {
    // Non-blocking audit log
  }
}

const VOTER_TOKEN_KEY = 'classhub_voter_token_v1';

export function getVoterToken(): string {
  try {
    let token = localStorage.getItem(VOTER_TOKEN_KEY);
    if (!token || token.length < 16) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
      token = `voter_${rand}`;
      localStorage.setItem(VOTER_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return `voter_fallback_${Date.now().toString(36)}`;
  }
}
