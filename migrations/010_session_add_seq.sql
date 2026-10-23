ALTER TABLE session
    ADD COLUMN seq BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ADD UNIQUE KEY uk_session_seq (seq);
ALTER TABLE session
    ADD INDEX idx_session_seq (session_id, seq);
