-- ============================================
-- RLS (Row-Level Security) Policies
-- Jalankan SETELAH Prisma migration
-- ============================================

-- Aktifkan RLS pada semua tabel tenant-scoped
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE generate_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Force RLS untuk table owner juga (opsional, untuk keamanan extra)
ALTER TABLE users FORCE ROW LEVEL SECURITY;
ALTER TABLE templates FORCE ROW LEVEL SECURITY;
ALTER TABLE students FORCE ROW LEVEL SECURITY;
ALTER TABLE generate_jobs FORCE ROW LEVEL SECURITY;
ALTER TABLE certificates FORCE ROW LEVEL SECURITY;

-- ============================================
-- SELECT Policies
-- ============================================
CREATE POLICY tenant_select_users ON users
    FOR SELECT USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_select_templates ON templates
    FOR SELECT USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_select_students ON students
    FOR SELECT USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_select_generate_jobs ON generate_jobs
    FOR SELECT USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_select_certificates ON certificates
    FOR SELECT USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- ============================================
-- INSERT Policies
-- ============================================
CREATE POLICY tenant_insert_users ON users
    FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_insert_templates ON templates
    FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_insert_students ON students
    FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_insert_generate_jobs ON generate_jobs
    FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_insert_certificates ON certificates
    FOR INSERT WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- ============================================
-- UPDATE Policies
-- ============================================
CREATE POLICY tenant_update_users ON users
    FOR UPDATE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_update_templates ON templates
    FOR UPDATE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_update_students ON students
    FOR UPDATE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_update_generate_jobs ON generate_jobs
    FOR UPDATE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- ============================================
-- DELETE Policies
-- ============================================
CREATE POLICY tenant_delete_users ON users
    FOR DELETE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_delete_templates ON templates
    FOR DELETE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_delete_students ON students
    FOR DELETE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

CREATE POLICY tenant_delete_generate_jobs ON generate_jobs
    FOR DELETE USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- ============================================
-- BYPASS Policy untuk verifikasi publik
-- Certificates dapat diakses publik via unique_code
-- ============================================
CREATE POLICY public_verify_certificates ON certificates
    FOR SELECT USING (true);
-- Note: Policy di atas terlalu permissive.
-- Di production, gunakan function/view terpisah untuk verifikasi.

-- ============================================
-- Trigger: Auto-update updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tenants_updated BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- Trigger: Auto-generate certificate unique_code
-- ============================================
CREATE OR REPLACE FUNCTION generate_certificate_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.unique_code IS NULL OR NEW.unique_code = '' THEN
        NEW.unique_code = 'CERT-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 8));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_certificate_code BEFORE INSERT ON certificates
    FOR EACH ROW EXECUTE FUNCTION generate_certificate_code();
