-- =============================================================================
-- SMART SCHOOL - SUPPORTING TABLES SCHEMA
-- Notifications, audit logs, file management, and other supporting tables
-- =============================================================================

-- -----------------------------------------------------------------------------
-- NOTIFICATIONS - System notifications and messages
-- -----------------------------------------------------------------------------
CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Notification Information
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50) DEFAULT 'info', -- info, warning, success, error, attendance, fee, exam
    
    -- Targeting
    sender_id BIGINT REFERENCES users(id),
    recipient_type VARCHAR(50) NOT NULL, -- user, role, class, all, custom
    recipient_id BIGINT, -- user_id, role_id, class_id, etc.
    recipient_roles TEXT[], -- For role-based notifications
    recipient_classes TEXT[], -- For class-based notifications
    
    -- Content Details
    short_description TEXT,
    action_url TEXT,
    action_button_text VARCHAR(100),
    
    -- Media
    image_url TEXT,
    attachment_urls TEXT[],
    
    -- Scheduling
    scheduled_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Status
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    priority INTEGER DEFAULT 0, -- 0=normal, 1=high, 2=urgent
    
    -- Delivery Channels
    send_push BOOLEAN DEFAULT true,
    send_email BOOLEAN DEFAULT false,
    send_sms BOOLEAN DEFAULT false,
    in_app_only BOOLEAN DEFAULT false,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT
);

-- -----------------------------------------------------------------------------
-- USER NOTIFICATIONS - Individual notification delivery tracking
-- -----------------------------------------------------------------------------
CREATE TABLE user_notifications (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    notification_id BIGINT NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Delivery Status
    is_delivered BOOLEAN DEFAULT false,
    delivered_at TIMESTAMP WITH TIME ZONE,
    delivery_method VARCHAR(50), -- push, email, sms, in_app
    
    -- Read Status
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Action Status
    is_clicked BOOLEAN DEFAULT false,
    clicked_at TIMESTAMP WITH TIME ZONE,
    
    -- Delivery Attempts
    delivery_attempts INTEGER DEFAULT 0,
    last_delivery_attempt TIMESTAMP WITH TIME ZONE,
    delivery_error TEXT,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, notification_id, user_id)
);

-- -----------------------------------------------------------------------------
-- AUDIT LOGS - System activity tracking
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Action Information
    action VARCHAR(100) NOT NULL, -- create, update, delete, login, logout, view, etc.
    resource_type VARCHAR(100) NOT NULL, -- user, student, attendance, etc.
    resource_id VARCHAR(100), -- ID of the affected resource
    
    -- User Information
    user_id BIGINT REFERENCES users(id),
    user_email VARCHAR(255),
    user_role VARCHAR(50),
    
    -- Request Information
    ip_address INET,
    user_agent TEXT,
    request_url TEXT,
    request_method VARCHAR(10),
    request_headers JSONB,
    request_body JSONB,
    
    -- Response Information
    response_status INTEGER,
    response_body JSONB,
    
    -- Change Tracking
    old_values JSONB,
    new_values JSONB,
    changed_fields TEXT[],
    
    -- Additional Context
    session_id VARCHAR(255),
    transaction_id VARCHAR(255),
    correlation_id VARCHAR(255),
    
    -- Metadata
    description TEXT,
    tags TEXT[],
    severity VARCHAR(20) DEFAULT 'info', -- debug, info, warning, error, critical
    
    -- System Fields
    occurred_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- FILE UPLOADS - Document and file management
-- -----------------------------------------------------------------------------
CREATE TABLE file_uploads (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- File Information
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) UNIQUE NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100),
    file_extension VARCHAR(10),
    
    -- File Metadata
    file_hash VARCHAR(255), -- For duplicate detection
    width INTEGER, -- For images
    height INTEGER, -- For images
    duration INTEGER, -- For videos/audio in seconds
    
    -- Upload Information
    uploaded_by BIGINT REFERENCES users(id),
    upload_session_id VARCHAR(255),
    
    -- Usage Context
    entity_type VARCHAR(100), -- user_profile, student_document, notification_attachment
    entity_id BIGINT,
    
    -- File Categories
    category VARCHAR(100) DEFAULT 'general', -- profile_picture, document, certificate, report
    subcategory VARCHAR(100),
    
    -- Access Control
    is_public BOOLEAN DEFAULT false,
    access_roles TEXT[],
    access_users BIGINT[],
    
    -- Status
    upload_status VARCHAR(20) DEFAULT 'completed', -- pending, completed, failed, deleted
    virus_scan_status VARCHAR(20) DEFAULT 'pending', -- pending, clean, infected, skipped
    virus_scan_result TEXT,
    
    -- Metadata
    description TEXT,
    tags TEXT[],
    alt_text TEXT, -- For accessibility
    
    -- Lifecycle
    expires_at TIMESTAMP WITH TIME ZONE,
    is_temporary BOOLEAN DEFAULT false,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT
);

-- -----------------------------------------------------------------------------
-- SYSTEM SETTINGS - Global system configuration
-- -----------------------------------------------------------------------------
CREATE TABLE system_settings (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT REFERENCES tenants(id) ON DELETE CASCADE, -- NULL for global settings
    
    -- Setting Information
    setting_key VARCHAR(255) NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(50) DEFAULT 'string', -- string, integer, boolean, json, array
    
    -- Setting Metadata
    display_name VARCHAR(255),
    description TEXT,
    category VARCHAR(100),
    
    -- Validation
    validation_rules JSONB,
    default_value TEXT,
    possible_values TEXT[],
    
    -- Access Control
    is_public BOOLEAN DEFAULT false,
    required_role VARCHAR(50),
    
    -- System Fields
    is_encrypted BOOLEAN DEFAULT false,
    is_system BOOLEAN DEFAULT false, -- System settings cannot be deleted
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, setting_key)
);

-- -----------------------------------------------------------------------------
-- EMAIL TEMPLATES - Email template management
-- -----------------------------------------------------------------------------
CREATE TABLE email_templates (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Template Information
    template_name VARCHAR(100) NOT NULL,
    template_code VARCHAR(50) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    
    -- Template Content
    html_content TEXT,
    text_content TEXT,
    
    -- Template Variables
    variables JSONB DEFAULT '{}', -- Available variables for the template
    sample_data JSONB DEFAULT '{}', -- Sample data for preview
    
    -- Template Configuration
    from_email VARCHAR(255),
    from_name VARCHAR(255),
    reply_to EMAIL,
    
    -- Usage Context
    trigger_event VARCHAR(100), -- user_registration, password_reset, attendance_alert
    language VARCHAR(5) DEFAULT 'en',
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_default BOOLEAN DEFAULT false,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, template_code, language)
);

-- -----------------------------------------------------------------------------
-- SMS TEMPLATES - SMS template management
-- -----------------------------------------------------------------------------
CREATE TABLE sms_templates (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Template Information
    template_name VARCHAR(100) NOT NULL,
    template_code VARCHAR(50) NOT NULL,
    message_content TEXT NOT NULL,
    
    -- Template Configuration
    variables JSONB DEFAULT '{}',
    sample_data JSONB DEFAULT '{}',
    
    -- Usage Context
    trigger_event VARCHAR(100),
    language VARCHAR(5) DEFAULT 'en',
    
    -- Limits
    max_length INTEGER DEFAULT 160,
    is_unicode BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_default BOOLEAN DEFAULT false,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, template_code, language)
);

-- -----------------------------------------------------------------------------
-- COMMUNICATION LOGS - Track all outbound communications
-- -----------------------------------------------------------------------------
CREATE TABLE communication_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Communication Information
    communication_type VARCHAR(50) NOT NULL, -- email, sms, push, in_app
    recipient_type VARCHAR(50) NOT NULL, -- user, phone, email
    recipient_identifier VARCHAR(255) NOT NULL, -- user_id, phone, email address
    
    -- Message Details
    subject VARCHAR(255),
    message_content TEXT,
    template_id BIGINT,
    template_variables JSONB,
    
    -- Delivery Information
    provider VARCHAR(100), -- AWS SES, Twilio, Firebase, etc.
    provider_message_id VARCHAR(255),
    
    -- Status Tracking
    status VARCHAR(50) DEFAULT 'pending', -- pending, sent, delivered, failed, bounced
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    failed_at TIMESTAMP WITH TIME ZONE,
    failure_reason TEXT,
    
    -- Response Tracking
    opened_at TIMESTAMP WITH TIME ZONE,
    clicked_at TIMESTAMP WITH TIME ZONE,
    unsubscribed_at TIMESTAMP WITH TIME ZONE,
    
    -- Cost Tracking
    cost_amount DECIMAL(10,4),
    cost_currency VARCHAR(3) DEFAULT 'INR',
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- API KEYS - External API key management
-- -----------------------------------------------------------------------------
CREATE TABLE api_keys (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Key Information
    key_name VARCHAR(100) NOT NULL,
    key_value VARCHAR(255) UNIQUE NOT NULL,
    key_secret VARCHAR(255),
    
    -- Key Configuration
    provider VARCHAR(100) NOT NULL, -- sms_provider, email_provider, payment_gateway
    environment VARCHAR(20) DEFAULT 'production', -- sandbox, production
    
    -- Permissions and Limits
    permissions JSONB DEFAULT '{}',
    rate_limit_per_hour INTEGER,
    rate_limit_per_day INTEGER,
    usage_count BIGINT DEFAULT 0,
    last_used_at TIMESTAMP WITH TIME ZONE,
    
    -- Security
    is_encrypted BOOLEAN DEFAULT true,
    allowed_ips INET[],
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, key_name)
);

-- -----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_notifications_tenant_id ON notifications(tenant_id);
CREATE INDEX idx_notifications_recipient ON notifications(tenant_id, recipient_type, recipient_id);
CREATE INDEX idx_notifications_type ON notifications(tenant_id, notification_type);
CREATE INDEX idx_notifications_scheduled ON notifications(tenant_id, scheduled_at);
CREATE INDEX idx_notifications_priority ON notifications(tenant_id, priority);

CREATE INDEX idx_user_notifications_user ON user_notifications(tenant_id, user_id);
CREATE INDEX idx_user_notifications_unread ON user_notifications(tenant_id, user_id, is_read);
CREATE INDEX idx_user_notifications_notification ON user_notifications(tenant_id, notification_id);

CREATE INDEX idx_audit_logs_tenant_id ON audit_logs(tenant_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(tenant_id, user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(tenant_id, resource_type, resource_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(tenant_id, action);
CREATE INDEX idx_audit_logs_occurred_at ON audit_logs(tenant_id, occurred_at);
CREATE INDEX idx_audit_logs_severity ON audit_logs(tenant_id, severity);

CREATE INDEX idx_file_uploads_tenant_id ON file_uploads(tenant_id);
CREATE INDEX idx_file_uploads_entity ON file_uploads(tenant_id, entity_type, entity_id);
CREATE INDEX idx_file_uploads_uploaded_by ON file_uploads(tenant_id, uploaded_by);
CREATE INDEX idx_file_uploads_category ON file_uploads(tenant_id, category);
CREATE INDEX idx_file_uploads_hash ON file_uploads(file_hash);

CREATE INDEX idx_system_settings_tenant_key ON system_settings(tenant_id, setting_key);
CREATE INDEX idx_system_settings_category ON system_settings(tenant_id, category);

CREATE INDEX idx_email_templates_tenant_code ON email_templates(tenant_id, template_code);
CREATE INDEX idx_email_templates_trigger ON email_templates(tenant_id, trigger_event);

CREATE INDEX idx_sms_templates_tenant_code ON sms_templates(tenant_id, template_code);
CREATE INDEX idx_sms_templates_trigger ON sms_templates(tenant_id, trigger_event);

CREATE INDEX idx_communication_logs_tenant_id ON communication_logs(tenant_id);
CREATE INDEX idx_communication_logs_recipient ON communication_logs(tenant_id, recipient_identifier);
CREATE INDEX idx_communication_logs_type ON communication_logs(tenant_id, communication_type);
CREATE INDEX idx_communication_logs_status ON communication_logs(tenant_id, status);
CREATE INDEX idx_communication_logs_sent_at ON communication_logs(tenant_id, sent_at);

CREATE INDEX idx_api_keys_tenant_id ON api_keys(tenant_id);
CREATE INDEX idx_api_keys_provider ON api_keys(tenant_id, provider);
CREATE INDEX idx_api_keys_active ON api_keys(tenant_id, is_active);

-- -----------------------------------------------------------------------------
-- TRIGGERS FOR UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_notifications_updated_at BEFORE UPDATE ON user_notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_file_uploads_updated_at BEFORE UPDATE ON file_uploads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_templates_updated_at BEFORE UPDATE ON email_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sms_templates_updated_at BEFORE UPDATE ON sms_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_communication_logs_updated_at BEFORE UPDATE ON communication_logs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();