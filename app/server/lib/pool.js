import mysql from "mysql2/promise";
function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: Number(process.env.DB_PORT ?? 3306),
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charest: "utf8mb4",
    timezone: "+8:00",
    dateStrings: false,
  });
}
export const pool =
  process.env.NODE_ENV === "production"
    ? createPool()
    : (globalThis.__mysql ??= createPool());
