-- =============================================================================
-- SMART SCHOOL - DATABASE SETUP SCRIPT
-- Initial database and user setup
-- =============================================================================

-- This script should be run by a database administrator
-- It creates the database and necessary users/roles

-- -----------------------------------------------------------------------------
-- CREATE DATABASE
-- -----------------------------------------------------------------------------

-- Create the main database
CREATE DATABASE smart_school_db 
    WITH 
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.UTF-8'
    LC_CTYPE = 'en_US.UTF-8'
    TEMPLATE = template0;

-- Connect to the new database
\c smart_school_db;

-- -----------------------------------------------------------------------------
-- CREATE EXTENSIONS
-- -----------------------------------------------------------------------------

-- Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";     -- UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- Cryptographic functions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- Trigram matching for fuzzy search
CREATE EXTENSION IF NOT EXISTS "btree_gin";     -- GIN indexing for arrays
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements"; -- Performance monitoring

-- -----------------------------------------------------------------------------
-- CREATE CUSTOM TYPES
-- -----------------------------------------------------------------------------

-- Create enum types for commonly used status fields
CREATE TYPE user_role_type AS ENUM (
    'student', 'parent', 'teacher', 'management', 'admin', 'super_admin'
);

CREATE TYPE attendance_status_type AS ENUM (
    'present', 'absent', 'late', 'excused', 'medical', 'suspended'
);

CREATE TYPE subscription_status_type AS ENUM (
    'active', 'inactive', 'suspended', 'trial', 'expired'
);

CREATE TYPE notification_type_enum AS ENUM (
    'info', 'warning', 'success', 'error', 'attendance', 'fee', 'exam', 'assignment'
);

CREATE TYPE day_type_enum AS ENUM (
    'working', 'weekend', 'holiday', 'exam'
);

CREATE TYPE gender_type AS ENUM (
    'male', 'female', 'other'
);

-- -----------------------------------------------------------------------------
-- CREATE DATABASE ROLES
-- -----------------------------------------------------------------------------

-- Create application roles with specific permissions
CREATE ROLE smart_school_app;
CREATE ROLE smart_school_admin;
CREATE ROLE smart_school_readonly;

-- Grant database connection permissions
GRANT CONNECT ON DATABASE smart_school_db TO smart_school_app;
GRANT CONNECT ON DATABASE smart_school_db TO smart_school_admin;
GRANT CONNECT ON DATABASE smart_school_db TO smart_school_readonly;

-- Grant schema usage permissions
GRANT USAGE ON SCHEMA public TO smart_school_app;
GRANT USAGE ON SCHEMA public TO smart_school_admin;
GRANT USAGE ON SCHEMA public TO smart_school_readonly;

-- -----------------------------------------------------------------------------
-- CREATE APPLICATION USERS
-- -----------------------------------------------------------------------------

-- Create application database users
CREATE USER smart_school_api_user WITH PASSWORD 'your_secure_password_here';
CREATE USER smart_school_admin_user WITH PASSWORD 'your_admin_password_here';
CREATE USER smart_school_read_user WITH PASSWORD 'your_readonly_password_here';

-- Assign roles to users
GRANT smart_school_app TO smart_school_api_user;
GRANT smart_school_admin TO smart_school_admin_user;
GRANT smart_school_readonly TO smart_school_read_user;

-- -----------------------------------------------------------------------------
-- HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

-- Function to generate tenant codes
CREATE OR REPLACE FUNCTION generate_tenant_code(school_name TEXT)
RETURNS VARCHAR(50) AS $$
DECLARE
    base_code VARCHAR(50);
    final_code VARCHAR(50);
    counter INTEGER := 1;
BEGIN
    -- Generate base code from school name
    base_code := LOWER(REGEXP_REPLACE(
        REGEXP_REPLACE(school_name, '[^a-zA-Z0-9\s]', '', 'g'),
        '\s+', '-', 'g'
    ));
    
    -- Limit to 45 characters to allow for suffixes
    base_code := SUBSTRING(base_code FROM 1 FOR 45);
    
    final_code := base_code;
    
    -- Ensure uniqueness
    WHILE EXISTS (SELECT 1 FROM tenants WHERE tenant_code = final_code) LOOP
        final_code := base_code || '-' || counter;
        counter := counter + 1;
    END LOOP;
    
    RETURN final_code;
END;
$$ LANGUAGE plpgsql;

-- Function to validate email addresses
CREATE OR REPLACE FUNCTION is_valid_email(email_address TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN email_address ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$';
END;
$$ LANGUAGE plpgsql;

-- Function to generate secure passwords
CREATE OR REPLACE FUNCTION generate_secure_password(length INTEGER DEFAULT 12)
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    password TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..length LOOP
        password := password || SUBSTRING(chars FROM (RANDOM() * LENGTH(chars))::INTEGER + 1 FOR 1);
    END LOOP;
    RETURN password;
END;
$$ LANGUAGE plpgsql;

-- Function to hash passwords
CREATE OR REPLACE FUNCTION hash_password(plain_password TEXT, salt TEXT DEFAULT NULL)
RETURNS JSON AS $$
DECLARE
    password_salt TEXT;
    password_hash TEXT;
BEGIN
    -- Generate salt if not provided
    IF salt IS NULL THEN
        password_salt := encode(gen_random_bytes(32), 'hex');
    ELSE
        password_salt := salt;
    END IF;
    
    -- Hash password with salt
    password_hash := encode(digest(plain_password || password_salt, 'sha256'), 'hex');
    
    RETURN json_build_object(
        'hash', password_hash,
        'salt', password_salt
    );
END;
$$ LANGUAGE plpgsql;

-- Function to verify passwords
CREATE OR REPLACE FUNCTION verify_password(plain_password TEXT, stored_hash TEXT, stored_salt TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN stored_hash = encode(digest(plain_password || stored_salt, 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql;

-- Function to generate student/teacher IDs
CREATE OR REPLACE FUNCTION generate_user_id(tenant_code TEXT, user_type TEXT, year INTEGER DEFAULT NULL)
RETURNS VARCHAR(50) AS $$
DECLARE
    prefix VARCHAR(10);
    year_suffix VARCHAR(5);
    counter INTEGER;
    new_id VARCHAR(50);
BEGIN
    -- Set prefix based on user type
    CASE LOWER(user_type)
        WHEN 'student' THEN prefix := 'STU';
        WHEN 'teacher' THEN prefix := 'TEA';
        WHEN 'parent' THEN prefix := 'PAR';
        ELSE prefix := 'USR';
    END CASE;
    
    -- Set year suffix
    IF year IS NULL THEN
        year_suffix := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
    ELSE
        year_suffix := year::TEXT;
    END IF;
    
    -- Get next counter for this type and year
    SELECT COALESCE(MAX(
        CAST(SUBSTRING(
            CASE 
                WHEN user_type = 'student' THEN student_id
                WHEN user_type = 'teacher' THEN teacher_id
                ELSE NULL
            END
        FROM LENGTH(UPPER(tenant_code) || prefix || year_suffix) + 1) AS INTEGER)
    ), 0) + 1 INTO counter
    FROM (
        SELECT student_id FROM students WHERE tenant_id = (SELECT id FROM tenants WHERE tenant_code = tenant_code)
        UNION ALL
        SELECT teacher_id FROM teachers WHERE tenant_id = (SELECT id FROM tenants WHERE tenant_code = tenant_code)
    ) AS user_ids;
    
    new_id := UPPER(tenant_code) || prefix || year_suffix || LPAD(counter::TEXT, 4, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate attendance percentage
CREATE OR REPLACE FUNCTION calculate_attendance_percentage(
    p_tenant_id BIGINT,
    p_student_id BIGINT,
    p_start_date DATE,
    p_end_date DATE
) RETURNS NUMERIC(5,2) AS $$
DECLARE
    total_working_days INTEGER;
    present_days INTEGER;
    attendance_percentage NUMERIC(5,2);
BEGIN
    -- Count total working days in the period
    SELECT COUNT(*) INTO total_working_days
    FROM working_days_calendar w
    WHERE w.tenant_id = p_tenant_id
    AND w.calendar_date BETWEEN p_start_date AND p_end_date
    AND w.is_working_day = true;
    
    -- Count present days
    SELECT COUNT(*) INTO present_days
    FROM attendance_records a
    WHERE a.tenant_id = p_tenant_id
    AND a.student_id = p_student_id
    AND a.attendance_date BETWEEN p_start_date AND p_end_date
    AND a.status IN ('present', 'late'); -- Late is considered present
    
    -- Calculate percentage
    IF total_working_days > 0 THEN
        attendance_percentage := ROUND((present_days * 100.0 / total_working_days), 2);
    ELSE
        attendance_percentage := 0;
    END IF;
    
    RETURN attendance_percentage;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- DATABASE SETTINGS
-- -----------------------------------------------------------------------------

-- Set timezone
SET timezone = 'Asia/Kolkata';

-- Set default search path
ALTER DATABASE smart_school_db SET search_path = public;

-- Enable row-level security
ALTER DATABASE smart_school_db SET row_security = on;

-- -----------------------------------------------------------------------------
-- COMMENTS
-- -----------------------------------------------------------------------------

COMMENT ON DATABASE smart_school_db IS 'Smart School Management System - Multi-tenant database';
COMMENT ON FUNCTION generate_tenant_code(TEXT) IS 'Generates unique tenant codes from school names';
COMMENT ON FUNCTION hash_password(TEXT, TEXT) IS 'Hashes passwords with salt for secure storage';
COMMENT ON FUNCTION verify_password(TEXT, TEXT, TEXT) IS 'Verifies plain text password against stored hash and salt';
COMMENT ON FUNCTION generate_user_id(TEXT, TEXT, INTEGER) IS 'Generates unique user IDs for students, teachers, etc.';
COMMENT ON FUNCTION calculate_attendance_percentage(BIGINT, BIGINT, DATE, DATE) IS 'Calculates attendance percentage for a student in a date range';