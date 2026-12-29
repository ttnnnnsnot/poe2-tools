import { weapon } from "./weapon.mjs";
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const $ = (s) => document.querySelector(s);
const examples = [
  "剝皮刀\n物理傷害: 8 到 21\n暴擊率: 14.00%\n每秒攻擊次數: 1.87",
  "巫婆小刀\n物理傷害: 5 到 11\n元素傷害: 5 到 10, 1 到 17\n暴擊率: 19.72%\n每秒攻擊次數: 1.93",
];
export function compare(el) {
  el.innerHTML =
    '<p>在遊戲中將游標移到武器上按 Ctrl+C，再分別貼到兩欄。內容只在這一頁計算。</p><div class="pair">' +
    ["A", "B"]
      .map(
        (x) =>
          "<label>武器 " +
          x +
          '<textarea placeholder="貼上完整武器文字"></textarea></label>',
      )
      .join("") +
    '</div><button id="example">試算兩把匕首</button> <button id="clear">清空</button><div id="result" aria-live="polite"></div><div class="note">面板秒傷＝各傷害區間的平均值總和 × 攻速。已含武器本身詞綴，不重算。未計暴擊、命中、抗性、技能、穿刺或裝填，不能當作實戰秒傷。</div>';
  const fields = [...el.querySelectorAll("textarea")];
  function update() {
    const errors = [];
    const pair = fields.map((e, i) => {
      try {
        return weapon(e.value);
      } catch (err) {
        if (e.value.trim()) errors.push("武器 " + "AB"[i] + "　" + err.message);
      }
    });
    const names = [
      "平均物理",
      "平均元素",
      "平均混沌",
      "每秒攻擊",
      "暴擊率 (%)",
      "物理秒傷",
      "元素秒傷",
      "合計秒傷",
    ];
    const fmt = (n) =>
      n == null ? "—" : (Math.round((n + 1e-9) * 100) / 100).toFixed(2);
    $("#result").innerHTML =
      errors.map((e) => "<p>" + esc(e) + "</p>").join("") +
      '<div class="scroll"><table><tr><th>項目</th><th>A</th><th>B</th><th>B − A</th></tr>' +
      names
        .map((n, i) => {
          const [a, b] = pair.map((p) => p?.[i]);
          return (
            "<tr><td>" +
            n +
            "</td><td>" +
            fmt(a) +
            "</td><td>" +
            fmt(b) +
            "</td><td>" +
            fmt(a != null && b != null ? b - a : null) +
            "</td></tr>"
          );
        })
        .join("") +
      "</table></div>";
  }
  fields.forEach((e) => (e.oninput = update));
  $("#example").onclick = () => {
    fields.forEach((e, i) => (e.value = examples[i]));
    update();
  };
  $("#clear").onclick = () => {
    fields.forEach((e) => (e.value = ""));
    update();
  };
  update();
}
export function lookup(el, data, query = "") {
  el.innerHTML =
    '<p>暗影 V5　·　輸入中英文底材或貼上物品文字。請填物品等級，與穿戴需求分開看。</p><div class="row"><input id="base" aria-label="底材" placeholder="例如 幻影曲刃"><select id="part" aria-label="部位"><option value="">所有部位</option>' +
    data.parts
      .map((p, i) => '<option value="' + i + '">' + p + "</option>")
      .join("") +
    '</select><input id="il" type="number" min="1" max="100" placeholder="物品等級" aria-label="物品等級"></div><div id="rows"></div><p>紫底表示特殊底材，任何物等都保留。金框與綠框是投入通貨的參考，仍需檢查詞綴。防具同名時先排除有護甲的版本。</p>';
  const q = $("#base"),
    il = $("#il"),
    part = $("#part");
  q.value = query;
  function update() {
    const l = +il.value;
    const rows = data.rows.filter(
      ([e, t, i]) =>
        (part.value === "" || +part.value === i) &&
        [e, t].some((s) =>
          s.toLowerCase().includes(q.value.trim().toLowerCase()),
        ),
    );
    $("#rows").innerHTML =
      "<small>符合 " +
      rows.length +
      " / " +
      data.rows.length +
      ' 筆</small><div class="scroll"><table><tr><th>底材</th><th>部位</th><th>判斷</th></tr>' +
      rows
        .map(([e, t, i, g, p]) => {
          const m = data.limit[i],
            grade =
              l < 1 || l > 100 || !Number.isInteger(l)
                ? ["", "物等 " + m + " 起綠框" + (g ? "，82 起金框" : "")]
                : g && l >= 82
                  ? ["gold", "金框 · 優先評估"]
                  : l >= m
                    ? ["green", "綠框 · 可試做"]
                    : ["", "灰框 · 先看實用詞"];
          return (
            "<tr><td>" +
            esc(t) +
            "<br><small>" +
            esc(e) +
            "</small></td><td>" +
            data.parts[i] +
            "</td><td>" +
            (p ? '<b class="purple">紫底 · 必留　</b>' : "") +
            '<span class="badge ' +
            grade[0] +
            '">' +
            grade[1] +
            "</span></td></tr>"
          );
        })
        .join("") +
      "</table></div>" +
      (rows.length ? "" : "沒有符合的底材，請確認名稱。");
  }
  q.onpaste = (e) => {
    const s = e.clipboardData.getData("text");
    if (!s.includes("\n")) return;
    e.preventDefault();
    const lines = s.split(/\r?\n/).map((x) => x.trim());
    const hit = data.rows.find(
      ([en, t]) => lines.includes(t) || lines.includes(en),
    );
    q.value = hit?.[1] || "查無底材";
    il.value = s.match(/(?:物品等級|Item Level)\s*[:：]\s*(\d+)/i)?.[1] || "";
    part.value = "";
    update();
  };
  el.oninput = update;
  update();
}
