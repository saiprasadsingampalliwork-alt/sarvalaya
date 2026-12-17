/**
 * Creates an owner account for the panel at /admin, or sets a new password for an existing account.
 * Owners add everyone else from the panel's Staff page.
 *
 * Add --owner to make an existing account an owner again, for example if no owner is left:
 *   npm run staff:create -- --email owner@example.com --owner
 *
 *   npm run staff:create -- --email owner@example.com --name "Manisha Rathod"
 *
 * The password is asked for in the terminal (never passed on the command line, where it would
 * stay in the shell history), or read from STAFF_PASSWORD when there is no terminal. Uses
 * DATABASE_URL, so point it at the database you mean.
 */
import { createInterface } from "node:readline";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { MIN_PASSWORD_LENGTH, hashPassword } from "../src/lib/admin/password";

function arg(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
}

function askHidden(question: string) {
  return new Promise<string>((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const output = rl as unknown as { _writeToOutput: (text: string) => void; output: NodeJS.WriteStream };
    let asked = false;
    output._writeToOutput = (text) => {
      // Show the question once, then hide what is typed.
      if (!asked) {
        output.output.write(text);
        asked = true;
      }
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim();
  const makeOwner = process.argv.includes("--owner");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Pass --email, for example --email owner@example.com');
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const existing = await prisma.staffUser.findUnique({ where: { email } });
    if (!existing && !name) throw new Error('A new account needs --name, for example --name "Manisha Rathod"');

    const fromEnv = process.env.STAFF_PASSWORD;
    const password = fromEnv ?? (await askHidden(`Password for ${email} (at least ${MIN_PASSWORD_LENGTH} characters): `));
    if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`The password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (!fromEnv && (await askHidden("Type it again: ")) !== password) throw new Error("The two passwords didn't match.");

    const passwordHash = await hashPassword(password);
    if (existing) {
      await prisma.$transaction([
        prisma.staffUser.update({ where: { email }, data: { passwordHash, isActive: true, failedLogins: 0, lockedUntil: null, ...(name ? { name } : {}), ...(makeOwner ? { role: "OWNER" as const } : {}) } }),
        // A new password signs out every browser that was signed in with the old one.
        prisma.staffSession.deleteMany({ where: { staffId: existing.id } }),
      ]);
      console.log(`Updated the password for ${email}${makeOwner ? " and made them an owner" : ""}.`);
    } else {
      // Made by the developer, so an owner, who can then add other staff from the panel's Staff page.
      await prisma.staffUser.create({ data: { email, name: name!, passwordHash, role: "OWNER" } });
      console.log(`Created an owner account for ${name} (${email}). Sign in at /admin.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
