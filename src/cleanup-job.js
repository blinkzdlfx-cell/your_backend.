import { getSupabaseAdmin } from './push-sender.js';

export async function cleanupExpiredNotifications() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('delete_expired_notifications');
  if (error) {
    throw error;
  }
  return data ?? 0;
}

