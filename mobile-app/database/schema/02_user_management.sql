-- =============================================================================
-- SMART SCHOOL - USER MANAGEMENT SCHEMA
-- Multi-tenant user authentication and authorization system
-- =============================================================================

-- -----------------------------------------------------------------------------
-- USERS TABLE - All users across all tenants
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Basic Information
    email VARCHAR(255) NOT NULL,
    username VARCHAR(100),
    password_hash VARCHAR(255) NOT NULL,
    salt VARCHAR(100),
    
    -- Personal Information
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    date_of_birth DATE,
    gender VARCHAR(10), -- male, female, other
    phone VARCHAR(20),
    emergency_contact VARCHAR(20),
    
    -- Address Information
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'India',
    
    -- Profile Information
    profile_picture_url TEXT,
    bio TEXT,
    preferred_language VARCHAR(5) DEFAULT 'en',
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    email_verified_at TIMESTAMP WITH TIME ZONE,
    phone_verified_at TIMESTAMP WITH TIME ZONE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    login_count INTEGER DEFAULT 0,
    
    -- Security
    password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    two_factor_enabled BOOLEAN DEFAULT false,
    two_factor_secret VARCHAR(100),
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    -- Ensure email is unique per tenant
    UNIQUE(tenant_id, email),
    UNIQUE(tenant_id, username)
);

-- -----------------------------------------------------------------------------
-- USER ROLES - Role definitions per tenant
-- -----------------------------------------------------------------------------
CREATE TABLE user_roles (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Role Information
    role_name VARCHAR(50) NOT NULL, -- student, parent, teacher, management, admin, super_admin
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    
    -- Role Configuration
    is_system_role BOOLEAN DEFAULT false, -- System roles cannot be deleted
    permissions JSONB DEFAULT '{}', -- Role-specific permissions
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, role_name)
);

-- -----------------------------------------------------------------------------
-- USER ROLE ASSIGNMENTS - User to role mappings
-- -----------------------------------------------------------------------------
CREATE TABLE user_role_assignments (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES user_roles(id) ON DELETE CASCADE,
    
    -- Assignment Details
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    assigned_by BIGINT REFERENCES users(id),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, user_id, role_id)
);

-- -----------------------------------------------------------------------------
-- STUDENTS - Extended student information
-- -----------------------------------------------------------------------------
CREATE TABLE students (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Student Information
    student_id VARCHAR(50) NOT NULL, -- School-specific student ID
    admission_number VARCHAR(50),
    admission_date DATE,
    class_id BIGINT, -- References classes table
    section_id BIGINT, -- References sections table
    roll_number VARCHAR(20),
    
    -- Academic Information
    academic_year VARCHAR(10),
    joining_grade VARCHAR(20),
    current_grade VARCHAR(20),
    
    -- Parent Information
    father_name VARCHAR(255),
    father_phone VARCHAR(20),
    father_email VARCHAR(255),
    father_occupation VARCHAR(100),
    
    mother_name VARCHAR(255),
    mother_phone VARCHAR(20),
    mother_email VARCHAR(255),
    mother_occupation VARCHAR(100),
    
    guardian_name VARCHAR(255),
    guardian_phone VARCHAR(20),
    guardian_email VARCHAR(255),
    guardian_relation VARCHAR(50),
    
    -- Additional Information
    blood_group VARCHAR(5),
    medical_conditions TEXT,
    allergies TEXT,
    transport_required BOOLEAN DEFAULT false,
    hostel_required BOOLEAN DEFAULT false,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, student_id),
    UNIQUE(tenant_id, user_id),
    UNIQUE(tenant_id, admission_number)
);

-- -----------------------------------------------------------------------------
-- PARENTS - Parent/Guardian information
-- -----------------------------------------------------------------------------
CREATE TABLE parents (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Parent Information
    parent_type VARCHAR(20) NOT NULL, -- father, mother, guardian
    occupation VARCHAR(100),
    qualification VARCHAR(100),
    annual_income VARCHAR(50),
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, user_id)
);

-- -----------------------------------------------------------------------------
-- STUDENT PARENT RELATIONS - Student to parent mappings
-- -----------------------------------------------------------------------------
CREATE TABLE student_parent_relations (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    parent_id BIGINT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
    relation_type VARCHAR(20) NOT NULL, -- father, mother, guardian
    
    -- System Fields
    is_primary BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, student_id, parent_id)
);

-- -----------------------------------------------------------------------------
-- TEACHERS - Extended teacher information
-- -----------------------------------------------------------------------------
CREATE TABLE teachers (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Teacher Information
    teacher_id VARCHAR(50) NOT NULL, -- School-specific teacher ID
    employee_id VARCHAR(50),
    joining_date DATE,
    designation VARCHAR(100),
    department VARCHAR(100),
    qualification VARCHAR(255),
    experience_years INTEGER DEFAULT 0,
    
    -- Subject Specialization
    primary_subject VARCHAR(100),
    secondary_subjects TEXT[],
    
    -- Contact Information
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    emergency_contact_relation VARCHAR(50),
    
    -- Employment Details
    employment_type VARCHAR(50) DEFAULT 'permanent', -- permanent, temporary, contract
    salary_grade VARCHAR(20),
    
    -- Additional Information
    blood_group VARCHAR(5),
    medical_conditions TEXT,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, teacher_id),
    UNIQUE(tenant_id, user_id),
    UNIQUE(tenant_id, employee_id)
);

-- -----------------------------------------------------------------------------
-- USER SESSIONS - Authentication session management
-- -----------------------------------------------------------------------------
CREATE TABLE user_sessions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Session Information
    session_token VARCHAR(255) UNIQUE NOT NULL,
    refresh_token VARCHAR(255) UNIQUE,
    device_id VARCHAR(255),
    device_name VARCHAR(255),
    device_type VARCHAR(50), -- mobile, tablet, desktop, web
    
    -- Session Details
    ip_address INET,
    user_agent TEXT,
    location_city VARCHAR(100),
    location_country VARCHAR(100),
    
    -- Session Status
    is_active BOOLEAN DEFAULT true,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE
);

-- -----------------------------------------------------------------------------
-- PASSWORD RESET TOKENS - Password reset functionality
-- -----------------------------------------------------------------------------
CREATE TABLE password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- EMAIL VERIFICATION TOKENS - Email verification functionality
-- -----------------------------------------------------------------------------
CREATE TABLE email_verification_tokens (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    token VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(tenant_id, email);
CREATE INDEX idx_users_active ON users(tenant_id, is_active);
CREATE INDEX idx_users_last_login ON users(last_login_at);

CREATE INDEX idx_user_roles_tenant_id ON user_roles(tenant_id);
CREATE INDEX idx_user_roles_name ON user_roles(tenant_id, role_name);

CREATE INDEX idx_user_role_assignments_user ON user_role_assignments(tenant_id, user_id);
CREATE INDEX idx_user_role_assignments_role ON user_role_assignments(tenant_id, role_id);
CREATE INDEX idx_user_role_assignments_active ON user_role_assignments(tenant_id, user_id, is_active);

CREATE INDEX idx_students_tenant_user ON students(tenant_id, user_id);
CREATE INDEX idx_students_student_id ON students(tenant_id, student_id);
CREATE INDEX idx_students_class_section ON students(tenant_id, class_id, section_id);

CREATE INDEX idx_parents_tenant_user ON parents(tenant_id, user_id);

CREATE INDEX idx_student_parent_relations_student ON student_parent_relations(tenant_id, student_id);
CREATE INDEX idx_student_parent_relations_parent ON student_parent_relations(tenant_id, parent_id);

CREATE INDEX idx_teachers_tenant_user ON teachers(tenant_id, user_id);
CREATE INDEX idx_teachers_teacher_id ON teachers(tenant_id, teacher_id);

CREATE INDEX idx_user_sessions_user ON user_sessions(tenant_id, user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_active ON user_sessions(tenant_id, user_id, is_active);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);

CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens(tenant_id, user_id);
CREATE INDEX idx_password_reset_tokens_expires ON password_reset_tokens(expires_at);

CREATE INDEX idx_email_verification_tokens_token ON email_verification_tokens(token);
CREATE INDEX idx_email_verification_tokens_user ON email_verification_tokens(tenant_id, user_id);
CREATE INDEX idx_email_verification_tokens_expires ON email_verification_tokens(expires_at);

-- -----------------------------------------------------------------------------
-- TRIGGERS FOR UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_roles_updated_at BEFORE UPDATE ON user_roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_parents_updated_at BEFORE UPDATE ON parents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_parent_relations_updated_at BEFORE UPDATE ON student_parent_relations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON teachers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();