-- =============================================================================
-- SMART SCHOOL - ATTENDANCE SYSTEM SCHEMA
-- Comprehensive attendance tracking with holidays, exams, and analytics
-- =============================================================================

-- -----------------------------------------------------------------------------
-- WORKING DAYS CALENDAR - Academic calendar with working days
-- -----------------------------------------------------------------------------
CREATE TABLE working_days_calendar (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Calendar Information
    calendar_date DATE NOT NULL,
    day_of_week INTEGER NOT NULL, -- 1=Monday, 7=Sunday
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    
    -- Day Type
    day_type VARCHAR(20) NOT NULL DEFAULT 'working', -- working, weekend, holiday, exam
    is_working_day BOOLEAN DEFAULT true,
    
    -- Additional Information
    notes TEXT,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, academic_year_id, calendar_date)
);

-- -----------------------------------------------------------------------------
-- HOLIDAYS - School and government holidays
-- -----------------------------------------------------------------------------
CREATE TABLE holidays (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Holiday Information
    holiday_name VARCHAR(255) NOT NULL,
    holiday_date DATE NOT NULL,
    holiday_type VARCHAR(50) DEFAULT 'school', -- school, government, optional, regional
    
    -- Holiday Details
    description TEXT,
    is_recurring BOOLEAN DEFAULT false, -- For annual holidays
    recurrence_pattern VARCHAR(50), -- yearly, monthly, etc.
    
    -- Applicability
    applies_to_classes TEXT[], -- If specific to certain classes
    is_optional BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, academic_year_id, holiday_date, holiday_name)
);

-- -----------------------------------------------------------------------------
-- EXAMS - Exam schedules and details
-- -----------------------------------------------------------------------------
CREATE TABLE exams (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    academic_term_id BIGINT REFERENCES academic_terms(id) ON DELETE CASCADE,
    
    -- Exam Information
    exam_name VARCHAR(255) NOT NULL,
    exam_type VARCHAR(50) DEFAULT 'regular', -- regular, midterm, final, unit_test, practical
    exam_date DATE NOT NULL,
    
    -- Exam Details
    class_id BIGINT REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT REFERENCES sections(id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    
    -- Timing
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER,
    
    -- Exam Configuration
    max_marks INTEGER DEFAULT 100,
    passing_marks INTEGER DEFAULT 33,
    room_id BIGINT REFERENCES rooms(id) ON DELETE SET NULL,
    invigilator_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    
    -- Additional Information
    instructions TEXT,
    materials_allowed TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    CONSTRAINT check_exam_time CHECK (end_time > start_time)
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE RECORDS - Daily attendance entries
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_records (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Student Information
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    
    -- Attendance Information
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'present', -- present, absent, late, excused, medical
    
    -- Timing Information
    arrival_time TIME,
    departure_time TIME,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    marked_by BIGINT REFERENCES users(id),
    
    -- Additional Information
    reason VARCHAR(255), -- Reason for absence/lateness
    notes TEXT,
    parent_notified BOOLEAN DEFAULT false,
    parent_notification_time TIMESTAMP WITH TIME ZONE,
    
    -- Medical/Leave Information
    medical_certificate BOOLEAN DEFAULT false,
    leave_application_id BIGINT, -- Reference to leave applications if implemented
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, student_id, attendance_date),
    
    CONSTRAINT check_attendance_status CHECK (status IN ('present', 'absent', 'late', 'excused', 'medical', 'suspended'))
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE SUMMARY - Monthly/yearly aggregated attendance data
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_summary (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    academic_term_id BIGINT REFERENCES academic_terms(id) ON DELETE CASCADE,
    
    -- Student Information
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    
    -- Summary Period
    summary_type VARCHAR(20) NOT NULL, -- monthly, termly, yearly
    summary_month INTEGER, -- For monthly summaries
    summary_year INTEGER NOT NULL,
    
    -- Attendance Statistics
    total_working_days INTEGER NOT NULL DEFAULT 0,
    total_present_days INTEGER NOT NULL DEFAULT 0,
    total_absent_days INTEGER NOT NULL DEFAULT 0,
    total_late_days INTEGER NOT NULL DEFAULT 0,
    total_excused_days INTEGER NOT NULL DEFAULT 0,
    total_medical_days INTEGER NOT NULL DEFAULT 0,
    
    -- Calculated Fields
    attendance_percentage NUMERIC(5,2) GENERATED ALWAYS AS (
        CASE 
            WHEN total_working_days > 0 
            THEN ROUND((total_present_days * 100.0 / total_working_days), 2)
            ELSE 0 
        END
    ) STORED,
    
    -- Status Flags
    meets_minimum_attendance BOOLEAN GENERATED ALWAYS AS (
        CASE 
            WHEN total_working_days > 0 
            THEN (total_present_days * 100.0 / total_working_days) >= 75
            ELSE true 
        END
    ) STORED,
    
    -- System Fields
    last_calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, student_id, summary_type, summary_year, summary_month)
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE RULES - Attendance policies and rules per school
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_rules (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Rule Information
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- minimum_attendance, late_policy, absence_limit
    
    -- Rule Configuration
    minimum_attendance_percentage NUMERIC(5,2) DEFAULT 75.00,
    grace_period_days INTEGER DEFAULT 3, -- Grace period for new admissions
    
    -- Late Arrival Rules
    late_arrival_threshold_minutes INTEGER DEFAULT 15,
    late_marking_as_absent_minutes INTEGER DEFAULT 30,
    
    -- Absence Rules
    consecutive_absence_alert_days INTEGER DEFAULT 3,
    total_absence_alert_percentage NUMERIC(5,2) DEFAULT 25.00,
    
    -- Notification Rules
    notify_parents_on_absence BOOLEAN DEFAULT true,
    notify_parents_on_late BOOLEAN DEFAULT false,
    auto_sms_enabled BOOLEAN DEFAULT false,
    auto_email_enabled BOOLEAN DEFAULT true,
    
    -- Applicability
    applies_to_classes TEXT[], -- If specific to certain classes
    effective_from_date DATE,
    effective_to_date DATE,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, rule_name)
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE ALERTS - Automated alerts for low attendance
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_alerts (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Student Information
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Alert Information
    alert_type VARCHAR(50) NOT NULL, -- low_attendance, consecutive_absent, late_pattern
    alert_level VARCHAR(20) DEFAULT 'warning', -- info, warning, critical
    
    -- Alert Details
    current_attendance_percentage NUMERIC(5,2),
    required_attendance_percentage NUMERIC(5,2) DEFAULT 75.00,
    consecutive_absent_days INTEGER DEFAULT 0,
    total_working_days INTEGER,
    total_present_days INTEGER,
    
    -- Alert Message
    alert_message TEXT,
    recommended_action TEXT,
    
    -- Notification Status
    parents_notified BOOLEAN DEFAULT false,
    teacher_notified BOOLEAN DEFAULT false,
    admin_notified BOOLEAN DEFAULT false,
    notification_sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Resolution
    is_resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by BIGINT REFERENCES users(id),
    resolution_notes TEXT,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE PERIODS - For multiple attendance marking per day
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_periods (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Period Information
    period_name VARCHAR(50) NOT NULL, -- Morning, Afternoon, Evening
    period_order INTEGER NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    
    -- Configuration
    is_mandatory BOOLEAN DEFAULT true,
    late_threshold_minutes INTEGER DEFAULT 15,
    
    -- Applicability
    applies_to_classes TEXT[],
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, period_name),
    CONSTRAINT check_period_time CHECK (end_time > start_time)
);

-- -----------------------------------------------------------------------------
-- ATTENDANCE RECORDS BY PERIOD - Period-wise attendance
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_records_by_period (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    attendance_record_id BIGINT NOT NULL REFERENCES attendance_records(id) ON DELETE CASCADE,
    period_id BIGINT NOT NULL REFERENCES attendance_periods(id) ON DELETE CASCADE,
    
    -- Period Attendance
    status VARCHAR(20) NOT NULL DEFAULT 'present',
    arrival_time TIME,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    marked_by BIGINT REFERENCES users(id),
    
    -- Additional Information
    notes TEXT,
    
    UNIQUE(tenant_id, attendance_record_id, period_id)
);

-- -----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_working_days_calendar_tenant_year ON working_days_calendar(tenant_id, academic_year_id);
CREATE INDEX idx_working_days_calendar_date ON working_days_calendar(tenant_id, calendar_date);
CREATE INDEX idx_working_days_calendar_type ON working_days_calendar(tenant_id, day_type);

CREATE INDEX idx_holidays_tenant_year ON holidays(tenant_id, academic_year_id);
CREATE INDEX idx_holidays_date ON holidays(tenant_id, holiday_date);
CREATE INDEX idx_holidays_type ON holidays(tenant_id, holiday_type);

CREATE INDEX idx_exams_tenant_year ON exams(tenant_id, academic_year_id);
CREATE INDEX idx_exams_date ON exams(tenant_id, exam_date);
CREATE INDEX idx_exams_class_section ON exams(tenant_id, class_id, section_id);
CREATE INDEX idx_exams_subject ON exams(tenant_id, subject_id);

CREATE INDEX idx_attendance_records_tenant_student ON attendance_records(tenant_id, student_id);
CREATE INDEX idx_attendance_records_date ON attendance_records(tenant_id, attendance_date);
CREATE INDEX idx_attendance_records_class_section ON attendance_records(tenant_id, class_id, section_id);
CREATE INDEX idx_attendance_records_status ON attendance_records(tenant_id, status);
CREATE INDEX idx_attendance_records_student_date ON attendance_records(tenant_id, student_id, attendance_date);

CREATE INDEX idx_attendance_summary_tenant_student ON attendance_summary(tenant_id, student_id);
CREATE INDEX idx_attendance_summary_type_year ON attendance_summary(tenant_id, summary_type, summary_year);
CREATE INDEX idx_attendance_summary_class_section ON attendance_summary(tenant_id, class_id, section_id);
CREATE INDEX idx_attendance_summary_percentage ON attendance_summary(tenant_id, attendance_percentage);

CREATE INDEX idx_attendance_rules_tenant_type ON attendance_rules(tenant_id, rule_type);
CREATE INDEX idx_attendance_rules_active ON attendance_rules(tenant_id, is_active);

CREATE INDEX idx_attendance_alerts_tenant_student ON attendance_alerts(tenant_id, student_id);
CREATE INDEX idx_attendance_alerts_type_level ON attendance_alerts(tenant_id, alert_type, alert_level);
CREATE INDEX idx_attendance_alerts_unresolved ON attendance_alerts(tenant_id, is_resolved);

CREATE INDEX idx_attendance_periods_tenant_order ON attendance_periods(tenant_id, period_order);
CREATE INDEX idx_attendance_periods_active ON attendance_periods(tenant_id, is_active);

CREATE INDEX idx_attendance_records_by_period_record ON attendance_records_by_period(tenant_id, attendance_record_id);
CREATE INDEX idx_attendance_records_by_period_period ON attendance_records_by_period(tenant_id, period_id);

-- -----------------------------------------------------------------------------
-- TRIGGERS FOR UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE TRIGGER update_working_days_calendar_updated_at BEFORE UPDATE ON working_days_calendar
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_holidays_updated_at BEFORE UPDATE ON holidays
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exams_updated_at BEFORE UPDATE ON exams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_records_updated_at BEFORE UPDATE ON attendance_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_summary_updated_at BEFORE UPDATE ON attendance_summary
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_rules_updated_at BEFORE UPDATE ON attendance_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_alerts_updated_at BEFORE UPDATE ON attendance_alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_periods_updated_at BEFORE UPDATE ON attendance_periods
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();