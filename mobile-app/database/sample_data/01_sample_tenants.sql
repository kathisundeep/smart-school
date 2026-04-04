-- =============================================================================
-- SMART SCHOOL - SAMPLE TENANT DATA
-- Sample schools/clients for testing and demonstration
-- =============================================================================

-- Begin transaction
BEGIN;

-- -----------------------------------------------------------------------------
-- SAMPLE TENANTS (SCHOOLS)
-- -----------------------------------------------------------------------------

-- Insert sample tenants
INSERT INTO tenants (
    id, tenant_code, school_name, school_short_name, email, phone, 
    address, city, state, country, postal_code,
    principal_name, principal_email, principal_phone,
    admin_contact_name, admin_contact_email, admin_contact_phone,
    subscription_plan, subscription_status, 
    trial_start_date, trial_end_date,
    subscription_start_date, subscription_end_date,
    max_students, max_teachers, max_classes,
    is_active, created_at
) VALUES
-- Velocity High School
(1, 'velocity-hs-madinaguda', 'Velocity High School - Madinaguda', 'VHS Madinaguda', 
 'admin@velocityhighschool.edu.in', '+91-40-12345678',
 'Plot No. 123, Road No. 45, Madinaguda', 'Hyderabad', 'Telangana', 'India', '500049',
 'Dr. Rajesh Kumar', 'principal@velocityhighschool.edu.in', '+91-40-12345679',
 'Ms. Priya Sharma', 'priya.admin@velocityhighschool.edu.in', '+91-40-12345680',
 'premium', 'active',
 NULL, NULL,
 '2023-04-01', '2024-03-31',
 1000, 80, 25,
 true, CURRENT_TIMESTAMP),

-- St. Mary's Convent School
(2, 'st-marys-convent-sec', 'St. Mary\'s Convent School', 'SMCS', 
 'office@stmarysconvent.edu.in', '+91-40-23456789',
 'Church Road, Secunderabad', 'Hyderabad', 'Telangana', 'India', '500003',
 'Sister Margaret', 'principal@stmarysconvent.edu.in', '+91-40-23456790',
 'Mr. Joseph Thomas', 'admin@stmarysconvent.edu.in', '+91-40-23456791',
 'basic', 'active',
 NULL, NULL,
 '2023-06-01', '2024-05-31',
 500, 40, 15,
 true, CURRENT_TIMESTAMP),

-- Delhi Public School
(3, 'dps-gachibowli', 'Delhi Public School - Gachibowli', 'DPS Gachibowli', 
 'info@dpsgachibowli.edu.in', '+91-40-34567890',
 'Survey No. 456, Gachibowli', 'Hyderabad', 'Telangana', 'India', '500032',
 'Mr. Suresh Reddy', 'principal@dpsgachibowli.edu.in', '+91-40-34567891',
 'Mrs. Lakshmi Devi', 'admin@dpsgachibowli.edu.in', '+91-40-34567892',
 'enterprise', 'active',
 NULL, NULL,
 '2023-04-01', '2024-03-31',
 1500, 120, 35,
 true, CURRENT_TIMESTAMP),

-- Kendriya Vidyalaya
(4, 'kv-secunderabad', 'Kendriya Vidyalaya Secunderabad', 'KV Secunderabad', 
 'kvsecunderabad@gmail.com', '+91-40-45678901',
 'Trimulgherry, Secunderabad', 'Hyderabad', 'Telangana', 'India', '500015',
 'Dr. A.K. Verma', 'principal@kvsecunderabad.edu.in', '+91-40-45678902',
 'Mr. B.N. Rao', 'admin@kvsecunderabad.edu.in', '+91-40-45678903',
 'basic', 'active',
 NULL, NULL,
 '2023-04-01', '2024-03-31',
 800, 60, 20,
 true, CURRENT_TIMESTAMP),

-- International School (Trial)
(5, 'intl-school-hitec', 'International School of Hyderabad', 'ISH', 
 'admissions@ishyd.edu.in', '+91-40-56789012',
 'HITEC City, Madhapur', 'Hyderabad', 'Telangana', 'India', '500081',
 'Ms. Jennifer Williams', 'principal@ishyd.edu.in', '+91-40-56789013',
 'Mr. Rahul Gupta', 'admin@ishyd.edu.in', '+91-40-56789014',
 'premium', 'trial',
 CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days',
 NULL, NULL,
 1200, 90, 30,
 true, CURRENT_TIMESTAMP);

-- Set the sequence to continue from the next number
SELECT setval('tenants_id_seq', 5, true);

-- -----------------------------------------------------------------------------
-- TENANT CONFIGURATIONS
-- -----------------------------------------------------------------------------

INSERT INTO tenant_configurations (
    tenant_id, logo_url, primary_color, secondary_color, accent_color,
    background_color, text_color, card_color,
    dark_mode_enabled, dark_primary_color, dark_background_color,
    dark_card_color, dark_text_color,
    app_name, app_tagline, default_language, supported_languages,
    timezone, date_format, time_format,
    academic_year_start_month, working_days_per_week,
    working_days, school_start_time, school_end_time,
    attendance_marking_time, late_arrival_time, minimum_attendance_percentage
) VALUES
-- Velocity High School Configuration
(1, 'https://velocityhighschool.edu.in/logo.png', '#2563eb', '#dc2626', '#059669',
 '#f1f5f9', '#0f172a', '#ffffff',
 true, '#3b82f6', '#1e293b', '#334155', '#f1f5f9',
 'VHS Mobile', 'Excellence in Education', 'en', ARRAY['en', 'hi', 'te'],
 'Asia/Kolkata', 'DD-MM-YYYY', '12h',
 4, 6, ARRAY['monday','tuesday','wednesday','thursday','friday','saturday'],
 '08:00:00', '15:30:00', '09:30:00', '09:15:00', 75.00),

-- St. Mary's Configuration
(2, 'https://stmarysconvent.edu.in/logo.png', '#7c3aed', '#059669', '#dc2626',
 '#faf7ff', '#1e1b31', '#ffffff',
 true, '#8b5cf6', '#1e1b31', '#2d2438', '#f8fafc',
 'SMCS Mobile', 'Faith, Discipline, Excellence', 'en', ARRAY['en', 'hi'],
 'Asia/Kolkata', 'DD-MM-YYYY', '12h',
 4, 6, ARRAY['monday','tuesday','wednesday','thursday','friday','saturday'],
 '07:45:00', '15:00:00', '09:00:00', '08:45:00', 80.00),

-- DPS Configuration
(3, 'https://dpsgachibowli.edu.in/logo.png', '#dc2626', '#2563eb', '#059669',
 '#fef2f2', '#1f2937', '#ffffff',
 true, '#ef4444', '#1f2937', '#374151', '#f9fafb',
 'DPS Mobile', 'Service Before Self', 'en', ARRAY['en', 'hi', 'te'],
 'Asia/Kolkata', 'DD-MM-YYYY', '12h',
 4, 6, ARRAY['monday','tuesday','wednesday','thursday','friday','saturday'],
 '08:15:00', '16:00:00', '09:45:00', '09:30:00', 75.00),

-- KV Configuration
(4, 'https://kvsecunderabad.edu.in/logo.png', '#059669', '#dc2626', '#2563eb',
 '#f0fdf4', '#14532d', '#ffffff',
 true, '#10b981', '#14532d', '#166534', '#f0fdf4',
 'KV Mobile', 'Knowledge is Power', 'en', ARRAY['en', 'hi'],
 'Asia/Kolkata', 'DD-MM-YYYY', '12h',
 4, 6, ARRAY['monday','tuesday','wednesday','thursday','friday','saturday'],
 '08:00:00', '14:30:00', '09:00:00', '08:45:00', 75.00),

-- International School Configuration
(5, 'https://ishyd.edu.in/logo.png', '#1d4ed8', '#059669', '#dc2626',
 '#eff6ff', '#1e3a8a', '#ffffff',
 true, '#3b82f6', '#1e3a8a', '#1e40af', '#eff6ff',
 'ISH Mobile', 'Global Education, Local Values', 'en', ARRAY['en'],
 'Asia/Kolkata', 'DD-MM-YYYY', '12h',
 4, 5, ARRAY['monday','tuesday','wednesday','thursday','friday'],
 '08:30:00', '15:45:00', '10:00:00', '09:45:00', 80.00);

-- -----------------------------------------------------------------------------
-- TENANT MODULES
-- -----------------------------------------------------------------------------

-- Velocity High School Modules
INSERT INTO tenant_modules (tenant_id, module_name, is_enabled, module_order, custom_label, icon, color, configuration) VALUES
(1, 'dashboard', true, 1, 'Dashboard', 'dashboard', '#2563eb', '{"show_announcements": true, "show_attendance_summary": true}'),
(1, 'attendance', true, 2, 'Attendance', 'calendar-check', '#059669', '{"allow_parent_view": true, "show_monthly_summary": true}'),
(1, 'assignments', true, 3, 'Assignments', 'book', '#dc2626', '{"allow_submissions": true, "due_date_alerts": true}'),
(1, 'timetable', true, 4, 'Time Table', 'clock', '#7c3aed', '{"show_teacher_name": true, "show_room_number": true}'),
(1, 'fees', true, 5, 'Fees', 'credit-card', '#059669', '{"online_payment": true, "installment_support": true}'),
(1, 'transport', true, 6, 'Transport', 'bus', '#dc2626', '{"live_tracking": true, "route_optimization": true}'),
(1, 'notifications', true, 7, 'Notifications', 'bell', '#2563eb', '{"push_notifications": true, "email_notifications": true}'),
(1, 'exams', true, 8, 'Exams', 'graduation-cap', '#7c3aed', '{"online_exams": false, "result_publishing": true}'),
(1, 'library', true, 9, 'Library', 'book-open', '#059669', '{"digital_catalog": true, "reservation_system": true}');

-- St. Mary's Convent School Modules (Basic plan - fewer modules)
INSERT INTO tenant_modules (tenant_id, module_name, is_enabled, module_order, custom_label, icon, color, configuration) VALUES
(2, 'dashboard', true, 1, 'Dashboard', 'dashboard', '#7c3aed', '{"show_announcements": true}'),
(2, 'attendance', true, 2, 'Attendance', 'calendar-check', '#059669', '{"allow_parent_view": true}'),
(2, 'assignments', true, 3, 'Homework', 'book', '#dc2626', '{"allow_submissions": false}'),
(2, 'timetable', true, 4, 'Time Table', 'clock', '#7c3aed', '{"show_teacher_name": true}'),
(2, 'fees', true, 5, 'Fees', 'credit-card', '#059669', '{"online_payment": false}'),
(2, 'notifications', true, 6, 'Notices', 'bell', '#7c3aed', '{"push_notifications": true}'),
(2, 'transport', false, 7, 'Transport', 'bus', '#dc2626', '{}'); -- Disabled

-- DPS Gachibowli Modules (Enterprise plan - all modules)
INSERT INTO tenant_modules (tenant_id, module_name, is_enabled, module_order, custom_label, icon, color, configuration) VALUES
(3, 'dashboard', true, 1, 'Dashboard', 'dashboard', '#dc2626', '{"show_announcements": true, "show_analytics": true}'),
(3, 'attendance', true, 2, 'Attendance', 'calendar-check', '#059669', '{"biometric_integration": true, "real_time_alerts": true}'),
(3, 'assignments', true, 3, 'Assignments', 'book', '#2563eb', '{"plagiarism_check": true, "peer_review": true}'),
(3, 'timetable', true, 4, 'Time Table', 'clock', '#7c3aed', '{"conflict_detection": true, "substitute_teacher": true}'),
(3, 'fees', true, 5, 'Fees', 'credit-card', '#059669', '{"multiple_gateways": true, "auto_receipts": true}'),
(3, 'transport', true, 6, 'Transport', 'bus', '#dc2626', '{"gps_tracking": true, "parent_app": true}'),
(3, 'notifications', true, 7, 'Notifications', 'bell', '#2563eb', '{"multilingual": true, "scheduled_messages": true}'),
(3, 'exams', true, 8, 'Examinations', 'graduation-cap', '#7c3aed', '{"online_proctoring": true, "ai_evaluation": true}'),
(3, 'library', true, 9, 'Library', 'book-open', '#059669', '{"rfid_integration": true, "digital_resources": true}'),
(3, 'events', true, 10, 'Events', 'calendar', '#dc2626', '{"online_registration": true, "photo_gallery": true}'),
(3, 'reports', true, 11, 'Reports', 'chart-bar', '#2563eb', '{"custom_reports": true, "data_export": true}');

-- -----------------------------------------------------------------------------
-- TENANT MODULE PERMISSIONS
-- -----------------------------------------------------------------------------

-- Set up role-based permissions for Velocity High School
INSERT INTO tenant_module_permissions (tenant_id, module_name, role, permissions) VALUES
-- Student permissions
(1, 'dashboard', 'student', ARRAY['view']),
(1, 'attendance', 'student', ARRAY['view']),
(1, 'assignments', 'student', ARRAY['view', 'submit']),
(1, 'timetable', 'student', ARRAY['view']),
(1, 'fees', 'student', ARRAY['view', 'pay']),
(1, 'notifications', 'student', ARRAY['view']),
-- Parent permissions
(1, 'dashboard', 'parent', ARRAY['view']),
(1, 'attendance', 'parent', ARRAY['view']),
(1, 'assignments', 'parent', ARRAY['view']),
(1, 'fees', 'parent', ARRAY['view', 'pay']),
(1, 'notifications', 'parent', ARRAY['view']),
-- Teacher permissions
(1, 'dashboard', 'teacher', ARRAY['view']),
(1, 'attendance', 'teacher', ARRAY['view', 'mark', 'edit']),
(1, 'assignments', 'teacher', ARRAY['view', 'create', 'edit', 'grade']),
(1, 'timetable', 'teacher', ARRAY['view']),
(1, 'notifications', 'teacher', ARRAY['view', 'create']),
-- Admin permissions
(1, 'dashboard', 'admin', ARRAY['view', 'manage']),
(1, 'attendance', 'admin', ARRAY['view', 'edit', 'delete', 'report']),
(1, 'assignments', 'admin', ARRAY['view', 'create', 'edit', 'delete']),
(1, 'fees', 'admin', ARRAY['view', 'create', 'edit', 'delete', 'report']),
(1, 'notifications', 'admin', ARRAY['view', 'create', 'edit', 'delete', 'broadcast']);

-- -----------------------------------------------------------------------------
-- TENANT SUBSCRIPTIONS
-- -----------------------------------------------------------------------------

INSERT INTO tenant_subscriptions (
    tenant_id, plan_name, plan_type, billing_amount, currency,
    billing_cycle_start, billing_cycle_end, next_billing_date,
    payment_status, payment_method, transaction_id, payment_date,
    student_limit, teacher_limit, storage_limit_gb, is_active
) VALUES
-- Velocity High School - Premium Annual
(1, 'Premium Plan', 'yearly', 150000.00, 'INR',
 '2023-04-01', '2024-03-31', '2024-04-01',
 'paid', 'bank_transfer', 'TXN2023040101', '2023-03-25 10:30:00+05:30',
 1000, 80, 50, true),

-- St. Mary's - Basic Monthly
(2, 'Basic Plan', 'monthly', 15000.00, 'INR',
 '2024-01-01', '2024-01-31', '2024-02-01',
 'paid', 'upi', 'UPI2024010101', '2023-12-28 14:15:00+05:30',
 500, 40, 10, true),

-- DPS - Enterprise Annual
(3, 'Enterprise Plan', 'yearly', 300000.00, 'INR',
 '2023-04-01', '2024-03-31', '2024-04-01',
 'paid', 'card', 'CARD2023040301', '2023-03-20 16:45:00+05:30',
 1500, 120, 100, true),

-- KV - Basic Annual (Government discount)
(4, 'Basic Plan', 'yearly', 50000.00, 'INR',
 '2023-04-01', '2024-03-31', '2024-04-01',
 'paid', 'bank_transfer', 'GOV2023040401', '2023-03-15 09:00:00+05:30',
 800, 60, 20, true),

-- International School - Trial
(5, 'Premium Trial', 'trial', 0.00, 'INR',
 CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days', NULL,
 'paid', 'trial', 'TRIAL2024010501', CURRENT_TIMESTAMP,
 1200, 90, 30, true);

-- Commit the transaction
COMMIT;

-- Display summary
\echo 'Sample tenant data inserted successfully!';
\echo '';
\echo 'Created tenants:';
SELECT tenant_code, school_name, subscription_status FROM tenants ORDER BY id;