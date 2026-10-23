CREATE TABLE agent_step (
    id          CHAR(36)    PRIMARY KEY,
    user_id     BIGINT      NOT NULL,
    session_id  CHAR(36)    NOT NULL,
    tool_name   VARCHAR(64) NOT NULL,
    seq         TINYINT     NULL        DEFAULT 0,
    input       JSON        NOT NULL,
    output      JSON        NULL,
    status      VARCHAR(16) NOT NULL    DEFAULT 'done',
    duration_ms INT         NULL        UNSIGNED ,
    created_ad  TIMESTAMP   DEFAULT     CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)       REFERENCES user(id)             ON DELETE CASCADE,
    FOREIGN KEY(session_id)     REFERENCES sessions_record(id)  ON DELETE CASCADE,
    INDEX idx_agent_step_session(session_id),
    INDEX idx_agent_step_user_status(status,user_id)
)
