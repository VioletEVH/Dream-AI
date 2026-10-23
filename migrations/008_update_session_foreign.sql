ALTER TABLE session ADD CONSTRAINT fk_session_id FOREIGN KEY (session_id) REFERENCES sessions_record(id);
