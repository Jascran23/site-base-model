ALTER TABLE media
  ADD COLUMN sha256 CHAR(64) NULL,
  ADD KEY idx_media_sha256 (sha256);
