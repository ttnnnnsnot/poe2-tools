export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const $ = (s) => document.querySelector(s);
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
