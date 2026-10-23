CREATE TABLE score_log(
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    delta BIGINT NOT NULL COMMENT '+为充值/赠送，-为消耗',
    balance_after BIGINT NOT NULL COMMENT '剩余积分',
    reason VARCHAR(255) NOT NULL COMMENT'原因: 赠送/对话消耗/充值',
    session_id CHAR(36) NULL COMMENT '对话中消耗积分的场景',
    request_id CHAR(36) UNIQUE NOT NULL COMMENT '幂等键',
    meta JSON NULL COMMENT 'model / prompt_tokens / completion_tokens',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_user_time(user_id,created_at),
    FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE CASCADE
)CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
