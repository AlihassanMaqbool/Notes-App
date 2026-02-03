import { createClient } from "@supabase/supabase-js";

// ✅ Environment variables (Vite)
const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function isValidHttpUrl(value) {
	if (!value) return false;
	try {
		const u = new URL(value);
		return u.protocol === 'http:' || u.protocol === 'https:';
	} catch (e) {
		return false;
	}
}

const SUPABASE_URL = isValidHttpUrl(rawUrl) ? rawUrl : 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = rawKey || 'your-anon-key';

if (!isValidHttpUrl(rawUrl)) {
	// eslint-disable-next-line no-console
	console.warn('[supabase] VITE_SUPABASE_URL is missing or invalid in supabase.js. Falling back to placeholder URL.');
}

// ✅ Supabase client create
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
