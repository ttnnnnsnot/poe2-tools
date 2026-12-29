import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { weapon } from "../src/weapon.mjs";
const read = (id) =>
  JSON.parse(readFileSync(new URL("../data/" + id + ".json", import.meta.url)));
test("區間含冰電、物理和混沌，不重算附加詞綴", () => {
  const a = weapon(
    "物理傷害：5 至 11\n元素傷害: 5-10, 1–17\n混沌傷害: 2 到 4\n暴擊率: 19.72%\n每秒攻擊次數: 1.93\n附加1至17閃電傷害",
  );
  assert.deepEqual(a.slice(0, 5), [8, 16.5, 3, 1.93, 19.72]);
  assert.equal(a[7], 27.5 * 1.93);
  assert.equal(
    weapon("Physical Damage: 8-21\nAttacks per Second: 1.87")[7],
    14.5 * 1.87,
  );
  assert.throws(() => weapon("附加10至20物理傷害"));
});
test("底材與輿圖完整性", () => {
  const b = read("bases");
  assert.equal(new Set(b.rows.map((r) => r[0])).size, 458);
  assert.equal(b.limit.length, b.parts.length);
  const atlas = read("atlas").flatMap(
    (x) => x.table?.slice(1).map((r) => parseInt(r[0])) || [],
  );
  assert.deepEqual(
    atlas,
    Array.from({ length: 75 }, (_, i) => i + 1),
  );
});
test("暗影天賦逐段銜接，武器組各 14 點", () => {
  const d = read("shadow");
  function ids(tab) {
    return d[tab]
      .filter((x) => x.track)
      .flatMap((x) =>
        x.table.slice(1).flatMap(([range]) => {
          const [a, b = a] = range.split("–").map(Number);
          return Array.from({ length: b - a + 1 }, (_, i) => i + a);
        }),
      );
  }
  const group = Array.from({ length: 14 }, (_, i) => 110 + i);
  assert.deepEqual(
    ids("天賦"),
    Array.from({ length: 109 }, (_, i) => i + 1),
  );
  assert.deepEqual(ids("武器組"), [...group, ...group]);
});
test("各職業的連結及表格", () => {
  for (const id of [...Object.keys(read("classes")), "atlas"]) {
    for (const b of id === "atlas"
      ? read(id)
      : Object.values(read(id)).flat()) {
      if (b.link) assert.equal(new URL(b.link[1]).protocol, "https:");
      if (b.table)
        assert.ok(b.table.every((r) => r.length === b.table[0].length));
    }
  }
});
import { changes } from "../src/weapon.mjs";
test("主副手獨立計算與單持缺值", () => {
  const m = weapon("物理傷害: 10-20\n每秒攻擊次數: 2");
  const o = weapon("物理傷害: 2-8\n元素傷害: 10-30\n每秒攻擊次數: 2");
  const n = weapon("物理傷害: 15-25\n每秒攻擊次數: 2");
  const [a, b] = changes(m, o, n);
  assert.deepEqual([a[7], b[7], b[5], a[4]], [10, -10, 30, null]);
  assert.equal(changes(m, null, n)[1], null);
  assert.deepEqual(changes(m, o, null), [null, null]);
});
import { focusBlocks } from "../src/progress.mjs";
test("每個等級都能渲染目前進度", () => {
  for (const [id, c] of Object.entries(read("classes"))) {
    const book = read(id);
    for (let level = 1; level <= 100; level++)
      for (const tab of Object.keys(book)) {
        const blocks =
          focusBlocks(book, id, tab, [level, 0, 0], c) ?? book[tab];
        assert.ok(blocks.length);
        for (const b of blocks) {
          assert.ok(b.h || b.sub || b.note || b.p || b.link || b.table);
          if (b.table)
            assert.ok(
              b.table
                .flat()
                .every(
                  (v) => typeof v === "string" && !/undefined|NaN/.test(v),
                ),
            );
        }
      }
  }
});
