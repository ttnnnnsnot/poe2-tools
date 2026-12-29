import { validBuild } from "./pob.mjs?v=6";
import { esc } from "./tools.js?v=6";

const phases = [
  [
    "過渡",
    "能立即改善清怪、跑速或抗性就用。普通底材先試蛻變石，魔法裝已有一條好詞且能加詞時再用增幅石。沒有提升就停。",
  ],
  [
    "值得投資",
    "已有兩條符合需求的詞，先查底材與物品等級，再考慮用富豪石升稀有。若剩下只接受一種結果，先留通貨。",
  ],
  [
    "畢業候選",
    "核對物品等級、可用前後綴及互斥詞。先在 PoB 模擬理想詞的收益，再決定是否投入高階材料。傳奇、已汙染與特殊機制裝另查規則。",
  ],
];
function links(slot, id) {
  const types = ["Helmets", "Body_Armours", "Gloves", "Boots"].includes(slot)
    ? id === "shadow"
      ? [
          ["敏", "_dex"],
          ["敏智", "_dex_int"],
          ["智", "_int"],
        ]
      : [
          ["智", "_int"],
          ["敏智", "_dex_int"],
        ]
    : [["查詞綴", ""]];
  return types
    .map(
      ([label, suffix]) =>
        '<a target="_blank" rel="noopener" href="https://poe2db.tw/tw/' +
        slot +
        suffix +
        '">' +
        label +
        " ↗</a>",
    )
    .join("　");
}
export function goals(el, id, data, book, level, state, save, tip) {
  const completed = (k) => state.done.includes(k);
  const talents = book.天賦
    .filter((b) => b.track)
    .flatMap((b) => b.table.slice(1));
  const next = talents.find((r) => !completed(id + "天賦--" + r[0]));
  const skills = data.skills.filter(([min]) => min <= level);
  const later = data.skills.find(([min]) => min > level);
  const group = (kind, rows) =>
    rows
      .map(([label, ...cells]) => {
        const token = [id, kind, label].join("/");
        return (
          '<tr><td><label><input type="checkbox" value="' +
          esc(token) +
          '" ' +
          (completed(token) ? "checked" : "") +
          ">" +
          esc(label) +
          "</label></td>" +
          cells.map((c) => "<td>" + c + "</td>").join("") +
          "</tr>"
        );
      })
      .join("");
  const table = (head, body) =>
    '<div class="scroll"><table><thead><tr>' +
    head.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    body +
    "</tbody></table></div>";
  el.innerHTML = `
 <section class="panel"><div class="eyebrow">下一段天賦 · 已完成 ${talents.filter((r) => completed(id + "天賦--" + r[0])).length} / ${talents.length} 段</div>
 <h3>${next ? esc(next[0] + " 點 · " + (next[3] ?? next[1])) : "天賦路線已完成"}</h3>
 <div class="row"><button data-tab="天賦">更新天賦</button><button data-tab="技能">查看技能與輔助</button><button data-tab="裝備">查看換裝時機</button></div></section>
 <div class="row">${["技能", "裝備", "製作", "PoB 編碼"].map((n, i) => '<button class="chip" data-jump="goal' + i + '">' + n + "</button>").join("")}</div>
 <h2 id="bgoal0">技能里程碑　<small id="skillCount"></small></h2>
 ${table(
   ["已備妥", "使用條件"],
   group(
     "skill",
     skills.map(([n, k, h]) => [k, n + " 級起 · " + esc(h)]),
   ),
 )}
 ${later ? "<p>下一步　" + later[0] + " 級起準備" + esc(later[1]) + "。</p>" : ""}
 <h2 id="bgoal1">裝備目標　<small id="gearCount"></small></h2>
 <p>${esc(tip)} 達到目前需求就勾選，換裝後有缺口可取消。依底材的能力需求選擇編年史詞綴頁。</p>
 ${table(
   ["部位", "優先找", "再考慮", "詞綴庫"],
   group(
     "gear",
     data.gear.map(([k, a, b, slot]) => [k, esc(a), esc(b), links(slot, id)]),
   ),
 )}
 <h2 id="bgoal2">製作前先決定何時停手</h2>
 <div class="grid">${phases.map(([h, p]) => '<section class="panel"><h3>' + h + "</h3>" + p + "</section>").join("")}</div>
 <p>${id === "shadow" ? "雙匕首先試換較弱的一把，連元素點傷一起比較。若只多了物傷、夜刃清怪卻變慢，就先保留舊裝。" : "長杖先比主力法術等級與施法速度，武器攻擊秒傷無法反映冰牆效果。"}</p>
 <button class="chip" data-tab="常用工具">常用工具 · PoB 2</button> <a class="link" href="https://poe2db.tw/tw/Modifiers" target="_blank" rel="noopener">全部詞綴 ↗</a>
 <a class="link" href="https://poe2db.tw/tw/Corrupted" target="_blank" rel="noopener">已汙染物品 ↗</a>
 <h2 id="bgoal3">PoB 2 編碼</h2>
 <section class="panel"><p>${id === "shadow" ? "Scorpius 的章節與終局配置。請依實際章節選擇。" : "Fubgun 的練等配置供參考，與本站冰牆路線有差異。"} 開啟作者攻略，確認階段，找到 Path of Building Code 並按 Copy Code。可直接匯入 PoB 2，或貼到下方留存。</p>
 <div class="row"><select aria-label="PoB 階段" id="variant">${data.sources.map(([name], i) => '<option value="' + i + '">' + esc(name) + "</option>").join("")}</select><a class="link" id="author" target="_blank" rel="noopener">開啟作者攻略 ↗</a></div>
 <textarea rows="3" id="pob" aria-label="PoB 編碼" placeholder="貼上作者的完整編碼，按儲存後可隨時複製"></textarea>
 <div class="row"><button id="keep">儲存編碼</button><button id="copy">複製編碼</button><small role="status" id="msg"></small></div>
 <small>各階段分開儲存於本機，包含在進度備份中。只檢查格式，請用 PoB 2 核對內容。</small></section>`;
  function counts() {
    for (const kind of ["gear", "skill"]) {
      const boxes = [
        ...el.querySelectorAll('input[value^="' + id + "/" + kind + '/"]'),
      ];
      boxes.forEach((x) => x.closest("tr").classList.toggle("done", x.checked));
      el.querySelector("#" + kind + "Count").textContent =
        boxes.filter((x) => x.checked).length + " / " + boxes.length;
    }
  }
  el.onchange = (e) => {
    const b = e.target;
    if (b.type !== "checkbox") return;
    state.done = state.done.filter((k) => k !== b.value);
    if (b.checked) state.done.push(b.value);
    save();
    counts();
  };
  counts();
  const variant = el.querySelector("#variant"),
    field = el.querySelector("#pob"),
    msg = el.querySelector("#msg");
  const key = () => id + "/" + data.sources[variant.value][0];
  function refresh() {
    el.querySelector("#author").href = data.sources[variant.value][1];
    const code = state.codes?.[key()];
    field.value = typeof code === "string" ? code : "";
    msg.textContent = field.value ? "已載入本機編碼" : "尚未儲存";
  }
  variant.value = String(
    id === "shadow" ? [14, 26, 40, 52, 65].filter((n) => level >= n).length : 0,
  );
  variant.onchange = refresh;
  refresh();
  field.oninput = () => (msg.textContent = "尚未儲存變更");
  el.querySelector("#keep").onclick = async () => {
    const v = field.value.replace(/\s/g, "");
    const source = key();
    const ok = await validBuild(v);
    if (
      !field.isConnected ||
      source !== key() ||
      v !== field.value.replace(/\s/g, "")
    )
      return;
    if (!ok) {
      msg.textContent = "請貼上完整 PoB 2 編碼，請勿貼網址。";
      return;
    }
    if (
      state.codes?.[key()] &&
      state.codes[key()] !== v &&
      !confirm("取代這個階段已儲存的編碼？")
    )
      return;
    state.codes = { ...state.codes, [key()]: v };
    field.value = v;
    msg.textContent = save() ? "已儲存" : "僅保留在本頁，請匯出備份";
  };
  el.querySelector("#copy").onclick = async () => {
    if (!field.value.trim()) {
      msg.textContent = "請先貼上編碼";
      return;
    }
    try {
      await navigator.clipboard.writeText(field.value.trim());
      msg.textContent = "已複製";
    } catch {
      field.select();
      msg.textContent = "請按 Ctrl+C 複製";
    }
  };
}
