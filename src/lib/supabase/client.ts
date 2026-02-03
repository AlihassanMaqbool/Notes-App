import { createClient } from '@supabase/supabase-js';
import type { Note, Folder } from '@/types';
import type { Session } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function isValidHttpUrl(value?: string) {
  if (!value) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

const supabaseUrl = isValidHttpUrl(rawUrl) ? rawUrl : 'https://your-project.supabase.co';
const supabaseAnonKey = rawKey || 'your-anon-key';

if (!isValidHttpUrl(rawUrl)) {
  // Helpful console message for devs when env is misconfigured
  // eslint-disable-next-line no-console
  console.warn('[supabase] VITE_SUPABASE_URL is missing or invalid. Falling back to placeholder URL.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storageKey: 'notes-app-auth',
  },
  global: {
    headers: {
      'x-application-name': 'notes-app',
    },
  },
});

// Auth functions
export const auth = {
  signUp: async (email: string, password: string) => {
    return await supabase.auth.signUp({
      email,
      password,
    });
  },

  signIn: async (email: string, password: string) => {
    return await supabase.auth.signInWithPassword({
      email,
      password,
    });
  },

  signOut: async () => {
    return await supabase.auth.signOut();
  },

  getSession: async () => {
    return await supabase.auth.getSession();
  },

  getUser: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
    return supabase.auth.onAuthStateChange(callback);
  },
};

// Notes CRUD operations
export const notes = {
  getAll: async (userId: string) => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    
    return { data: data as Note[] | null, error };
  },

  getById: async (id: string, userId: string) => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    
    return { data: data as Note | null, error };
  },

  create: async (note: Omit<Note, 'id' | 'created_at' | 'updated_at'>) => {
    const { data, error } = await supabase
      .from('notes')
      .insert([{
        ...note,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }])
      .select()
      .single();
    
    return { data: data as Note | null, error };
  },

  update: async (id: string, userId: string, updates: Partial<Note>) => {
    const { data, error } = await supabase
      .from('notes')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();
    
    return { data: data as Note | null, error };
  },

  delete: async (id: string, userId: string) => {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    
    return { error };
  },

  search: async (userId: string, query: string) => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
      .order('updated_at', { ascending: false });
    
    return { data: data as Note[] | null, error };
  },
};

// Folders CRUD operations
export const folders = {
  getAll: async (userId: string) => {
    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    
    return { data: data as Folder[] | null, error };
  },

  create: async (folder: Omit<Folder, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
      .from('folders')
      .insert([folder])
      .select()
      .single();
    
    return { data: data as Folder | null, error };
  },

  delete: async (id: string, userId: string) => {
    const { error } = await supabase
      .from('folders')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    
    return { error };
  },
};
