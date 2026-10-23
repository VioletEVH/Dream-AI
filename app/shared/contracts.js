export const MESSAGE_FIELDS = [
    "id",
    "groupId",
    "role",
    "content",
    "model",
    "status",
    "createdAt",

    "attachments",
];

export const ATTACHMENT_FIELDS = [
    "id",
    "kind",
    "mime",
    "name",
    "size",
    "hasText",
];

export const SESSION_RECORD_FIELDS = ["id", "title", "updatedAt"];

export const ENVELOPE_KEYS = {
    SUCCESS: ["success", "message", "data"],
    FAIL: ["success", "code", "message"],
};
