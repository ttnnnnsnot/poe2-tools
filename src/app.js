import { goals } from "./goals.js?v=6";
import { focusBlocks, spiritPlan } from "./progress.mjs?v=6";
import { lookup, esc } from "./tools.js?v=6";
const $ = (s) => document.querySelector(s);
const view = $("#view"),
  select = $("#role"),
  search = $("#find");
const read = async (id) => {
  const r = await fetch("./data/" + id + ".json?v=6");
  if (!r.ok) throw Error(id);
  return r.json();
};
const key = "poe2-tools.v1";
function restore(raw) {
  const x = JSON.parse(raw);
  if (
    x?.version !== 1 ||
    !x.stats ||
    typeof x.stats !== "object" ||
    Array.isArray(x.stats) ||
    !Array.isArray(x.done) ||
    !x.done.every((i) => typeof i === "string")
  )
    throw Error();
  return x;
}
let state = { version: 1, stats: {}, done: [] };
try {
  state = restore(localStorage.getItem(key));
} catch {}
const persist = () => {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    $("footer").textContent = "無法寫入瀏覽器，請匯出備份。";
  }
};
async function app() {
  const [catalog, bases, atlas, plans] = await Promise.all(
    ["classes", "bases", "atlas", "goals"].map(read),
  );
  const ids = Object.keys(catalog);
  const guides = Object.fromEntries(
    await Promise.all(ids.map(async (id) => [id, await read(id)])),
  );
  let id = ids.includes(state.id) ? state.id : ids[0],
    tab = "職業特性";
  const order = [
    "職業特性",
    "養成目標",
    "練等",
    "裝備",
    "天賦",
    "章節大點",
    "昇華",
    "技能",
    "精魂",
    "實戰",
    "終局",
    "武器組",
    "排查",
    "輿圖",
    "底材查詢",
    "常用工具",
    "篩選器",
  ];
  function pages(i) {
    const c = catalog[i];
    return {
      職業特性: [{ p: c.desc }, ...c.facts.map(([sub, p]) => ({ sub, p }))],
      ...guides[i],
      養成目標: [],
      輿圖: atlas,
      常用工具: [
        { h: "PoB 2｜換裝與傷害試算" },
        {
          p: "先在 PoB 2 建立目前的裝備、天賦與技能，再固定主技能和敵人設定，每次只換一個部位。雙持時分別測試替換主手和副手。各階段編碼可在「養成目標」保存。",
        },
        {
          link: [
            "下載 PoB 2（GitHub）",
            "https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases",
          ],
        },
        { h: "PoE2DB｜底材與詞綴" },
        { p: "依部位與底材需求選擇詞綴頁，再核對物品等級與製作來源。" },
        { link: ["流亡 2 編年史", "https://poe2db.tw/tw/"] },
        { link: ["查詢裝備詞綴", "https://poe2db.tw/tw/Modifiers"] },
        { h: "交易所｜官方市集" },
        { p: "依伺服器進入市集，確認聯盟後再查價。" },
        { link: ["台服市集", "https://pathofexile.tw/trade2"] },
        { link: ["國際服市集", "https://www.pathofexile.com/trade2/"] },
      ],
      ...(i === "shadow" ? { 底材查詢: [] } : {}),
      ...(i === "mage"
        ? {}
        : {
            篩選器: [
              { h: "暗影 V5" },
              {
                p: "白、藍、黃裝保留雙匕首流派需要的底材。防具排除護甲與混合護甲，陷阱只保留至區域等級 5。法杖隱藏，毛氈便帽保留。",
              },
              {
                note: "規則對照用。此版本未附 NeverSink 完整檔案，請沿用現有篩選器。",
              },
            ],
          }),
    };
  }
  select.innerHTML = ids
    .map(
      (i) =>
        '<option value="' +
        i +
        '">' +
        catalog[i].name +
        " · " +
        catalog[i].asc +
        "</option>",
    )
    .join("");
  const shared = ["輿圖", "常用工具"];
  select.onchange = () =>
    go(select.value, shared.includes(tab) ? tab : "職業特性");
  const ranges = [
    ["等級", 1, 100],
    ["精魂", 0, 999],
    ["昇華", 0, 8],
  ];
  function go(i, t, at, query) {
    id = i;
    tab = t;
    state.id = id;
    persist();
    select.value = id;
    search.value = "";
    const c = catalog[id],
      book = pages(id);
    const stats = ranges.map(([, lo, hi], j) => {
      const n = state.stats[id]?.[j];
      return Number.isInteger(n) && n >= lo && n <= hi ? n : lo;
    });
    $("#stats").innerHTML = ranges
      .map(
        ([name, lo, hi], j) =>
          "<label>" +
          name +
          '<input type="number" min="' +
          lo +
          '" max="' +
          hi +
          '" value="' +
          stats[j] +
          '"></label>',
      )
      .join("");
    document.querySelectorAll("#stats input").forEach((e, j) => {
      const update = () => {
        if (!e.value || !e.validity.valid) return;
        const n = Number(e.value);
        if (n === stats[j]) return;
        stats[j] = n;
        state.stats[id] = stats;
        persist();
        full = false;
        if (!search.value && !["常用工具", "底材查詢"].includes(t)) {
          draw();
          if (view.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
        }
      };
      e.oninput = update;
      e.onchange = () => {
        e.value = e.value
          ? Math.max(+e.min, Math.min(+e.max, Math.floor(+e.value)))
          : stats[j];
        update();
      };
      e.onblur = () => {
        e.value = stats[j];
      };
    });
    const tabs = order.filter((x) => book[x]);
    document
      .querySelectorAll(".common button")
      .forEach((button) =>
        button.classList.toggle("active", button.dataset.tab === t),
      );
    $("#stats").hidden = shared.includes(t);
    $("nav").innerHTML = tabs
      .filter((x) => !shared.includes(x))
      .map(
        (x, j) =>
          '<button class="' +
          (x === t ? "active" : "") +
          '" data-tab="' +
          x +
          '"><span>' +
          String(j + 1).padStart(2, "0") +
          "</span>" +
          x +
          "</button>",
      )
      .join("");
    $("nav").scrollLeft = shared.includes(t)
      ? 0
      : $("nav .active").offsetLeft - $("nav").offsetLeft - 20;
    let full = at != null;
    function draw() {
      const [level, sp, asc] = stats;
      const stage = c.steps.filter(([n]) => n <= level).at(-1),
        next = c.steps.find(([n]) => n > level);
      const label =
        '<div class="eyebrow">' +
        (t === "輿圖"
          ? "共用資料　/　1.0.1"
          : t === "常用工具"
            ? "共用工具　/　外部資源"
            : c.name + "　/　" + c.build + "　·　Lv. " + level) +
        "</div>";
      if (t === "職業特性") {
        const nextTalent = book["天賦"]
          ?.filter((b) => b.track)
          .flatMap((b) => b.table.slice(1))
          .find((r) => !state.done.includes(id + "天賦--" + r[0]));
        const talentHint = nextTalent
          ? "<p>下一段天賦　" +
            esc(nextTalent[0]) +
            " 點 · " +
            esc((nextTalent[3] ?? nextTalent[1]).split(" · ")[0]) +
            '　<button class="chip" data-tab="天賦">查路線</button></p>'
          : "";

        const spirit = spiritPlan(level, sp);
        view.innerHTML =
          '<div class="hero">' +
          label +
          "<h1>" +
          c.build +
          "</h1><p>" +
          c.desc +
          '</p></div><section class="panel"><div class="eyebrow">目前進度　 /　' +
          stage[0] +
          " 級起</div><h3>" +
          stage[1] +
          "</h3>" +
          talentHint +
          (id === "shadow"
            ? "<p>精魂建議　" +
              spirit +
              '　<button class="chip" data-tab="精魂">看配置</button></p>'
            : "") +
          (next
            ? "<small>下一步　" + next[0] + " 級 · " + next[1] + "</small>"
            : "") +
          '</section><div class="grid">' +
          c.facts
            .map(
              ([h, p]) =>
                '<section class="panel"><h3>' + h + "</h3>" + p + "</section>",
            )
            .join("") +
          '</div><h2>常用分頁</h2><div class="row">' +
          tabs
            .filter((x) =>
              [
                "養成目標",
                "練等",
                "裝備",
                "天賦",
                "技能",
                "常用工具",
                "底材查詢",
                "輿圖",
              ].includes(x),
            )
            .map((x) => '<button data-tab="' + x + '">' + x + " →</button>")
            .join("") +
          "</div>";
        return;
      }
      view.innerHTML =
        label + "<h1>" + t + '</h1><section id="info"></section>';
      const el = $("#info");
      if (t === "養成目標")
        return goals(el, id, plans[id], book, level, state, persist, stage[1]);
      if (t === "底材查詢") return lookup(el, bases, query);

      const track = t === "輿圖" ? "atlas" : id + t;
      const focused = focusBlocks(book, id, t, stats, c, state.done);
      const blocks = focused && !full ? focused : book[t];
      const mode = focused
        ? '<div class="row"><button id="now" aria-pressed="' +
          !full +
          '">目前進度 · ' +
          level +
          ' 級</button><button id="all" aria-pressed="' +
          full +
          '">查看全部</button></div>'
        : "";
      const upcoming =
        t === "天賦"
          ? blocks
              .flatMap((b, k) =>
                b.track ? b.table.slice(1).map((r) => ({ r, k })) : [],
              )
              .find(({ r }) => !state.done.includes(id + "天賦--" + r[0]))
          : null;
      const hint =
        upcoming && full
          ? '<div class="note">依勾選進度，下一段是第 ' +
            esc(upcoming.r[0]) +
            " 點 · " +
            esc(upcoming.r[3] ?? upcoming.r[1]) +
            '　<button id="nextTalent">前往該列</button><br>天賦點數包含任務獎勵，請依實際點數勾選。</div>'
          : "";
      el.innerHTML =
        mode +
        (["裝備", "技能", "天賦"].includes(t)
          ? '<button class="chip" data-tab="養成目標">養成目標 · 製作與 PoB</button>'
          : "") +
        hint +
        '<div class="row">' +
        blocks
          .map((x, k) =>
            x.h && blocks.filter((y) => y.h).length > 1
              ? '<button class="chip" data-jump="' +
                k +
                '">' +
                esc(x.h.split("｜")[0]) +
                "</button>"
              : "",
          )
          .join("") +
        '</div><div id="progress"></div>' +
        blocks
          .map((x, k) => {
            const tag = x.h ? "h2" : x.sub ? "h3" : "p";
            if (x.link)
              return (
                '<a class="link" id="b' +
                k +
                '" target="_blank" rel="noopener" href="' +
                esc(x.link[1]) +
                '">' +
                esc(x.link[0]) +
                " ↗</a>"
              );
            if (!x.table)
              return (
                "<" +
                tag +
                ' id="b' +
                k +
                '" class="' +
                (x.note ? "note" : "") +
                '">' +
                esc(x.h ?? x.sub ?? x.p ?? x.note ?? "") +
                "</" +
                tag +
                ">"
              );
            const [head, ...body] = x.table;
            const current =
              head[0] === "總精魂"
                ? Math.min(
                    sp,
                    level < 10 ? 0 : level < 26 ? 30 : level < 58 ? 130 : 999,
                  )
                : head[0] === "累計"
                  ? asc
                  : head[0] === "需求等級" || head[0] === "角色等級"
                    ? level
                    : -1;
            const target = body.findLastIndex((r) => parseInt(r[0]) <= current);
            return (
              '<div class="scroll" id="b' +
              k +
              '"><table><thead><tr>' +
              head.map((h) => "<th>" + esc(h) + "</th>").join("") +
              "</tr></thead><tbody>" +
              body
                .map((r, j) => {
                  const token =
                    track +
                    "-" +
                    (t === "武器組"
                      ? k === blocks.findIndex((x) => x.track)
                        ? "I"
                        : "II"
                      : "") +
                    "-" +
                    r[0];
                  const check = x.track
                    ? '<input aria-label="完成 ' +
                      esc(r[0]) +
                      '" type="checkbox" value="' +
                      token +
                      '" ' +
                      (state.done.includes(token) ? "checked" : "") +
                      ">"
                    : "";
                  return (
                    '<tr class="' +
                    (j === target ? "focus" : "") +
                    '">' +
                    r
                      .map(
                        (v, m) => "<td>" + (m ? "" : check) + esc(v) + "</td>",
                      )
                      .join("") +
                    "</tr>"
                  );
                })
                .join("") +
              "</tbody></table></div>"
            );
          })
          .join("");
      if (focused) {
        $("#now").onclick = () => {
          full = false;
          draw();
        };
        $("#all").onclick = () => {
          full = true;
          draw();
        };
      }
      if (upcoming && full)
        $("#nextTalent").onclick = () => {
          const row = el
            .querySelector("input[type=checkbox]:not(:checked)")
            ?.closest("tr");
          row?.scrollIntoView({ block: "center" });
          row?.classList.add("focus");
        };
      function count() {
        const boxes = [...view.querySelectorAll("[type=checkbox]")];
        if (!boxes.length) return;
        boxes.forEach((box) =>
          box.closest("tr").classList.toggle("done", box.checked),
        );
        const n = boxes.filter((x) => x.checked).length;
        $("#progress").innerHTML =
          "<small>已完成 " +
          n +
          " / " +
          boxes.length +
          ' 列　·　依實際點數勾選</small><progress max="' +
          boxes.length +
          '" value="' +
          n +
          '"></progress>';
      }
      el.onchange = (e) => {
        const b = e.target;
        if (b.type !== "checkbox") return;
        state.done = state.done.filter((x) => x !== b.value);
        if (b.checked) state.done.push(b.value);
        persist();
        if (t === "天賦") {
          const y = window.scrollY;
          draw();
          window.scrollTo(0, y);
        } else count();
      };
      count();
    }
    draw();
    window.scrollTo(0, 0);
    if (at != null) {
      const section = $("#b" + at);
      const dest =
        section &&
        ([...section.querySelectorAll("tr")].find(
          (r) => query && r.innerText.toLowerCase().includes(query),
        ) ||
          section);
      if (dest) {
        dest.classList.add("focus");
        dest.scrollIntoView({ block: "center" });
      }
    }
  }
  document.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const { tab, jump, who, pos, q } = btn.dataset;
    if (tab) go(who || id, tab, pos, q);
    if (jump) $("#b" + jump).scrollIntoView();
  };
  search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    if (!q) return go(id, tab);
    const hits = [];
    if (
      [
        "養成目標",
        "製作",
        "pob",
        "詞綴庫",
        ...plans[id].gear.flat(),
        ...plans[id].skills.flat(),
      ].some((x) => typeof x === "string" && x.toLowerCase().includes(q))
    )
      hits.push(
        '<button class="hit" data-tab="養成目標">養成目標 · 技能、裝備、製作與 PoB</button>',
      );
    if (
      bases.rows.some(([en, tw]) =>
        [en, tw].some((v) => v.toLowerCase().includes(q)),
      )
    )
      hits.push(
        '<button class="hit" data-who="shadow" data-tab="底材查詢" data-q="' +
          esc(q) +
          '">查詢暗影底材　' +
          esc(q) +
          "</button>",
      );
    for (const i of [id, ...ids.filter((x) => x !== id)])
      for (const [t, blocks] of Object.entries(pages(i))) {
        if (i !== id && shared.includes(t)) continue;
        blocks.forEach((b, k) => {
          const s =
            b.table
              ?.find((r) => r.join(" ").toLowerCase().includes(q))
              ?.join(" · ") ||
            b.p ||
            b.h ||
            b.sub ||
            b.note ||
            b.link?.[0] ||
            "";
          const index = s.toLowerCase().indexOf(q);
          if (index >= 0)
            hits.push(
              '<button class="hit" data-who="' +
                i +
                '" data-tab="' +
                t +
                '" data-pos="' +
                k +
                '" data-q="' +
                esc(q) +
                '"><small>' +
                (t === "輿圖" ? "共用" : catalog[i].name) +
                " / " +
                t +
                "</small>" +
                esc(s.slice(Math.max(0, index - 28), index + 86)) +
                "</button>",
            );
        });
      }
    view.innerHTML = "<h1>搜尋結果 · " + hits.length + "</h1>" + hits.join("");
  };
  document.onkeydown = (e) => {
    if (
      e.key === "/" &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
    ) {
      e.preventDefault();
      search.focus();
    }
    if (e.key === "Escape" && search.value) go(id, tab);
  };
  $("#save").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(state)], { type: "application/json" }),
    );
    a.download = "poe2-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("#load").onclick = () => $("#upload").click();
  $("#upload").onchange = async (e) => {
    try {
      const next = restore(await e.target.files[0].text());
      if (confirm("用備份取代目前的進度？")) {
        state = next;
        go(ids.includes(next.id) ? next.id : id, "職業特性");
      }
    } catch {
      alert("備份格式不符，原進度已保留。");
    }
    e.target.value = "";
  };
  go(
    id,
    location.hash === "#tools"
      ? "常用工具"
      : location.hash === "#goals"
        ? "養成目標"
        : tab,
  );
}
app().catch((err) => {
  view.textContent = "讀取攻略失敗。請從網站或本機 HTTP 伺服器開啟。";
  console.error(err);
});
