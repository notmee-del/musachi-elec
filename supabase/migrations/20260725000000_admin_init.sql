-- Migration: Dedicated Admin & Order Management Structure for Musachi Elec

-- 1. Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth0_user_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMPTZ DEFAULT now(),
  last_login TIMESTAMPTZ DEFAULT now()
);

-- 2. Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  service_requested VARCHAR(100) NOT NULL,
  load_requested VARCHAR(100),
  details TEXT,
  date_submitted TIMESTAMPTZ DEFAULT now(),
  status VARCHAR(50) DEFAULT 'Pending - Not Viewed',
  last_updated TIMESTAMPTZ DEFAULT now(),
  auth0_user_id VARCHAR(255)
);

-- 3. Create order_status_history table
CREATE TABLE IF NOT EXISTS order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  previous_status VARCHAR(50),
  new_status VARCHAR(50),
  changed_by VARCHAR(255) NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT now()
);

-- 4. Create admin_audit_logs table
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action VARCHAR(100) NOT NULL,
  changed_by VARCHAR(255) NOT NULL,
  details JSONB,
  timestamp TIMESTAMPTZ DEFAULT now()
);

-- 5. Create Indexes for efficient relational querying & search
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_timestamp ON admin_audit_logs(timestamp DESC);

-- 6. Enable Row Level Security (RLS) on all tables
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- 7. Seed Authorized Administrator Account
INSERT INTO admin_users (auth0_user_id, email, role)
VALUES ('auth0|admin_hmwagwi47', 'hmwagwi47@gmail.com', 'admin')
ON CONFLICT (email) DO UPDATE SET role = 'admin', last_login = now();

-- 8. Seed Initial Sample Orders
INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, service_requested, load_requested, details, status)
VALUES 
  ('MUSA-GEN-9502', 'Caleb Kamau', 'kamau@eastafricabrew.co.ke', '+254 712 345 678', 'Power Backup Systems', '150 kVA', 'Silent Diesel Backup Generator for main production unit.', 'Pending - Not Viewed'),
  ('MUSA-UPS-8041', 'Sarah Chen', 'sarah.chen@safaricom.co.ke', '+254 722 987 654', 'Power Backup Systems', '30 kVA', 'Double-conversion Online UPS cluster for server rooms.', 'Accepted'),
  ('MUSA-ATS-1002', 'David Omondi', 'domondi@kenyaairways.com', '+254 733 112 233', 'Control Panels', '12 kW', 'Custom 100A Automatic Transfer Switch panel.', 'Accepted'),
  ('MUSA-TRN-3301', 'Grace Wanjiku', 'g.wanjiku@bamburi.co.ke', '+254 700 555 444', 'Transformers & Substation', '500 kVA', 'Medium voltage step-down transformer installation.', 'Pending - Not Viewed'),
  ('MUSA-WRK-4029', 'John Mwangi', 'jmwangi@gmail.com', '+254 788 667 788', 'General Electrical Works', '45 kW', 'Factory thermal imaging & power factor correction audit.', 'Rejected')
ON CONFLICT (order_number) DO NOTHING;

-- 9. Setup RLS Policies for Supabase
-- Admin Policy: Administrators can read/write everything
CREATE POLICY "Admins have full access to admin_users" ON admin_users
  FOR ALL USING (auth.jwt() ->> 'email' = 'hmwagwi47@gmail.com');

CREATE POLICY "Admins have full access to orders" ON orders
  FOR ALL USING (auth.jwt() ->> 'email' = 'hmwagwi47@gmail.com');

CREATE POLICY "Admins have full access to order_status_history" ON order_status_history
  FOR ALL USING (auth.jwt() ->> 'email' = 'hmwagwi47@gmail.com');

CREATE POLICY "Admins have full access to admin_audit_logs" ON admin_audit_logs
  FOR ALL USING (auth.jwt() ->> 'email' = 'hmwagwi47@gmail.com');

-- Regular Users Policy: Can only access their own records
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.jwt() ->> 'email' = customer_email OR auth.jwt() ->> 'sub' = auth0_user_id);

CREATE POLICY "Users can create orders" ON orders
  FOR INSERT WITH CHECK (true);
