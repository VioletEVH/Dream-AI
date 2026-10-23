CREATE TABLE session(
    id CHAR(36) DEFAULT(UUID()) PRIMARY KEY,
    session_id CHAR(36) NOT NULL,
    group_id CHAR(36) NOT NULL,
    role VARCHAR(36) NOT NULL,
    content MEDIUMTEXT NULL,
    model VARCHAR(256) NOT NULL COMMENT'模型',
    status BIGINT NOT NULL COMMENT '请求状态: 0.中断; 1.成功; 2.失败',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_session_group(session_id,group_id),
    INDEX idx_session_time(session_id,created_at)
)CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
