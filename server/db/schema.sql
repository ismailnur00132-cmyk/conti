-- BTC-R Scheduling System Database Schema

-- Staff table
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  tier INTEGER NOT NULL CHECK (tier >= 1 AND tier <= 6),
  work_days VARCHAR(100) NOT NULL DEFAULT 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
  target_weekly_hours DECIMAL(5,2) NOT NULL DEFAULT 40,
  current_weekly_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
  qualifications TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  active BOOLEAN DEFAULT true
);

-- Client table
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  primary_therapist_id UUID REFERENCES staff(id),
  weekly_hour_target DECIMAL(5,2) NOT NULL DEFAULT 6,
  od_hours_needed DECIMAL(5,2) NOT NULL DEFAULT 6,
  school_affiliation VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  active BOOLEAN DEFAULT true
);

-- Schedule entries table
CREATE TABLE IF NOT EXISTS schedule_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff(id),
  client_id UUID NOT NULL REFERENCES clients(id),
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('1v1', 'O&D', 'Break Coverage')),
  scheduled_hours DECIMAL(5,2),
  net_od_hours DECIMAL(5,2),
  break_start_time TIME,
  break_end_time TIME,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Break assignments table
CREATE TABLE IF NOT EXISTS break_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_entry_id UUID NOT NULL REFERENCES schedule_entries(id),
  coverage_staff_id UUID NOT NULL REFERENCES staff(id),
  break_start_time TIME NOT NULL,
  break_end_time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Validation log table
CREATE TABLE IF NOT EXISTS validation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_date DATE NOT NULL,
  validation_type VARCHAR(100) NOT NULL,
  severity VARCHAR(20) CHECK (severity IN ('error', 'warning', 'info')),
  message TEXT NOT NULL,
  affected_entry_id UUID REFERENCES schedule_entries(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Change log for audit trail
CREATE TABLE IF NOT EXISTS change_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  change_type VARCHAR(20) CHECK (change_type IN ('create', 'update', 'delete')),
  before_value JSONB,
  after_value JSONB,
  notes TEXT
);

-- Weekly summary table (for performance)
CREATE TABLE IF NOT EXISTS weekly_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start_date DATE NOT NULL,
  staff_id UUID REFERENCES staff(id),
  client_id UUID REFERENCES clients(id),
  total_hours DECIMAL(5,2),
  od_hours DECIMAL(5,2),
  break_coverage_hours DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_schedule_staff_date ON schedule_entries(staff_id, date);
CREATE INDEX IF NOT EXISTS idx_schedule_client_date ON schedule_entries(client_id, date);
CREATE INDEX IF NOT EXISTS idx_schedule_date_range ON schedule_entries(date);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(active);
CREATE INDEX IF NOT EXISTS idx_clients_active ON clients(active);
CREATE INDEX IF NOT EXISTS idx_change_log_timestamp ON change_log(timestamp);
