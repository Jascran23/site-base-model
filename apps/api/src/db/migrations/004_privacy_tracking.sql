ALTER TABLE form_submissions
  ADD COLUMN consent_text TEXT NULL AFTER consent_given,
  ADD COLUMN consent_version CHAR(64) NULL AFTER consent_text;

CREATE TABLE cookie_consent_logs (
  id CHAR(36) PRIMARY KEY,
  analytics TINYINT(1) NOT NULL DEFAULT 0,
  marketing TINYINT(1) NOT NULL DEFAULT 0,
  policy_version VARCHAR(20) NOT NULL,
  ip_hash CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_cookie_consent_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO site_settings (`key`, value) VALUES
  ('modules', JSON_OBJECT('tracking', false)),
  ('tracking', JSON_OBJECT('enabled', false, 'googleAnalyticsId', '', 'metaPixelId', '')),
  ('privacy', JSON_OBJECT('legalName', '', 'taxId', '', 'professionalRegistration', '', 'privacyOfficerName', '', 'privacyChannel', '', 'consentLogRetentionDays', 365, 'auditLogRetentionDays', 365));
