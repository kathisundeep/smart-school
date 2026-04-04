-- =============================================================================
-- SMART SCHOOL - ACADEMIC STRUCTURE SCHEMA
-- Academic hierarchy and organizational structure
-- =============================================================================

-- -----------------------------------------------------------------------------
-- ACADEMIC YEARS - School academic year definitions
-- -----------------------------------------------------------------------------
CREATE TABLE academic_years (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Academic Year Information
    year_name VARCHAR(20) NOT NULL, -- e.g., '2023-24', '2024-25'
    display_name VARCHAR(50), -- e.g., 'Academic Year 2023-2024'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    
    -- Status
    is_current BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, year_name),
    CONSTRAINT check_academic_year_dates CHECK (end_date > start_date)
);

-- -----------------------------------------------------------------------------
-- CLASSES - Grade/Class definitions (1st, 2nd, 3rd, etc.)
-- -----------------------------------------------------------------------------
CREATE TABLE classes (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Class Information
    class_name VARCHAR(50) NOT NULL, -- e.g., '1st', '2nd', 'KG', 'Nursery'
    class_code VARCHAR(20), -- e.g., 'CLS1', 'CLS2'
    display_name VARCHAR(100), -- e.g., 'Class 1st', 'Kindergarten'
    grade_level INTEGER, -- Numeric level for ordering
    
    -- Academic Information
    curriculum VARCHAR(100), -- CBSE, ICSE, State Board, etc.
    stream VARCHAR(50), -- Science, Commerce, Arts (for higher classes)
    
    -- Configuration
    class_order INTEGER DEFAULT 0,
    capacity INTEGER DEFAULT 30,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, class_name),
    UNIQUE(tenant_id, class_code)
);

-- -----------------------------------------------------------------------------
-- SECTIONS - Class sections (A, B, C, etc.)
-- -----------------------------------------------------------------------------
CREATE TABLE sections (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    
    -- Section Information
    section_name VARCHAR(10) NOT NULL, -- A, B, C, D, etc.
    section_code VARCHAR(20), -- e.g., '1A', '1B'
    display_name VARCHAR(100), -- e.g., 'Class 1st - Section A'
    
    -- Configuration
    capacity INTEGER DEFAULT 30,
    class_teacher_id BIGINT, -- References teachers table
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, class_id, section_name),
    UNIQUE(tenant_id, section_code)
);

-- -----------------------------------------------------------------------------
-- SUBJECTS - Subject master data
-- -----------------------------------------------------------------------------
CREATE TABLE subjects (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Subject Information
    subject_name VARCHAR(100) NOT NULL,
    subject_code VARCHAR(20),
    display_name VARCHAR(100),
    subject_type VARCHAR(50) DEFAULT 'academic', -- academic, extra_curricular, sports
    
    -- Subject Details
    description TEXT,
    credit_hours INTEGER DEFAULT 1,
    is_mandatory BOOLEAN DEFAULT true,
    
    -- Configuration
    subject_order INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, subject_name),
    UNIQUE(tenant_id, subject_code)
);

-- -----------------------------------------------------------------------------
-- CLASS SUBJECTS - Subject assignments to classes
-- -----------------------------------------------------------------------------
CREATE TABLE class_subjects (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Assignment Details
    is_mandatory BOOLEAN DEFAULT true,
    credit_hours INTEGER DEFAULT 1,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, class_id, subject_id, academic_year_id)
);

-- -----------------------------------------------------------------------------
-- TEACHER SUBJECT ASSIGNMENTS - Teacher to subject mappings
-- -----------------------------------------------------------------------------
CREATE TABLE teacher_subject_assignments (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT REFERENCES sections(id) ON DELETE CASCADE,
    subject_id BIGINT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Assignment Details
    is_primary BOOLEAN DEFAULT true, -- Primary teacher for this subject
    periods_per_week INTEGER DEFAULT 1,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, teacher_id, class_id, section_id, subject_id, academic_year_id)
);

-- -----------------------------------------------------------------------------
-- TIMETABLES - Class timetable structure
-- -----------------------------------------------------------------------------
CREATE TABLE timetables (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Timetable Information
    day_of_week INTEGER NOT NULL, -- 1=Monday, 7=Sunday
    period_number INTEGER NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    
    -- Period Details
    subject_id BIGINT REFERENCES subjects(id) ON DELETE SET NULL,
    teacher_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL,
    room_number VARCHAR(20),
    
    -- Special Period Types
    period_type VARCHAR(50) DEFAULT 'regular', -- regular, break, lunch, assembly, sports
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, class_id, section_id, academic_year_id, day_of_week, period_number),
    CONSTRAINT check_timetable_time CHECK (end_time > start_time)
);

-- -----------------------------------------------------------------------------
-- ROOMS - Classroom and facility management
-- -----------------------------------------------------------------------------
CREATE TABLE rooms (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Room Information
    room_number VARCHAR(20) NOT NULL,
    room_name VARCHAR(100),
    room_type VARCHAR(50) DEFAULT 'classroom', -- classroom, lab, library, hall, office
    
    -- Room Details
    capacity INTEGER DEFAULT 30,
    floor_number INTEGER,
    building VARCHAR(50),
    facilities TEXT[], -- projector, ac, computer, etc.
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, room_number)
);

-- -----------------------------------------------------------------------------
-- STUDENT CLASS ASSIGNMENTS - Student enrollment in classes
-- -----------------------------------------------------------------------------
CREATE TABLE student_class_assignments (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Assignment Details
    roll_number VARCHAR(20),
    enrollment_date DATE DEFAULT CURRENT_DATE,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, student_id, academic_year_id),
    UNIQUE(tenant_id, class_id, section_id, roll_number, academic_year_id)
);

-- -----------------------------------------------------------------------------
-- TERMS/SEMESTERS - Academic term divisions
-- -----------------------------------------------------------------------------
CREATE TABLE academic_terms (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    
    -- Term Information
    term_name VARCHAR(50) NOT NULL, -- Term 1, Term 2, Semester 1, etc.
    term_number INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    
    -- Status
    is_current BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, academic_year_id, term_number),
    CONSTRAINT check_term_dates CHECK (end_date > start_date)
);

-- -----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_academic_years_tenant_id ON academic_years(tenant_id);
CREATE INDEX idx_academic_years_current ON academic_years(tenant_id, is_current);

CREATE INDEX idx_classes_tenant_id ON classes(tenant_id);
CREATE INDEX idx_classes_active ON classes(tenant_id, is_active);
CREATE INDEX idx_classes_order ON classes(tenant_id, class_order);

CREATE INDEX idx_sections_tenant_class ON sections(tenant_id, class_id);
CREATE INDEX idx_sections_active ON sections(tenant_id, is_active);

CREATE INDEX idx_subjects_tenant_id ON subjects(tenant_id);
CREATE INDEX idx_subjects_active ON subjects(tenant_id, is_active);
CREATE INDEX idx_subjects_type ON subjects(tenant_id, subject_type);

CREATE INDEX idx_class_subjects_class ON class_subjects(tenant_id, class_id);
CREATE INDEX idx_class_subjects_subject ON class_subjects(tenant_id, subject_id);
CREATE INDEX idx_class_subjects_year ON class_subjects(tenant_id, academic_year_id);

CREATE INDEX idx_teacher_subject_assignments_teacher ON teacher_subject_assignments(tenant_id, teacher_id);
CREATE INDEX idx_teacher_subject_assignments_class ON teacher_subject_assignments(tenant_id, class_id, section_id);
CREATE INDEX idx_teacher_subject_assignments_year ON teacher_subject_assignments(tenant_id, academic_year_id);

CREATE INDEX idx_timetables_class_section ON timetables(tenant_id, class_id, section_id);
CREATE INDEX idx_timetables_teacher ON timetables(tenant_id, teacher_id);
CREATE INDEX idx_timetables_day ON timetables(tenant_id, day_of_week);

CREATE INDEX idx_rooms_tenant_id ON rooms(tenant_id);
CREATE INDEX idx_rooms_type ON rooms(tenant_id, room_type);

CREATE INDEX idx_student_class_assignments_student ON student_class_assignments(tenant_id, student_id);
CREATE INDEX idx_student_class_assignments_class ON student_class_assignments(tenant_id, class_id, section_id);
CREATE INDEX idx_student_class_assignments_year ON student_class_assignments(tenant_id, academic_year_id);

CREATE INDEX idx_academic_terms_year ON academic_terms(tenant_id, academic_year_id);
CREATE INDEX idx_academic_terms_current ON academic_terms(tenant_id, is_current);

-- -----------------------------------------------------------------------------
-- TRIGGERS FOR UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE TRIGGER update_academic_years_updated_at BEFORE UPDATE ON academic_years
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sections_updated_at BEFORE UPDATE ON sections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON subjects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_class_subjects_updated_at BEFORE UPDATE ON class_subjects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teacher_subject_assignments_updated_at BEFORE UPDATE ON teacher_subject_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timetables_updated_at BEFORE UPDATE ON timetables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON rooms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_class_assignments_updated_at BEFORE UPDATE ON student_class_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_academic_terms_updated_at BEFORE UPDATE ON academic_terms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();