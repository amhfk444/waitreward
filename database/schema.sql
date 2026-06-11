-- =====================================================
--  WaitReward - قاعدة البيانات الكاملة
--  نظام مكافآت انتظار مناديب التوصيل
-- =====================================================

-- تفعيل UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. جدول المطاعم
-- =====================================================
CREATE TABLE restaurants (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(150) NOT NULL,
    branch        VARCHAR(100),
    city          VARCHAR(80)  NOT NULL DEFAULT 'جدة',
    phone         VARCHAR(20),
    google_place_id VARCHAR(200),
    plan          VARCHAR(20)  NOT NULL DEFAULT 'basic'
                  CHECK (plan IN ('basic','pro','enterprise')),
    points_balance INTEGER      NOT NULL DEFAULT 500,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 2. جدول المناديب
-- =====================================================
CREATE TABLE drivers (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NOT NULL UNIQUE,
    platform      VARCHAR(30)  CHECK (platform IN ('hungerstation','jahez','marsool','careem','other')),
    total_points  INTEGER      NOT NULL DEFAULT 0,
    redeemed_points INTEGER    NOT NULL DEFAULT 0,
    rating        NUMERIC(2,1) NOT NULL DEFAULT 5.0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 3. جدول جلسات الانتظار
-- =====================================================
CREATE TABLE wait_sessions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id       UUID         NOT NULL REFERENCES drivers(id),
    restaurant_id   UUID         NOT NULL REFERENCES restaurants(id),
    order_id        VARCHAR(80),
    started_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    wait_seconds    INTEGER      GENERATED ALWAYS AS (
                      EXTRACT(EPOCH FROM (ended_at - started_at))::INTEGER
                    ) STORED,
    points_earned   INTEGER      NOT NULL DEFAULT 0,
    status          VARCHAR(20)  NOT NULL DEFAULT 'waiting'
                    CHECK (status IN ('waiting','completed','cancelled')),
    notes           TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 4. جدول تعليقات Google Maps
-- =====================================================
CREATE TABLE map_reviews (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id      UUID         NOT NULL REFERENCES wait_sessions(id),
    driver_id       UUID         NOT NULL REFERENCES drivers(id),
    restaurant_id   UUID         NOT NULL REFERENCES restaurants(id),
    review_text     TEXT         NOT NULL,
    stars           SMALLINT     NOT NULL DEFAULT 5 CHECK (stars BETWEEN 1 AND 5),
    was_published   BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at    TIMESTAMPTZ,
    points_rewarded INTEGER      NOT NULL DEFAULT 0,
    ai_generated    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 5. جدول صرف النقاط
-- =====================================================
CREATE TABLE point_redemptions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id       UUID         NOT NULL REFERENCES drivers(id),
    points_used     INTEGER      NOT NULL,
    reward_type     VARCHAR(50)  NOT NULL
                    CHECK (reward_type IN ('cash','voucher','fuel','mobile_credit')),
    reward_value    NUMERIC(8,2) NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','approved','paid','rejected')),
    processed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 6. جدول الاشتراكات
-- =====================================================
CREATE TABLE subscriptions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id   UUID         NOT NULL REFERENCES restaurants(id),
    plan            VARCHAR(20)  NOT NULL CHECK (plan IN ('basic','pro','enterprise')),
    price_sar       NUMERIC(8,2) NOT NULL,
    started_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ  NOT NULL,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    payment_ref     VARCHAR(100),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 7. جدول الإشعارات
-- =====================================================
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_type  VARCHAR(20)  NOT NULL CHECK (recipient_type IN ('driver','restaurant','admin')),
    recipient_id    UUID         NOT NULL,
    title           VARCHAR(150) NOT NULL,
    body            TEXT         NOT NULL,
    type            VARCHAR(30)  NOT NULL
                    CHECK (type IN ('wait_started','points_earned','review_prompt','redemption','alert')),
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    sent_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================
-- INDEXES للأداء
-- =====================================================
CREATE INDEX idx_wait_sessions_driver     ON wait_sessions(driver_id);
CREATE INDEX idx_wait_sessions_restaurant ON wait_sessions(restaurant_id);
CREATE INDEX idx_wait_sessions_status     ON wait_sessions(status);
CREATE INDEX idx_wait_sessions_started    ON wait_sessions(started_at DESC);
CREATE INDEX idx_map_reviews_restaurant   ON map_reviews(restaurant_id);
CREATE INDEX idx_map_reviews_published    ON map_reviews(was_published);
CREATE INDEX idx_drivers_phone            ON drivers(phone);
CREATE INDEX idx_notifications_recipient  ON notifications(recipient_id, is_read);

-- =====================================================
-- VIEWS مفيدة
-- =====================================================

-- ملخص المندوب
CREATE VIEW driver_summary AS
SELECT
    d.id,
    d.name,
    d.phone,
    d.total_points,
    d.redeemed_points,
    d.total_points - d.redeemed_points AS available_points,
    COUNT(ws.id)                        AS total_sessions,
    COALESCE(SUM(ws.wait_seconds)/60, 0) AS total_wait_minutes,
    COUNT(mr.id) FILTER (WHERE mr.was_published) AS published_reviews
FROM drivers d
LEFT JOIN wait_sessions ws ON ws.driver_id = d.id AND ws.status = 'completed'
LEFT JOIN map_reviews mr   ON mr.driver_id = d.id
GROUP BY d.id;

-- ملخص المطعم
CREATE VIEW restaurant_summary AS
SELECT
    r.id,
    r.name,
    r.branch,
    r.points_balance,
    COUNT(DISTINCT ws.driver_id)                     AS unique_drivers_today,
    COUNT(ws.id) FILTER (WHERE ws.status='waiting')  AS currently_waiting,
    ROUND(AVG(ws.wait_seconds)/60.0, 1)              AS avg_wait_minutes,
    COUNT(mr.id) FILTER (WHERE mr.was_published)     AS total_reviews,
    ROUND(AVG(mr.stars) FILTER (WHERE mr.was_published), 1) AS avg_stars
FROM restaurants r
LEFT JOIN wait_sessions ws ON ws.restaurant_id = r.id
    AND ws.started_at >= NOW() - INTERVAL '24 hours'
LEFT JOIN map_reviews mr ON mr.restaurant_id = r.id
GROUP BY r.id;

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- حساب النقاط بناءً على وقت الانتظار
CREATE OR REPLACE FUNCTION calc_points(wait_secs INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- كل دقيقة كاملة = 3 نقاط، بحد أدنى 3 نقاط
    RETURN GREATEST(FLOOR(wait_secs / 60.0) * 3, 3);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- إنهاء جلسة انتظار وإضافة النقاط
CREATE OR REPLACE FUNCTION complete_wait_session(
    p_session_id UUID,
    OUT v_points_earned INTEGER
)
AS $$
DECLARE
    v_session wait_sessions%ROWTYPE;
BEGIN
    -- جلب الجلسة
    SELECT * INTO v_session FROM wait_sessions WHERE id = p_session_id AND status = 'waiting';
    IF NOT FOUND THEN RAISE EXCEPTION 'Session not found or already completed'; END IF;

    -- تحديث الجلسة
    UPDATE wait_sessions
    SET ended_at     = NOW(),
        status       = 'completed',
        points_earned = calc_points(EXTRACT(EPOCH FROM (NOW() - started_at))::INTEGER)
    WHERE id = p_session_id
    RETURNING points_earned INTO v_points_earned;

    -- إضافة النقاط للمندوب
    UPDATE drivers
    SET total_points = total_points + v_points_earned,
        updated_at   = NOW()
    WHERE id = v_session.driver_id;

    -- خصم النقاط من رصيد المطعم
    UPDATE restaurants
    SET points_balance = points_balance - v_points_earned,
        updated_at     = NOW()
    WHERE id = v_session.restaurant_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- بيانات تجريبية
-- =====================================================
INSERT INTO restaurants (name, branch, city, phone, plan, points_balance) VALUES
('مطعم البيك',    'حي النزهة',   'جدة',  '0122345678', 'pro',        3000),
('مطعم كودو',     'الروضة',      'جدة',  '0122345679', 'basic',      1500),
('برغر كنج',      'طريق الملك',  'جدة',  '0122345680', 'pro',        2500),
('هرفي',          'العزيزية',    'مكة',  '0125551234', 'enterprise', 5000);

INSERT INTO drivers (name, phone, platform, total_points) VALUES
('أحمد الغامدي',  '0501111111', 'hungerstation', 340),
('محمد العتيبي',  '0502222222', 'jahez',          210),
('خالد الشهري',   '0503333333', 'marsool',         95);
