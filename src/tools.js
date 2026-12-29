import { weapon, changes } from "./weapon.mjs?v=4";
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
const draft = ["", "", ""];
export function compare(el) {
  const labels = ["目前主手", "目前副手", "候選武器"];
  el.innerHTML =
    '<p>在遊戲中將游標移到武器上按 Ctrl+C，貼入對應欄位。單持只填主手和候選即可。切換分頁會保留內容，重新整理後清除。</p><div class="pair">' +
    labels
      .map(
        (x) =>
          "<label>" +
          x +
          '<textarea placeholder="貼上完整武器文字"></textarea></label>',
      )
      .join("") +
    '</div><div class="row"><button id="example">試算兩把匕首</button><button id="swap">主副手互換</button><button id="clearNew">清除候選</button><button id="clear">全部清空</button></div><div id="result" aria-live="polite"></div><div class="note">只比較攻擊武器。每把秒傷＝各傷害區間平均值總和 × 攻速。換手差額＝候選減該手原武器。物理與總傷可能指向不同選擇。雙持技能的擊中方式不同，這裡不把兩手秒傷相加。未計暴擊加成、命中、抗性、技能、穿刺或裝填，也不適用於法術傷害。</div>';
  const fields = [...el.querySelectorAll("textarea")];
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
  const delta = (n) =>
    n == null
      ? "—"
      : '<span class="' +
        (n > 0 ? "gain" : n < 0 ? "loss" : "") +
        '">' +
        (n > 0 ? "+" : "") +
        fmt(n) +
        "</span>";
  function update() {
    const errors = [];
    const parsed = draft.map((v, i) => {
      if (!v.trim()) return null;
      try {
        return weapon(v);
      } catch (err) {
        errors.push(labels[i] + "　" + err.message);
        return null;
      }
    });
    const diff = changes(...parsed);
    let message = "貼入候選武器後，可查看替換每一手的差額。";
    if (parsed[2]) {
      if (!diff.some(Boolean)) message = "請再貼入目前主手或副手。";
      else if (diff.every(Boolean)) {
        const [a, b] = diff.map((d) => d[7]);
        message =
          Math.max(a, b) <= 0
            ? "按武器總秒傷，兩手都不用換。"
            : Math.abs(a - b) < 1e-8
              ? "兩手的總秒傷增幅相同。"
              : "按武器總秒傷，優先換" + (a > b ? "主手" : "副手") + "。";
        if (
          (a - b) * (diff[0][5] - diff[1][5]) < 0 ||
          (a > b ? diff[0] : diff[1])[5] < 0
        )
          message += " 若重視穿刺，請優先核對物理秒傷差額。";
      } else message = "僅比較已填妥的那一手。";
    }
    const summary = diff
      .map((d, i) =>
        d
          ? "<tr><td>換" +
            (i ? "副手" : "主手") +
            "</td>" +
            [5, 6, 7, 3, 4]
              .map((k) => "<td>" + delta(d[k]) + "</td>")
              .join("") +
            "</tr>"
          : "",
      )
      .join("");
    $("#result").innerHTML =
      errors.map((e) => '<p class="loss">' + esc(e) + "</p>").join("") +
      "<h3>" +
      message +
      "</h3>" +
      (summary
        ? '<div class="scroll"><table><tr><th>替換差額</th><th>物理秒傷</th><th>元素秒傷</th><th>總秒傷</th><th>攻速</th><th>暴擊百分點</th></tr>' +
          summary +
          "</table></div>"
        : "") +
      '<div class="scroll"><table><tr><th>項目</th><th>主手</th><th>副手</th><th>候選</th></tr>' +
      names
        .map(
          (n, i) =>
            "<tr><td>" +
            n +
            "</td>" +
            parsed.map((w) => "<td>" + fmt(w?.[i]) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</table></div>";
  }
  function fill(values) {
    fields.forEach((f, i) => (f.value = draft[i] = values[i]));
    update();
  }
  fields.forEach(
    (f, i) =>
      (f.oninput = () => {
        draft[i] = f.value;
        update();
      }),
  );
  $("#example").onclick = () =>
    fill([
      ...examples,
      "示範候選匕首\n物理傷害: 12 到 24\n每秒攻擊次數: 2.00\n暴擊率: 15%",
    ]);
  $("#swap").onclick = () => fill([draft[1], draft[0], draft[2]]);
  $("#clearNew").onclick = () => fill([draft[0], draft[1], ""]);
  $("#clear").onclick = () => fill(["", "", ""]);
  fill(draft);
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
