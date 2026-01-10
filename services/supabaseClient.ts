
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://xskonglfdjygjopypipe.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kJKsWdqG8lE8pz4Bj29KcA_eVu3ANel';

// Initialize the client
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
