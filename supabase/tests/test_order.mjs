// node test_order.mjs file1.sql [file2.sql ...]   (file dijalankan berurutan; terakhir dijalankan 2x untuk cek idempotent)
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";

const files = process.argv.slice(2);
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true),''),'{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
  grant usage on schema auth to authenticated, anon;
  grant execute on all functions in schema auth to authenticated, anon;
  grant usage on schema public to authenticated, anon;
  create publication supabase_realtime;
`);
for (const f of files) await db.exec(fs.readFileSync(f, "utf8"));
await db.exec(fs.readFileSync(files.at(-1), "utf8"));
console.log("sql OK:", files.map((f) => f.split(/[\\/]/).pop()).join(" → "), "(terakhir 2x)");

await db.exec(`
  insert into staff(email,name,role,location_id) values
   ('owner@x.com','Herman','owner',null),('dapur@x.com','Budi','dapur','dapur'),
   ('putro@x.com','Fitri','outlet','putroagung'),('meal@x.com','Ani','outlet','mealhub');
`);

let fails = 0;
async function as(email, sql) {
  await db.exec(`reset role; select set_config('test.jwt', '${JSON.stringify({ email })}', false); set role authenticated;`);
  try { return (await db.query(sql)).rows; } finally { await db.exec("reset role"); }
}
async function ok(label, fn, expect) {
  try {
    const r = await fn();
    if (expect !== undefined && JSON.stringify(r) !== JSON.stringify(expect)) { fails++; console.log("✗", label, "got", JSON.stringify(r), "want", JSON.stringify(expect)); }
    else console.log("✓", label, r !== undefined ? JSON.stringify(r) : "");
    return r;
  } catch (e) { fails++; console.log("✗", label, e.message); }
}
async function bad(label, fn, re) {
  try { await fn(); fails++; console.log("✗ (harus gagal)", label); }
  catch (e) { if (re && !re.test(e.message)) { fails++; console.log("✗ error salah", label, e.message); } else console.log("✓ ditolak:", label, "→", e.message); }
}
const stock = async (loc, item) => Number((await db.query("select stock_of($1,$2) s", [loc, item])).rows[0].s);
const status = async (id) => (await db.query(`select status::text s from orders where id=${id}`)).rows[0].s;
const sees = async (email, id) => (await as(email, `select count(*)::int c from orders where id=${id}`))[0].c;

await ok("stok awal", () => as("owner@x.com", `select rpc_opname('dapur','[{"item_id":1,"qty":100}]','awal'), rpc_opname('mealhub','[{"item_id":1,"qty":30}]','awal')`));

// 1) Putroagung MINTA ke Dapur
const o1 = await ok("putro minta ke dapur", async () => (await as("putro@x.com", `select rpc_order_create('minta','dapur','putroagung','[{"item_id":1,"qty":10}]') id`))[0].id);
await ok("status menunggu", () => status(o1), "menunggu");
await ok("dapur belum lihat sebelum ACC", () => sees("dapur@x.com", o1), 0);
await ok("mealhub tidak lihat", () => sees("meal@x.com", o1), 0);
await bad("putro minta atas nama mealhub", () => as("putro@x.com", `select rpc_order_create('minta','dapur','mealhub','[{"item_id":1,"qty":1}]')`), /penerima/);
await ok("owner ACC", () => as("owner@x.com", `select rpc_order_approve(${o1},'[{"item_id":1,"qty":10}]')`));
await ok("dapur lihat setelah ACC", () => sees("dapur@x.com", o1), 1);
await bad("mealhub kirim order dapur", () => as("meal@x.com", `select rpc_order_ship(${o1},'[{"item_id":1,"qty":10}]')`), /pengirim/);
await ok("dapur kirim", () => as("dapur@x.com", `select rpc_order_ship(${o1},'[{"item_id":1,"qty":10}]')`));
await ok("stok dapur 90", () => stock("dapur", 1), 90);
await ok("putro terima", () => as("putro@x.com", `select rpc_order_receive(${o1},'[{"item_id":1,"qty":10}]')`));
await ok("stok putro 10", () => stock("putroagung", 1), 10);

// 2) Putroagung MINTA ke Mealhub (antar outlet)
const o2 = await ok("putro minta ke mealhub", async () => (await as("putro@x.com", `select rpc_order_create('minta','mealhub','putroagung','[{"item_id":1,"qty":5}]') id`))[0].id);
await ok("mealhub belum lihat sebelum ACC", () => sees("meal@x.com", o2), 0);
await ok("owner ACC", () => as("owner@x.com", `select rpc_order_approve(${o2},'[{"item_id":1,"qty":5}]')`));
await ok("mealhub lihat setelah ACC", () => sees("meal@x.com", o2), 1);
await bad("dapur kirim order antar outlet", () => as("dapur@x.com", `select rpc_order_ship(${o2},'[{"item_id":1,"qty":5}]')`), /pengirim/);
await ok("mealhub kirim", () => as("meal@x.com", `select rpc_order_ship(${o2},'[{"item_id":1,"qty":5}]')`));
await ok("stok mealhub 25", () => stock("mealhub", 1), 25);
await ok("putro terima", () => as("putro@x.com", `select rpc_order_receive(${o2},'[{"item_id":1,"qty":5}]')`));
await ok("stok putro 15", () => stock("putroagung", 1), 15);
await ok("catatan transaksi menyebut lokasi", async () => (await db.query(`select note from transactions where order_id=${o2} order by id`)).rows.map((r) => r.note), ["Kirim ke Putroagung", "Terima dari Mealhub"]);

// 3) Dapur KIRIM langsung ke Mealhub
const o3 = await ok("dapur kirim langsung ke mealhub", async () => (await as("dapur@x.com", `select rpc_order_create('kirim','dapur','mealhub','[{"item_id":1,"qty":20}]','stok sore') id`))[0].id);
await ok("status langsung dikirim", () => status(o3), "dikirim");
await ok("stok dapur 70", () => stock("dapur", 1), 70);
await ok("mealhub lihat", () => sees("meal@x.com", o3), 1);
await ok("putro tidak lihat", () => sees("putro@x.com", o3), 0);
await ok("mealhub terima 19", () => as("meal@x.com", `select rpc_order_receive(${o3},'[{"item_id":1,"qty":19}]','1 pecah')`));
await ok("stok mealhub 44", () => stock("mealhub", 1), 44);

// 4) Larangan
await bad("putro kirim atas nama dapur", () => as("putro@x.com", `select rpc_order_create('kirim','dapur','putroagung','[{"item_id":1,"qty":1}]')`), /pengirim/);
await bad("dapur minta barang", () => as("dapur@x.com", `select rpc_order_create('minta','putroagung','mealhub','[{"item_id":1,"qty":1}]')`), /penerima/);
await bad("pengirim = penerima", () => as("owner@x.com", `select rpc_order_create('minta','mealhub','mealhub','[{"item_id":1,"qty":1}]')`), /berbeda/);
await bad("penerima dapur", () => as("owner@x.com", `select rpc_order_create('minta','putroagung','dapur','[{"item_id":1,"qty":1}]')`), /outlet/);
await bad("jenis aneh", () => as("owner@x.com", `select rpc_order_create('pinjam','dapur','mealhub','[{"item_id":1,"qty":1}]')`), /Jenis/);
await ok("owner minta + langsung ACC", async () => { const id = (await as("owner@x.com", `select rpc_order_create('minta','dapur','mealhub','[{"item_id":1,"qty":1}]',null,true) id`))[0].id; return status(id); }, "disetujui");
await ok("putro kirim ke mealhub (outlet ke outlet)", async () => { const id = (await as("putro@x.com", `select rpc_order_create('kirim','putroagung','mealhub','[{"item_id":1,"qty":2}]') id`))[0].id; return [await status(id), await stock("putroagung", 1)]; }, ["dikirim", 13]);
await bad("anon buat order", async () => { await db.exec("set role anon"); try { await db.query(`select rpc_order_create('minta','dapur','mealhub','[]')`); } finally { await db.exec("reset role"); } });
await ok("setting owner_email ada", async () => (await db.query("select count(*)::int c from settings where key='owner_email'")).rows[0].c, 1);

console.log(fails ? `\n${fails} GAGAL` : "\nSEMUA LULUS");
process.exit(fails ? 1 : 0);
