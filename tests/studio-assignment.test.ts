import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

it("assigns the selected account, permits retries and refuses replacement or missing users", async () => {
  const db = new PGlite();
  const sql = fs.readFileSync("supabase/assign-studio-admin.sql", "utf8");
  const selected = "11111111-1111-4111-8111-111111111111";
  const other = "22222222-2222-4222-8222-222222222222";
  try {
    await db.exec(`
      create schema auth;
      create table auth.users (id uuid primary key, email text);
      create schema saffi_private;
      create table saffi_private.studio_admin (
        singleton boolean primary key default true check (singleton),
        user_id uuid not null unique references auth.users(id)
      );
    `);
    await expect(db.exec(sql)).rejects.toThrow(/no Auth account/);
    await db.exec("rollback");
    await db.query("insert into auth.users values ($1, $2), ($3, $4)", [
      selected, "studio-admin@example.com", other, "other@example.com",
    ]);
    await db.exec(sql);
    await db.exec(sql);
    expect((await db.query("select user_id from saffi_private.studio_admin")).rows)
      .toEqual([{ user_id: selected }]);
    await db.query("update saffi_private.studio_admin set user_id = $1", [other]);
    await expect(db.exec(sql)).rejects.toThrow(/different Studio admin/);
    await db.exec("rollback");
    expect((await db.query("select user_id from saffi_private.studio_admin")).rows)
      .toEqual([{ user_id: other }]);
  } finally {
    await db.close();
  }
}, 60000);
