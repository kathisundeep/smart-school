-- =============================================================================
-- SMART SCHOOL - CONSTRAINTS AND ADVANCED INDEXES
-- Foreign key constraints, check constraints, and performance indexes
-- =============================================================================

-- -----------------------------------------------------------------------------
-- FOREIGN KEY CONSTRAINTS
-- -----------------------------------------------------------------------------

-- Update foreign key references that couldn't be created during table creation
ALTER TABLE sections ADD CONSTRAINT fk_sections_class_teacher 
    FOREIGN KEY (class_teacher_id) REFERENCES teachers(id);

ALTER TABLE students ADD CONSTRAINT fk_students_class 
    FOREIGN KEY (class_id) REFERENCES classes(id);

ALTER TABLE students ADD CONSTRAINT fk_students_section 
    FOREIGN KEY (section_id) REFERENCES sections(id);

-- -----------------------------------------------------------------------------
-- CHECK CONSTRAINTS
-- -----------------------------------------------------------------------------

-- Tenant management constraints
ALTER TABLE tenants ADD CONSTRAINT check_subscription_dates 
    CHECK (subscription_end_date IS NULL OR subscription_end_date >= subscription_start_date);

ALTER TABLE tenants ADD CONSTRAINT check_trial_dates 
    CHECK (trial_end_date IS NULL OR trial_end_date >= trial_start_date);

ALTER TABLE tenant_configurations ADD CONSTRAINT check_working_days_week 
    CHECK (working_days_per_week >= 1 AND working_days_per_week <= 7);

ALTER TABLE tenant_configurations ADD CONSTRAINT check_academic_start_month 
    CHECK (academic_year_start_month >= 1 AND academic_year_start_month <= 12);

ALTER TABLE tenant_configurations ADD CONSTRAINT check_attendance_percentage 
    CHECK (minimum_attendance_percentage >= 0 AND minimum_attendance_percentage <= 100);

-- User management constraints
ALTER TABLE users ADD CONSTRAINT check_gender 
    CHECK (gender IN ('male', 'female', 'other'));

ALTER TABLE users ADD CONSTRAINT check_failed_login_attempts 
    CHECK (failed_login_attempts >= 0);

ALTER TABLE students ADD CONSTRAINT check_blood_group 
    CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'));

ALTER TABLE teachers ADD CONSTRAINT check_experience_years 
    CHECK (experience_years >= 0);

ALTER TABLE teachers ADD CONSTRAINT check_blood_group 
    CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'));

-- Academic structure constraints
ALTER TABLE classes ADD CONSTRAINT check_capacity 
    CHECK (capacity > 0);

ALTER TABLE sections ADD CONSTRAINT check_section_capacity 
    CHECK (capacity > 0);

ALTER TABLE subjects ADD CONSTRAINT check_credit_hours 
    CHECK (credit_hours >= 0);

ALTER TABLE timetables ADD CONSTRAINT check_day_of_week 
    CHECK (day_of_week >= 1 AND day_of_week <= 7);

ALTER TABLE timetables ADD CONSTRAINT check_period_number 
    CHECK (period_number >= 1);

ALTER TABLE academic_terms ADD CONSTRAINT check_term_number 
    CHECK (term_number >= 1);

-- Attendance constraints
ALTER TABLE working_days_calendar ADD CONSTRAINT check_day_of_week_calendar 
    CHECK (day_of_week >= 1 AND day_of_week <= 7);

ALTER TABLE working_days_calendar ADD CONSTRAINT check_month 
    CHECK (month >= 1 AND month <= 12);

ALTER TABLE working_days_calendar ADD CONSTRAINT check_year 
    CHECK (year >= 2000 AND year <= 2100);

ALTER TABLE attendance_summary ADD CONSTRAINT check_working_days_positive 
    CHECK (total_working_days >= 0);

ALTER TABLE attendance_summary ADD CONSTRAINT check_present_days_valid 
    CHECK (total_present_days >= 0 AND total_present_days <= total_working_days);

ALTER TABLE attendance_summary ADD CONSTRAINT check_absent_days_valid 
    CHECK (total_absent_days >= 0 AND total_absent_days <= total_working_days);

ALTER TABLE attendance_rules ADD CONSTRAINT check_attendance_percentage_range 
    CHECK (minimum_attendance_percentage >= 0 AND minimum_attendance_percentage <= 100);

ALTER TABLE attendance_rules ADD CONSTRAINT check_alert_percentage_range 
    CHECK (total_absence_alert_percentage >= 0 AND total_absence_alert_percentage <= 100);

-- Supporting tables constraints
ALTER TABLE notifications ADD CONSTRAINT check_priority 
    CHECK (priority >= 0 AND priority <= 3);

ALTER TABLE file_uploads ADD CONSTRAINT check_file_size 
    CHECK (file_size >= 0);

ALTER TABLE file_uploads ADD CONSTRAINT check_image_dimensions 
    CHECK ((width IS NULL AND height IS NULL) OR (width > 0 AND height > 0));

ALTER TABLE communication_logs ADD CONSTRAINT check_cost_amount 
    CHECK (cost_amount >= 0);

-- -----------------------------------------------------------------------------
-- COMPOSITE INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------

-- Multi-tenant queries
CREATE INDEX idx_users_tenant_email_active ON users(tenant_id, email, is_active);
CREATE INDEX idx_students_tenant_class_section_active ON students(tenant_id, class_id, section_id, is_active);
CREATE INDEX idx_teachers_tenant_active ON teachers(tenant_id, is_active);

-- Attendance analytics indexes
CREATE INDEX idx_attendance_records_student_date_status ON attendance_records(tenant_id, student_id, attendance_date, status);
CREATE INDEX idx_attendance_records_class_section_date ON attendance_records(tenant_id, class_id, section_id, attendance_date);
CREATE INDEX idx_attendance_summary_student_year_type ON attendance_summary(tenant_id, student_id, summary_year, summary_type);
CREATE INDEX idx_attendance_summary_class_year_percentage ON attendance_summary(tenant_id, class_id, summary_year, attendance_percentage);

-- Academic structure indexes
CREATE INDEX idx_student_class_assignments_year_active ON student_class_assignments(tenant_id, academic_year_id, is_active);
CREATE INDEX idx_teacher_subject_assignments_year_active ON teacher_subject_assignments(tenant_id, academic_year_id, is_active);

-- Notification delivery indexes
CREATE INDEX idx_user_notifications_user_delivered ON user_notifications(tenant_id, user_id, is_delivered);
CREATE INDEX idx_user_notifications_user_read ON user_notifications(tenant_id, user_id, is_read);

-- Audit and logging indexes
CREATE INDEX idx_audit_logs_tenant_user_action ON audit_logs(tenant_id, user_id, action);
CREATE INDEX idx_audit_logs_tenant_resource_occurred ON audit_logs(tenant_id, resource_type, occurred_at);

-- File management indexes
CREATE INDEX idx_file_uploads_tenant_entity_category ON file_uploads(tenant_id, entity_type, entity_id, category);

-- -----------------------------------------------------------------------------
-- PARTIAL INDEXES FOR SPECIFIC QUERIES
-- -----------------------------------------------------------------------------

-- Active records only
CREATE INDEX idx_tenants_active_subscription ON tenants(tenant_code, subscription_status) 
    WHERE is_active = true;

CREATE INDEX idx_users_active_last_login ON users(tenant_id, last_login_at) 
    WHERE is_active = true;

CREATE INDEX idx_students_active_current_year ON students(tenant_id, academic_year) 
    WHERE is_active = true;

CREATE INDEX idx_notifications_unread_priority ON notifications(tenant_id, priority, scheduled_at) 
    WHERE is_sent = false;

CREATE INDEX idx_attendance_alerts_unresolved_level ON attendance_alerts(tenant_id, alert_level, created_at) 
    WHERE is_resolved = false;

-- Recent data indexes
CREATE INDEX idx_audit_logs_recent_critical ON audit_logs(tenant_id, occurred_at) 
    WHERE severity IN ('error', 'critical') AND occurred_at >= CURRENT_DATE - INTERVAL '30 days';

CREATE INDEX idx_communication_logs_failed_recent ON communication_logs(tenant_id, created_at) 
    WHERE status = 'failed' AND created_at >= CURRENT_DATE - INTERVAL '7 days';

-- -----------------------------------------------------------------------------
-- FUNCTIONAL INDEXES
-- -----------------------------------------------------------------------------

-- Case-insensitive searches
CREATE INDEX idx_users_email_lower ON users(tenant_id, LOWER(email));
CREATE INDEX idx_users_name_lower ON users(tenant_id, LOWER(first_name), LOWER(last_name));
CREATE INDEX idx_students_name_lower ON students(tenant_id, LOWER(student_id));

-- Date-based searches
CREATE INDEX idx_attendance_records_year_month ON attendance_records(tenant_id, EXTRACT(YEAR FROM attendance_date), EXTRACT(MONTH FROM attendance_date));
CREATE INDEX idx_exams_year_month ON exams(tenant_id, EXTRACT(YEAR FROM exam_date), EXTRACT(MONTH FROM exam_date));

-- -----------------------------------------------------------------------------
-- UNIQUE CONSTRAINTS
-- -----------------------------------------------------------------------------

-- Ensure only one current academic year per tenant
CREATE UNIQUE INDEX idx_academic_years_tenant_current ON academic_years(tenant_id) 
    WHERE is_current = true;

-- Ensure only one current term per academic year
CREATE UNIQUE INDEX idx_academic_terms_year_current ON academic_terms(tenant_id, academic_year_id) 
    WHERE is_current = true;

-- Ensure unique roll numbers per class/section/year
CREATE UNIQUE INDEX idx_student_class_assignments_roll_unique 
    ON student_class_assignments(tenant_id, class_id, section_id, roll_number, academic_year_id) 
    WHERE roll_number IS NOT NULL AND is_active = true;

-- Ensure unique class teacher per section
CREATE UNIQUE INDEX idx_sections_class_teacher_unique ON sections(tenant_id, class_teacher_id) 
    WHERE class_teacher_id IS NOT NULL AND is_active = true;

-- -----------------------------------------------------------------------------
-- TEXT SEARCH INDEXES (for PostgreSQL full-text search)
-- -----------------------------------------------------------------------------

-- Add text search columns
ALTER TABLE notifications ADD COLUMN search_vector tsvector;
ALTER TABLE audit_logs ADD COLUMN search_vector tsvector;

-- Create GIN indexes for full-text search
CREATE INDEX idx_notifications_search ON notifications USING GIN(search_vector);
CREATE INDEX idx_audit_logs_search ON audit_logs USING GIN(search_vector);

-- Update search vectors
UPDATE notifications SET search_vector = 
    to_tsvector('english', COALESCE(title, '') || ' ' || COALESCE(message, '') || ' ' || COALESCE(short_description, ''));

UPDATE audit_logs SET search_vector = 
    to_tsvector('english', COALESCE(action, '') || ' ' || COALESCE(resource_type, '') || ' ' || COALESCE(description, ''));

-- Create triggers to maintain search vectors
CREATE OR REPLACE FUNCTION update_notifications_search_vector() RETURNS trigger AS $$
BEGIN
    NEW.search_vector := to_tsvector('english', 
        COALESCE(NEW.title, '') || ' ' || 
        COALESCE(NEW.message, '') || ' ' || 
        COALESCE(NEW.short_description, '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_audit_logs_search_vector() RETURNS trigger AS $$
BEGIN
    NEW.search_vector := to_tsvector('english', 
        COALESCE(NEW.action, '') || ' ' || 
        COALESCE(NEW.resource_type, '') || ' ' || 
        COALESCE(NEW.description, '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_notifications_search_vector_trigger 
    BEFORE INSERT OR UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_notifications_search_vector();

CREATE TRIGGER update_audit_logs_search_vector_trigger 
    BEFORE INSERT OR UPDATE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION update_audit_logs_search_vector();

-- -----------------------------------------------------------------------------
-- PERFORMANCE STATISTICS AND MONITORING
-- -----------------------------------------------------------------------------

-- Create extension for monitoring (if not exists)
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- -----------------------------------------------------------------------------
-- COMMENTS FOR DOCUMENTATION
-- -----------------------------------------------------------------------------

-- Add table comments
COMMENT ON TABLE tenants IS 'Master table for all school/client tenants in the multi-tenant system';
COMMENT ON TABLE users IS 'All users across all tenants with multi-role support';
COMMENT ON TABLE attendance_records IS 'Daily attendance records with comprehensive tracking';
COMMENT ON TABLE attendance_summary IS 'Aggregated attendance statistics for reporting and analytics';
COMMENT ON TABLE notifications IS 'System notifications with multi-channel delivery support';
COMMENT ON TABLE audit_logs IS 'Comprehensive audit trail for all system activities';

-- Add column comments for key fields
COMMENT ON COLUMN tenants.tenant_code IS 'Unique identifier code for the school/client';
COMMENT ON COLUMN users.tenant_id IS 'Links user to their school tenant for data isolation';
COMMENT ON COLUMN attendance_records.status IS 'Attendance status: present, absent, late, excused, medical, suspended';
COMMENT ON COLUMN attendance_summary.attendance_percentage IS 'Calculated attendance percentage for the period';
COMMENT ON COLUMN notifications.recipient_type IS 'Type of notification recipient: user, role, class, all, custom';