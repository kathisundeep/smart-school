-- =============================================================================
-- SMART SCHOOL - TENANT MANAGEMENT SCHEMA
-- Multi-tenant architecture for managing multiple schools/clients
-- =============================================================================

-- -----------------------------------------------------------------------------
-- TENANTS TABLE - Master table for all schools/clients
-- -----------------------------------------------------------------------------
CREATE TABLE tenants (
    id BIGSERIAL PRIMARY KEY,
    tenant_code VARCHAR(50) UNIQUE NOT NULL, -- e.g., 'velocity-hs', 'st-marys'
    school_name VARCHAR(255) NOT NULL,
    school_short_name VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    postal_code VARCHAR(20),
    
    -- Contact Information
    principal_name VARCHAR(255),
    principal_email VARCHAR(255),
    principal_phone VARCHAR(20),
    admin_contact_name VARCHAR(255),
    admin_contact_email VARCHAR(255),
    admin_contact_phone VARCHAR(20),
    
    -- Subscription & Status
    subscription_plan VARCHAR(50) DEFAULT 'basic', -- basic, premium, enterprise
    subscription_status VARCHAR(20) DEFAULT 'active', -- active, inactive, suspended, trial
    trial_start_date DATE,
    trial_end_date DATE,
    subscription_start_date DATE,
    subscription_end_date DATE,
    max_students INTEGER DEFAULT 500,
    max_teachers INTEGER DEFAULT 50,
    max_classes INTEGER DEFAULT 20,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT
);

-- -----------------------------------------------------------------------------
-- TENANT CONFIGURATIONS - School-specific branding and settings
-- -----------------------------------------------------------------------------
CREATE TABLE tenant_configurations (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Branding
    logo_url TEXT,
    favicon_url TEXT,
    primary_color VARCHAR(7) DEFAULT '#2563eb',
    secondary_color VARCHAR(7) DEFAULT '#dc2626',
    accent_color VARCHAR(7) DEFAULT '#059669',
    background_color VARCHAR(7) DEFAULT '#f1f5f9',
    text_color VARCHAR(7) DEFAULT '#0f172a',
    card_color VARCHAR(7) DEFAULT '#ffffff',
    
    -- Theme Settings
    dark_mode_enabled BOOLEAN DEFAULT true,
    dark_primary_color VARCHAR(7) DEFAULT '#3b82f6',
    dark_background_color VARCHAR(7) DEFAULT '#1e293b',
    dark_card_color VARCHAR(7) DEFAULT '#334155',
    dark_text_color VARCHAR(7) DEFAULT '#f1f5f9',
    
    -- App Settings
    app_name VARCHAR(255),
    app_tagline TEXT,
    default_language VARCHAR(5) DEFAULT 'en',
    supported_languages TEXT[] DEFAULT ARRAY['en'],
    timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
    date_format VARCHAR(20) DEFAULT 'DD-MM-YYYY',
    time_format VARCHAR(10) DEFAULT '12h',
    
    -- Academic Settings
    academic_year_start_month INTEGER DEFAULT 4, -- April
    working_days_per_week INTEGER DEFAULT 6,
    working_days TEXT[] DEFAULT ARRAY['monday','tuesday','wednesday','thursday','friday','saturday'],
    school_start_time TIME DEFAULT '08:00:00',
    school_end_time TIME DEFAULT '15:30:00',
    
    -- Attendance Settings
    attendance_marking_time TIME DEFAULT '09:30:00',
    late_arrival_time TIME DEFAULT '09:15:00',
    minimum_attendance_percentage NUMERIC(5,2) DEFAULT 75.00,
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id)
);

-- -----------------------------------------------------------------------------
-- TENANT MODULES - Module enablement and configuration per school
-- -----------------------------------------------------------------------------
CREATE TABLE tenant_modules (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    module_name VARCHAR(100) NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    module_order INTEGER DEFAULT 0,
    custom_label VARCHAR(255), -- Custom label for the module
    icon VARCHAR(100),
    color VARCHAR(7),
    description TEXT,
    
    -- Module-specific configurations (JSON)
    configuration JSONB DEFAULT '{}',
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT,
    
    UNIQUE(tenant_id, module_name)
);

-- -----------------------------------------------------------------------------
-- TENANT MODULE PERMISSIONS - Role-based module permissions
-- -----------------------------------------------------------------------------
CREATE TABLE tenant_module_permissions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    module_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL,
    permissions TEXT[] DEFAULT ARRAY['view'], -- view, create, edit, delete, approve
    
    -- System Fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, module_name, role)
);

-- -----------------------------------------------------------------------------
-- TENANT SUBSCRIPTIONS - Detailed subscription and billing information
-- -----------------------------------------------------------------------------
CREATE TABLE tenant_subscriptions (
    id BIGSERIAL PRIMARY KEY,
    tenant_id BIGINT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Subscription Details
    plan_name VARCHAR(100) NOT NULL,
    plan_type VARCHAR(50) NOT NULL, -- monthly, yearly, lifetime
    billing_amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    
    -- Billing Cycle
    billing_cycle_start DATE NOT NULL,
    billing_cycle_end DATE NOT NULL,
    next_billing_date DATE,
    
    -- Payment Information
    payment_status VARCHAR(50) DEFAULT 'pending', -- pending, paid, failed, refunded
    payment_method VARCHAR(50), -- card, upi, netbanking, cash
    transaction_id VARCHAR(255),
    payment_date TIMESTAMP WITH TIME ZONE,
    
    -- Limits
    student_limit INTEGER DEFAULT 500,
    teacher_limit INTEGER DEFAULT 50,
    storage_limit_gb INTEGER DEFAULT 10,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_by BIGINT
);

-- -----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_tenants_tenant_code ON tenants(tenant_code);
CREATE INDEX idx_tenants_subscription_status ON tenants(subscription_status);
CREATE INDEX idx_tenants_is_active ON tenants(is_active);

CREATE INDEX idx_tenant_configurations_tenant_id ON tenant_configurations(tenant_id);

CREATE INDEX idx_tenant_modules_tenant_id ON tenant_modules(tenant_id);
CREATE INDEX idx_tenant_modules_enabled ON tenant_modules(tenant_id, is_enabled);
CREATE INDEX idx_tenant_modules_order ON tenant_modules(tenant_id, module_order);

CREATE INDEX idx_tenant_module_permissions_tenant_role ON tenant_module_permissions(tenant_id, role);

CREATE INDEX idx_tenant_subscriptions_tenant_id ON tenant_subscriptions(tenant_id);
CREATE INDEX idx_tenant_subscriptions_billing_date ON tenant_subscriptions(next_billing_date);
CREATE INDEX idx_tenant_subscriptions_status ON tenant_subscriptions(payment_status);

-- -----------------------------------------------------------------------------
-- TRIGGERS FOR UPDATED_AT
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenant_configurations_updated_at BEFORE UPDATE ON tenant_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenant_modules_updated_at BEFORE UPDATE ON tenant_modules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenant_subscriptions_updated_at BEFORE UPDATE ON tenant_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();