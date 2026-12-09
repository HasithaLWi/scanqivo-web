import { createClient } from '@supabase/supabase-js';

/**
 * Deletes all stored product images inside a user's folder (`<uid>/...`)
 * in Supabase Storage when eliminating a user account.
 */
export async function deleteUserStorageFolder(
  uid: string
): Promise<{ removedCount: number; skipped: boolean }> {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_BUCKET?.trim() || 'product-images';

  if (!supabaseUrl || !serviceRoleKey) {
    return { removedCount: 0, skipped: true };
  }

  const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const filesToDelete: string[] = [];
  const foldersToVisit = [uid];

  while (foldersToVisit.length > 0) {
    const prefix = foldersToVisit.pop()!;
    const { data, error } = await adminSupabase.storage.from(bucket).list(prefix, {
      limit: 1000,
    });
    if (error || !data) {
      throw new Error(`Unable to list user storage files: ${error?.message ?? 'Unknown error'}`);
    }
    for (const entry of data) {
      const fullPath = `${prefix}/${entry.name}`;
      if (entry.id === null) {
        foldersToVisit.push(fullPath);
      } else {
        filesToDelete.push(fullPath);
      }
    }
  }

  if (filesToDelete.length === 0) {
    return { removedCount: 0, skipped: false };
  }

  const chunkSize = 100;
  for (let i = 0; i < filesToDelete.length; i += chunkSize) {
    const chunk = filesToDelete.slice(i, i + chunkSize);
    const { error } = await adminSupabase.storage.from(bucket).remove(chunk);
    if (error) {
      throw new Error(`Unable to remove user storage files: ${error.message}`);
    }
  }

  return { removedCount: filesToDelete.length, skipped: false };
}
