-- Migration: Request Quote / Intake Center Table & RLS Policies

-- 1. Create quote_requests table
CREATE TABLE IF NOT EXISTS quote_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(255) NOT NULL,
  company_name VARCHAR(255),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  project_type VARCHAR(100) NOT NULL,
  project_description TEXT NOT NULL,
  budget VARCHAR(100),
  preferred_timeline VARCHAR(100) NOT NULL,
  additional_notes TEXT,
  file_attachment_url TEXT,
  auth0_user_id VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Create Indexes
CREATE INDEX IF NOT EXISTS idx_quote_requests_email ON quote_requests(email);
CREATE INDEX IF NOT EXISTS idx_quote_requests_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_requests_auth0 ON quote_requests(auth0_user_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created ON quote_requests(created_at DESC);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Allow anyone to insert a quote request
CREATE POLICY "Anyone can create a quote request" ON quote_requests
  FOR INSERT WITH CHECK (true);

-- Allow authenticated users to view their own quote requests
CREATE POLICY "Users can view own quote requests" ON quote_requests
  FOR SELECT USING (
    email = auth.jwt() ->> 'email' 
    OR auth0_user_id = auth.jwt() ->> 'sub'
    OR auth0_user_id = auth.jwt() ->> 'email'
  );

-- Allow administrators full access to all quote requests
CREATE POLICY "Admins have full access to quote requests" ON quote_requests
  FOR ALL USING (
    auth.jwt() ->> 'email' = 'hmwagwi47@gmail.com'
  );

-- 5. Seed Initial Sample Quote Request
INSERT INTO quote_requests (
  full_name, company_name, email, phone, project_type, project_description, budget, preferred_timeline, additional_notes, status
) VALUES (
  'Eng. Caleb Kamau', 
  'East Africa Breweries Ltd', 
  'kamau@eastafricabrew.co.ke', 
  '+254 712 345 678', 
  'Power Backup Systems', 
  'Turnkey installation of a 150 kVA silent diesel standby generator with automatic transfer switch (ATS) integration for plant assembly line 2.', 
  'KSh 2,500,000 - 3,500,000', 
  '1-2 Weeks', 
  'Site assessment required in Ruaraka Industrial Area.', 
  'Pending'
) ON CONFLICT DO NOTHING;
