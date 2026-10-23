CREATE TABLE sessions_record(
    id CHAR(36) DEFAULT(UUID()) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(64) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_user_title(user_id,title) COMMENT'历史记录搜索标题',
    INDEX idx_user_time(user_id,updated_at) COMMENT'侧边栏获取最新访问过的对话',
    FOREIGN KEY(user_id) REFERENCES user(id) ON DELETE CASCADE
)CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
