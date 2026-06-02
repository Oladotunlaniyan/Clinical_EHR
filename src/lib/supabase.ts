import { createClient } from '@supabase/supabase-js';

const sanitizeUrl = (url: string | undefined) => {
  if (!url) return undefined;
  return url.replace(/\/+$/, '').replace(/\/rest\/v1\/?$/, '');
};

const supabaseUrlRaw = import.meta.env.VITE_SUPABASE_URL;
const supabaseUrl = sanitizeUrl(supabaseUrlRaw);
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if variables are valid
const isUrlValid = (url: string | undefined) => {
  if (!url) return false;
  try {
    new URL(url);
    return url.startsWith('http');
  } catch {
    return false;
  }
};

const isValidConfig = isUrlValid(supabaseUrl) && 
                     supabaseUrl !== 'https://your-project-id.supabase.co' && 
                     supabaseAnonKey && 
                     supabaseAnonKey !== 'your-anon-key';

export const isSupabaseConfigured = !!isValidConfig;

export const supabase = createClient(
  isUrlValid(supabaseUrl) ? supabaseUrl! : 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder'
);
