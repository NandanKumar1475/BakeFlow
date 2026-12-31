import fs from "node:fs";
import { hash, random } from "./accounts.mjs";
const dir = "data/cloud-setup";
fs.mkdirSync(dir, { recursive: true });
if (
  fs.existsSync(dir + "/admin.json") ||
  fs.existsSync(dir + "/first-login.txt")
)
  throw Error(
    "Local bootstrap files already exist. Do not replace a live admin.",
  );
const password = random();
const admin = {
  slug: "admin",
  secret: await hash(password),
  revision: 0,
  active: true,
  sessions: [],
};
fs.writeFileSync(
  dir + "/first-login.txt",
  "IcingDesk platform admin · confidential\nAccount ID: admin\nInitial password: " +
    password +
    "\nChange this password after signing in. Store it in your password manager and remove this file.\n",
  { flag: "wx", mode: 0o600 },
);
fs.writeFileSync(dir + "/admin.json", JSON.stringify(admin), {
  flag: "wx",
  mode: 0o600,
});
console.log(
  "Initial login saved privately in data/cloud-setup. Only admin.json goes to the private store.",
);
