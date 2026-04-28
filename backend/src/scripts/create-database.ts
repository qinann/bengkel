import "dotenv/config";
import mysql from "mysql2/promise";

function parseDatabaseName(databaseUrl: string) {
  const url = new URL(databaseUrl);
  const dbName = url.pathname.replace(/^\//, "");
  if (!dbName) throw new Error("DATABASE_URL tidak memiliki nama database.");
  return { url, dbName };
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL belum diset.");

  const { url, dbName } = parseDatabaseName(databaseUrl);
  const host = url.hostname;
  const port = url.port ? Number(url.port) : 3306;
  const user = decodeURIComponent(url.username || "root");
  const password = decodeURIComponent(url.password || "");

  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: false,
  });

  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
  );

  await connection.end();
  process.stdout.write(`Database siap: ${dbName}\n`);
}

main().catch((err) => {
  process.stderr.write(String(err) + "\n");
  process.exit(1);
});

