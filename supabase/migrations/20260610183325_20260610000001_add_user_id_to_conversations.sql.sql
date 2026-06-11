/*
# Add user_id to conversations table for multi-user auth

1. Changes
   - Add `user_id` column to `conversations` table (nullable, no FK)
   - Update RLS policies to restrict access to authenticated owners only
   - Existing rows will have NULL user_id and be inaccessible (intentional)

2. Security
   - Enable RLS on `conversations` (already enabled)
   - Owner-scoped CRUD: each authenticated user can only access rows they own
*/

-- Add user_id column nullable with no FK (avoids constraint issues with existing data)
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS user_id uuid;

-- Drop old anon policies
DROP POLICY IF EXISTS "anon_select_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_insert_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_update_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_delete_conversations" ON conversations;

-- Create owner-scoped policies
DROP POLICY IF EXISTS "select_own_conversations" ON conversations;
CREATE POLICY "select_own_conversations" ON conversations FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_conversations" ON conversations;
CREATE POLICY "insert_own_conversations" ON conversations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_conversations" ON conversations;
CREATE POLICY "update_own_conversations" ON conversations FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_conversations" ON conversations;
CREATE POLICY "delete_own_conversations" ON conversations FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
