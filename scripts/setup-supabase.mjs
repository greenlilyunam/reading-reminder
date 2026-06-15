import fs from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

const root = process.cwd();
const secretsPath = path.join(root, "supabase-setup-secrets.json");
const sqlPath = path.join(root, "docs", "supabase.sql");
const envPath = path.join(root, ".env.local");

function assertValue(value, name) {
  if (!value) {
    throw new Error(`Missing ${name} in supabase-setup-secrets.json`);
  }
}

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`${url} failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

async function runSqlViaManagementApi(projectRef, token, sql) {
  const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!response.ok) {
    throw new Error(`Management SQL query failed: ${response.status} ${await response.text()}`);
  }

  await response.json().catch(() => null);
  console.log("SQL executed through Supabase Management API.");
}

async function connectAndRunSql(project, secret, sql) {
  const attempts = [
    {
      label: "direct database",
      config: {
        host: `db.${project.ref}.supabase.co`,
        port: 5432,
        database: "postgres",
        user: "postgres",
        password: secret.dbPassword,
        ssl: { rejectUnauthorized: false },
      },
    },
    {
      label: "supavisor transaction pooler",
      config: {
        host: `aws-0-${project.region}.pooler.supabase.com`,
        port: 6543,
        database: "postgres",
        user: `postgres.${project.ref}`,
        password: secret.dbPassword,
        ssl: { rejectUnauthorized: false },
      },
    },
  ];

  let lastError;

  for (const attempt of attempts) {
    for (let index = 1; index <= 8; index += 1) {
      const client = new Client(attempt.config);
      try {
        console.log(`Connecting through ${attempt.label}, try ${index}/8...`);
        await client.connect();
        await client.query(sql);
        await client.end();
        console.log(`SQL executed through ${attempt.label}.`);
        return;
      } catch (error) {
        lastError = error;
        try {
          await client.end();
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  throw lastError;
}

async function main() {
  const secret = JSON.parse(await fs.readFile(secretsPath, "utf8"));
  assertValue(secret.accessToken, "accessToken");
  assertValue(secret.projectName, "projectName");
  assertValue(secret.dbPassword, "dbPassword");

  const projects = await getJson("https://api.supabase.com/v1/projects", secret.accessToken);
  const project = projects.find((item) => item.name === secret.projectName);
  if (!project) {
    throw new Error(`Project "${secret.projectName}" was not found.`);
  }

  const keys = await getJson(`https://api.supabase.com/v1/projects/${project.ref}/api-keys`, secret.accessToken);
  const publishableKey = keys.find((item) => item.api_key?.startsWith("sb_publishable_"))?.api_key;
  const anonKey = keys.find((item) => item.name === "anon")?.api_key;
  const publicKey = publishableKey ?? anonKey;
  if (!publicKey) {
    throw new Error("Could not find Supabase public API key.");
  }

  const projectUrl = `https://${project.ref}.supabase.co`;
  const env = [
    `NEXT_PUBLIC_SUPABASE_URL=${projectUrl}`,
    publishableKey
      ? `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${publicKey}`
      : `NEXT_PUBLIC_SUPABASE_ANON_KEY=${publicKey}`,
    "",
  ].join("\n");
  await fs.writeFile(envPath, env, "utf8");
  console.log(`.env.local written for ${projectUrl}`);

  const sql = await fs.readFile(sqlPath, "utf8");
  try {
    await runSqlViaManagementApi(project.ref, secret.accessToken, sql);
  } catch (error) {
    console.log(error.message);
    console.log("Falling back to database connection...");
    await connectAndRunSql(project, secret, sql);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
