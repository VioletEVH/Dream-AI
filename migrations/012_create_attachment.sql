CREATE TABLE attachment (
    id CHAR(36) PRIMARY KEY COMMENT '附件 id，由服务端生成（不接受前端传入，见 /api/files）',

    user_id BIGINT NOT NULL COMMENT '上传者。所有权校验的唯一依据',

    message_id CHAR(36) NULL COMMENT '归属的 session 行；NULL = 还没发送的草稿',

    kind VARCHAR(16) NOT NULL COMMENT '附件大类: image / text。决定它怎么进 prompt',

    mime VARCHAR(128) NOT NULL COMMENT '浏览器报的 MIME，下载时原样回给浏览器',

    original_name VARCHAR(255) NOT NULL COMMENT '用户本机的文件名，只用于显示和下载',

    size_bytes INT UNSIGNED NOT NULL COMMENT '字节数。用 UNSIGNED：负数的文件大小没有意义',

    storage_key VARCHAR(255) NOT NULL COMMENT '相对磁盘根目录的路径，如 3/2026/10/uuid.png',

    text_content MEDIUMTEXT NULL COMMENT '文本类附件抽取出的正文；图片为 NULL',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,


    INDEX idx_attachment_message (message_id),


    INDEX idx_attachment_user_time (user_id, created_at),

    FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE,
    FOREIGN KEY (message_id) REFERENCES session (id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
