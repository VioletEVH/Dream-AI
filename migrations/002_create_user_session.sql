CREATE TABLE user_session(
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    token_hash CHAR(64) UNIQUE NOT NULL COMMENT'哈希raw',
    user_agent VARCHAR(512) NOT NULL,
    ip VARCHAR(45) NOT NULL,
    expired_at DATETIME NULL,
    revoked_at DATETIME NULL,
    last_seen DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE CASCADE
)CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
