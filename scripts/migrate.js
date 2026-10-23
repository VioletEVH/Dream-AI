import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
// node scripts/migrate.js
const migrate = async () => {
  let conn;
  try {
    // 配置变量检验
    if (!process.env.DB_NAME) {
      console.error(
        "✖ 环境变量未加载。检查 .env.local 是否存在，以及是否从项目根目录运行",
      );
      process.exit(1);
    }

    // 创建连接
    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true,
    });

    // 数据库检验
    await conn.query(`
        CREATE TABLE IF NOT EXISTS _migrations(
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL COMMENT '文件名',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`);

    // 查找已存在的迁移表文件
    const [exists] = await conn.query(`SELECT name FROM _migrations`);
    const done = new Set(exists.map((e) => e.name));

    // 拼接数据库迁移数据存在的文件夹路径
    const dir = path.join(process.cwd(), "migrations");

    // 获取全部sql文件并排序
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    // 检查并创建
    let count = 0;
    for (let file of files) {
      if (done.has(file)) continue;

      // 读取sql
      const sql = fs.readFileSync(path.join(dir, file), "utf8");
      console.log("执行sql成功：", file);

      // 执行创建
      try {
        await conn.query(sql);
        await conn.query(`INSERT INTO _migrations (name) VALUES (?)`, [file]);

        count++;
      } catch (err) {
        console.error("执行sql失败: ", err);
        console.error("执行文件: ", [file]);

        // 关闭数据库连接，释放资源
        await conn.end();

        // 停止进程
        process.exit(1);
      }
    }
    await conn.end();
    console.log("执行成功，创建表数量: ", count);
  } catch (err) {
    console.error("数据迁移过程遇到问题: ", err);
    process.exit(1);
  } finally {
    await conn.end();
  }
};
migrate();
