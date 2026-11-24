ALTER TABLE media
  ADD UNIQUE KEY uq_media_sha256 (sha256);
