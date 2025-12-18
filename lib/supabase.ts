import { createClient } from '@supabase/supabase-js';

// Supabase configuration - strictly using provided project details
const supabaseUrl = 'https://xxhsrwxrxhpzjknjpuhi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4aHNyd3hyeGhwemprbmpwdWhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYwMjc2MjEsImV4cCI6MjA4MTYwMzYyMX0.4dV3P-aN8nHtqIdrLfAn0lUw056ghITmZE5mejXqDPw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);