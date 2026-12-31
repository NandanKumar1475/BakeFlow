import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
if (fs.existsSync(".env")) process.loadEnvFile();
const [command = "backup", input, dest] = process.argv.slice(2);
const dir = process.env.BAKE_DATA || "data";
const source = command === "backup" ? path.join(dir, "bake.db") : input;
if (
  !["backup", "restore"].includes(command) ||
  !source ||
  !fs.statSync(source).isFile()
)
  throw Error("Use backup or restore <snapshot> <new private directory>");
if (command === "restore" && (!dest || fs.existsSync(dest)))
  throw Error(
    "Restore requires a new destination. Existing files are never overwritten.",
  );
const targetDir = command === "backup" ? path.join(dir, "snapshots") : dest;
fs.mkdirSync(targetDir, { recursive: true });
const file = path.join(
  targetDir,
  command === "backup"
    ? "bakery-" + new Date().toISOString().replaceAll(":", "-") + ".db"
    : "bake.db",
);
if (fs.existsSync(file)) throw Error("File exists");
const db = new DatabaseSync(source, { readOnly: true });
function inspect(db) {
  if (
    db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
    !db.prepare("SELECT slug FROM accounts WHERE slug='admin'").get()
  )
    throw Error("Not a valid IcingDesk snapshot");
}
inspect(db);
await backup(db, file);
db.close();
const copy = new DatabaseSync(file);
copy.exec("DELETE FROM sessions; VACUUM;");
inspect(copy);
copy.close();
console.log("Verified snapshot without sign-in sessions", file);
