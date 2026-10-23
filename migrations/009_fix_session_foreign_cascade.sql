
ALTER TABLE session DROP FOREIGN KEY fk_session_id;

ALTER TABLE session
    ADD CONSTRAINT fk_session_id
    FOREIGN KEY (session_id) REFERENCES sessions_record(id)
    ON DELETE CASCADE;
