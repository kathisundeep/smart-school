-- =============================================================================
-- SMART SCHOOL - MASTER SCHEMA EXECUTION SCRIPT
-- This script runs all schema files in the correct order
-- =============================================================================

-- Set client encoding and timezone
SET client_encoding = 'UTF8';
SET timezone = 'Asia/Kolkata';

-- Begin transaction
BEGIN;

SAVEPOINT before_schema_creation;

-- -----------------------------------------------------------------------------
-- EXECUTE SCHEMA FILES IN ORDER
-- -----------------------------------------------------------------------------

\echo 'Creating tenant management tables...'
\i ../schema/01_tenant_management.sql

\echo 'Creating user management tables...'
\i ../schema/02_user_management.sql

\echo 'Creating academic structure tables...'
\i ../schema/03_academic_structure.sql

\echo 'Creating attendance system tables...'
\i ../schema/04_attendance_system.sql

\echo 'Creating supporting tables...'
\i ../schema/05_supporting_tables.sql

\echo 'Creating constraints and indexes...'
\i ../schema/06_constraints_and_indexes.sql

-- -----------------------------------------------------------------------------
-- GRANT PERMISSIONS TO APPLICATION ROLES
-- -----------------------------------------------------------------------------

\echo 'Setting up permissions...'

-- Grant permissions to smart_school_app role (for API application)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO smart_school_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO smart_school_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO smart_school_app;

-- Grant permissions to smart_school_admin role (for admin operations)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO smart_school_admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO smart_school_admin;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO smart_school_admin;

-- Grant read-only permissions to smart_school_readonly role
GRANT SELECT ON ALL TABLES IN SCHEMA public TO smart_school_readonly;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO smart_school_readonly;

-- Grant permissions on future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO smart_school_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO smart_school_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO smart_school_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO smart_school_admin;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO smart_school_admin;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON FUNCTIONS TO smart_school_admin;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO smart_school_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO smart_school_readonly;

-- -----------------------------------------------------------------------------
-- VALIDATION QUERIES
-- -----------------------------------------------------------------------------

\echo 'Validating database schema...'

-- Check that all main tables exist
DO $$
DECLARE
    expected_tables TEXT[] := ARRAY[
        'tenants', 'tenant_configurations', 'tenant_modules', 'tenant_module_permissions',
        'users', 'user_roles', 'students', 'parents', 'teachers',
        'academic_years', 'classes', 'sections', 'subjects',
        'attendance_records', 'attendance_summary', 'holidays', 'exams',
        'notifications', 'audit_logs', 'file_uploads'
    ];
    table_name TEXT;
    missing_tables TEXT[] := ARRAY[]::TEXT[];
BEGIN
    FOREACH table_name IN ARRAY expected_tables LOOP
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = table_name AND table_schema = 'public') THEN
            missing_tables := array_append(missing_tables, table_name);
        END IF;
    END LOOP;
    
    IF array_length(missing_tables, 1) > 0 THEN
        RAISE EXCEPTION 'Missing tables: %', array_to_string(missing_tables, ', ');
    ELSE
        RAISE NOTICE 'All expected tables created successfully';
    END IF;
END $$;

-- Check table counts
\echo 'Table creation summary:'
SELECT schemaname, COUNT(*) as table_count 
FROM pg_tables 
WHERE schemaname = 'public' 
GROUP BY schemaname;

-- Check index counts
\echo 'Index creation summary:'
SELECT schemaname, COUNT(*) as index_count 
FROM pg_indexes 
WHERE schemaname = 'public' 
GROUP BY schemaname;

-- Check foreign key constraints
\echo 'Foreign key constraint summary:'
SELECT COUNT(*) as fk_count 
FROM information_schema.table_constraints 
WHERE constraint_type = 'FOREIGN KEY' 
AND constraint_schema = 'public';

-- Check functions
\echo 'Function creation summary:'
SELECT COUNT(*) as function_count 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_type = 'FUNCTION';

-- -----------------------------------------------------------------------------
-- FINAL COMMIT OR ROLLBACK
-- -----------------------------------------------------------------------------

-- If we reach here, everything succeeded
COMMIT;

\echo 'Database schema created successfully!';
\echo 'You can now run the sample data insertion script if needed.';

-- In case of error, uncomment the following line to rollback
-- ROLLBACK TO SAVEPOINT before_schema_creation;