-- Migration: Add jaksoffi22@gmail.com as authorized administrator and update RLS policies

-- 1. Insert/Update administrator account for jaksoffi22@gmail.com in admin_users table
INSERT INTO admin_users (auth0_user_id, email, role)
VALUES ('auth0|admin_jaksoffi22', 'jaksoffi22@gmail.com', 'admin')
ON CONFLICT (email) DO UPDATE SET role = 'admin', last_login = now();

-- 2. Drop legacy single-admin RLS policies if existing
DROP POLICY IF EXISTS "Admins have full access to admin_users" ON admin_users;
DROP POLICY IF EXISTS "Admins have full access to orders" ON orders;
DROP POLICY IF EXISTS "Admins have full access to order_status_history" ON order_status_history;
DROP POLICY IF EXISTS "Admins have full access to admin_audit_logs" ON admin_audit_logs;

-- 3. Re-create RLS Policies to grant full administrative access to both authorized admin emails
CREATE POLICY "Admins have full access to admin_users" ON admin_users
  FOR ALL USING (auth.jwt() ->> 'email' IN ('hmwagwi47@gmail.com', 'jaksoffi22@gmail.com'));

CREATE POLICY "Admins have full access to orders" ON orders
  FOR ALL USING (auth.jwt() ->> 'email' IN ('hmwagwi47@gmail.com', 'jaksoffi22@gmail.com'));

CREATE POLICY "Admins have full access to order_status_history" ON order_status_history
  FOR ALL USING (auth.jwt() ->> 'email' IN ('hmwagwi47@gmail.com', 'jaksoffi22@gmail.com'));

CREATE POLICY "Admins have full access to admin_audit_logs" ON admin_audit_logs
  FOR ALL USING (auth.jwt() ->> 'email' IN ('hmwagwi47@gmail.com', 'jaksoffi22@gmail.com'));
