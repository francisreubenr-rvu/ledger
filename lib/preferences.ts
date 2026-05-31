import { createClient } from '@/lib/supabase/server';
import type { UserPreferences } from '@/types';

const DEFAULTS: UserPreferences = {
  currency: 'INR',
  locale: 'en-IN',
  date_format: 'DD/MM/YYYY',
  first_day_of_month: 1,
  page_size: 50,
  theme: 'system',
  default_view: 'month',
  email_digest: false,
  weekly_summary: false,
  low_balance_alert: false,
  low_balance_threshold: 1000,
};

export async function getPreferences(): Promise<UserPreferences> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return DEFAULTS;

  const { data } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', user.id)
    .single();

  return data ? (data as UserPreferences) : DEFAULTS;
}

export async function savePreferences(prefs: Partial<UserPreferences>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in.');

  const { error } = await supabase
    .from('user_preferences')
    .upsert({ user_id: user.id, ...prefs }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}
