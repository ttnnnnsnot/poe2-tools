const tables = (blocks) => blocks.filter((x) => x.table).map((x) => x.table);
export function spiritPlan(level, sp) {
  if (level < 10) return "10 級起可用裂碎刺刃。先留 4 階精魂寶石。";
  if (sp < 30)
    return "目前未滿 30 精魂。先拿第一章迷霧之王的永久獎勵，再用 4 階精魂寶石開裂碎刺刃。";
  if (level < 26 || sp < 60)
    return "裂碎刺刃（30）。到 26 級、有 60 精魂和 8 階寶石時再換幽冥血契。";
  if (sp < 90)
    return "幽冥血契（60）。先關裂碎刺刃，還沒拿到 8 階寶石就維持原招。";
  const cloak = level >= 58 && sp >= 150;
  return (
    "幽冥血契＋裂碎刺刃" +
    (cloak ? "＋Cloak of Darkness" : "") +
    (sp >= (cloak ? 160 : 100) ? "，可串清晰 I" : "") +
    (!cloak && sp >= 130 ? "。有閃避和護盾可加鬼魅之舞。" : "")
  );
}
function weaponLevels(book) {
  return tables(book.裝備)[0]
    .slice(1)
    .flatMap(([range, names, note]) =>
      names
        .split(/[／、]/)
        .map((name, i) => [
          range.includes("～")
            ? parseInt(range) + i
            : Number(range.split("／")[i]),
          name,
          note,
        ]),
    );
}
export function focusBlocks(book, id, tab, [lv, sp, asc], c, done = []) {
  if (tab === "昇華") {
    const [header, ...rows] = tables(book.昇華)[0];
    const next = rows.find((r) => parseInt(r[0]) > asc);
    return [
      { h: c.asc + " · 已取得 " + asc + " 點" },
      {
        note: next
          ? "下一步｜累計 " + next[0] + " 點亮「" + next[1] + "」。" + next[2]
          : "8 點已齊，核對下方配置。",
      },
      ...book.昇華,
    ];
  }
  if (tab === "天賦") {
    const rows = book.天賦
      .filter((b) => b.track)
      .flatMap((b) => b.table.slice(1));
    const pending = rows.find((r) => !done.includes(id + "天賦--" + r[0]));
    const title = pending
      ? { sub: pending[0] + " 點 · " + (pending[3] ?? pending[1]) }
      : { sub: "已勾完所有路段" };
    return [
      title,
      ...(pending
        ? [
            {
              p:
                id === "mage"
                  ? pending[2]
                  : "從 " + pending[1] + " 出發，沿路點 " + pending[2] + "。",
            },
          ]
        : []),
      {
        note:
          lv +
          " 級提供 " +
          (lv - 1) +
          " 點升級點，另加已領取的任務點。請按實際進度勾選，升級不會自動勾選。",
      },
      ...book.天賦,
    ];
  }
  if (id === "shadow") {
    if (tab === "章節大點") {
      const [head, ...rows] = tables(book.章節大點)[0];
      const progress = book.天賦
        .filter((b) => b.track)
        .flatMap((b) => b.table.slice(1))
        .slice(0, 20);
      const ix = progress.findIndex(
        (r) => !done.includes("shadow天賦--" + r[0]),
      );
      const group =
        ix < 0 ? 5 : [5, 8, 11, 13, 15, 20].findIndex((n) => n > ix);
      return [
        { h: ix < 0 ? "劇情路線已勾完" : "依天賦勾選進度 · " + rows[group][0] },
        {
          note:
            ix < 0
              ? "請接續終局共用天賦。"
              : "下一個大點是 " +
                progress[ix][3] +
                "。以天賦勾選進度為準，章節不按等級自動完成。",
        },
        { table: [head, ...rows.slice(group)] },
        ...book.章節大點.slice(4),
      ];
    }
    if (tab === "武器組" || tab === "終局") {
      const complete = book.天賦
        .filter((b) => b.track)
        .flatMap((b) => b.table.slice(1))
        .every((r) => done.includes("shadow天賦--" + r[0]));
      if (lv < 52 || (tab === "武器組" && !complete))
        return [
          { h: lv + " 級 · 先用共用天賦" },
          {
            note:
              lv < 52
                ? "目前不用分武器組，也不用為了終局配置退點。先照練等與技能分頁走。"
                : "本路線先用共用 109 點。若已點完但沒勾選，可直接查看全部。",
          },
          { sub: "準備轉型時" },
          {
            p: "52 級、敏智各 51，兩顆 13 階技能寶石先切日蝕再切夢魘。夢魘串穿刺可以穩定上穿刺，再移除飛刀。",
          },
          { p: "需要完整配法時點「查看全部」。預覽不會變更勾選紀錄。" },
        ];
      if (tab === "終局" && asc < 8)
        return [
          {
            note:
              "目前 " +
              asc +
              " 點昇華，先保留夢魘。8 點後再檢查強化穿刺硬幣與先祖漸強。",
          },
          ...book.終局.slice(0, 7),
        ];
    }
    if (tab === "排查") {
      const [head, ...rows] = tables(book.排查)[0];
      const use = rows
        .filter((r, i) => i !== 0 || lv < 6)
        .map((r) =>
          lv < 52
            ? r.map((s) =>
                s
                  .replace("不要拆夢魘的穿刺。", "")
                  .replace(
                    "缺夢魘時恢復飛刀。別為了等日蝕停手，也別在王轉階段時開。",
                    "先在潛行時投飛刀，再接毒蛇打擊或潛影突襲。",
                  ),
              )
            : r,
        );
      return [
        { h: lv + " 級 · 優先檢查" },
        ...(sp < 30 && lv >= 10 ? [{ note: spiritPlan(lv, sp) }] : []),
        { table: [head, ...use] },
        ...book.排查.slice(3),
      ];
    }
  }

  if (id === "mage") {
    if (tab === "裝備")
      return [
        {
          note:
            lv < 30
              ? "先看法術技能等級、生命、抗性與跑速。"
              : "胸甲比較能量護盾前，先確認換裝後的抗性和生命。",
        },
        ...book.裝備,
      ];
    if (tab === "實戰" && lv < 31) {
      const r = tables(book.技能)[0]
        .slice(1)
        .findLast((row) => parseInt(row[0]) <= lv);
      return [
        { h: r[0] + " · 操作順序" },
        { sub: "清怪" },
        { p: r[1] },
        { sub: "頭目" },
        { p: r[2] },
        { note: "31 級起再看冰牆打法。" },
      ];
    }
    if (tab !== "技能") return null;
    if (lv >= 31)
      return book.技能.slice(
        book.技能.findIndex((x) => x.sub?.startsWith("31 級")),
      );
    const [steps, skills] = tables(book.技能);
    const rows = steps
      .slice(1)
      .filter((r) => parseInt(r[0].split("～")[1]) >= lv);
    return [
      { h: lv + " 級起的清怪與頭目技能" },
      { table: [steps[0], ...rows] },
      { sub: "31 級起準備的技能" },
      { table: skills },
    ];
  }
  if (
    !["練等", "裝備", "技能", "實戰", "精魂"].includes(tab) ||
    id !== "shadow"
  )
    return null;
  const [early, later] = tables(book.練等);
  const [initial, transition] = tables(book.技能);
  const weapons = weaponLevels(book);
  const current = weapons.findLastIndex((r) => r[0] <= lv);
  const [, base, note] = weapons[current];
  const next = weapons[current + 1];
  const equipment = { sub: "武器｜" + base },
    gear = {
      p:
        note +
        (next ? " 下一把可比較 " + next[0] + " 級的" + next[1] + "。" : ""),
    };
  const spirit = { p: spiritPlan(lv, sp) };
  const title = {
    h:
      lv +
      " 級 · " +
      (lv < 14
        ? "第一章起步"
        : lv < 26
          ? "第二章過渡"
          : lv < 52
            ? "劇情推進"
            : lv < 65
              ? "日蝕轉型"
              : "終局調整"),
  };
  const stage = c.steps.filter(([n]) => n <= lv).at(-1);
  const ascRows = tables(book.昇華)[0].slice(1);
  const ascNext = ascRows.find((r) => parseInt(r[0]) > asc);
  const ascend = {
    p: ascNext
      ? "下次昇華累計 " +
        ascNext[0] +
        " 選「" +
        ascNext[1] +
        "」。" +
        ascNext[2]
      : "昇華 8 點已齊，檢查硬幣與武器組。",
  };
  const combat =
    lv < 6
      ? early[lv === 1 ? 1 : 2][2]
      : lv < 10
        ? early[3][2]
        : lv < 14
          ? early[4][2]
          : lv < 26
            ? later[1][2]
            : lv < 52
              ? later[4][2]
              : later[5][2];
  const clear =
    lv < 6
      ? "先用破片陷阱與毒蛇打擊。"
      : asc >= 2
        ? "斗篷 → 夜刃 → 嗜血潛獵 → 夜刃。"
        : "用暗影斗篷移到怪群外側，再用夜刃。沒拿到第一滴血前，斗篷冷卻就先拉開。";
  const fight = [{ sub: "清怪與打王" }, { p: clear }, { p: combat }];
  const coming = c.steps.filter(([n]) => n > lv);
  switch (tab) {
    case "練等":
      return [
        title,
        {
          note:
            lv < 6
              ? early[lv === 1 ? 1 : 2][1]
              : lv < 14 || lv >= 52
                ? stage[1]
                : clear,
        },
        equipment,
        gear,
        ...(lv >= 14 && lv < 26
          ? [
              { sub: "技能檢查" },
              {
                p: "敏捷、智慧各 17，可用 5 階潛影突襲。夜刃先串野性殘暴 I、吸血主義。突襲先串集中範圍、疾速攻擊 I。",
              },
            ]
          : []),
        { sub: "打王" },
        { p: combat },
        { sub: "精魂與昇華" },
        spirit,
        ascend,
        ...(coming.length
          ? [
              { sub: "接下來的目標" },
              {
                table: [
                  ["角色等級", "準備事項"],
                  ...coming.map(([n, p]) => [n + " 級", p]),
                ],
              },
            ]
          : [{ p: "進入終局後，請看終局與武器組分頁。" }]),
        { p: "章節是建議進度，實際換招以寶石、屬性及試煉完成情況為準。" },
      ];
    case "裝備":
      return [
        equipment,
        gear,
        {
          table: [
            ["需求等級", "底材", "選裝重點"],
            ...weapons
              .slice(current)
              .map(([n, name, info]) => [n + " 級", name, info]),
          ],
        },
        ...book.裝備.slice(book.裝備.findIndex((b) => b.table) + 1),
      ];
    case "技能": {
      const skills =
        lv < 14
          ? [
              initial[0],
              ...initial.slice(1).filter((r) => lv >= 6 || r[0] !== "夜刃"),
            ]
          : [
              transition[0],
              transition[1],
              transition[2],
              initial[2],
              initial[4],
              ...(lv >= 52 ? [transition[3]] : [initial[3]]),
            ];
      return [
        title,
        { table: skills },
        ...fight,
        ...(lv >= 65
          ? book.終局
          : [
              {
                note:
                  lv >= 52
                    ? "夢魘能穩定上穿刺前，先保留飛刀。"
                    : lv < 14
                      ? "14 級再試潛影突襲。"
                      : "潛影突襲打王比毒蛇打擊快，再把毒蛇換下。52 級預留兩顆 13 階技能寶石給日蝕和夢魘。",
              },
            ]),
      ];
    }
    case "實戰":
      return lv >= 52
        ? null
        : [
            title,
            ...fight,
            ascend,
            {
              note: "日蝕與夢魘的按鍵順序從 52 級起使用。可切換到查看全部預覽。",
            },
          ];
    case "精魂":
      return [
        { h: lv + " 級 · " + sp + " 精魂" },
        { note: spirit.p },
        { sub: "接下來的精魂門檻" },
        ...book.精魂.filter((x) => x.table || x.link || x.p),
      ];
  }
}
