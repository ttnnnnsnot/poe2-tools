// Parse displayed totals only. Affixes are already reflected in the item header.
export function weapon(raw) {
  const lines = raw
    .normalize("NFKC")
    .split(/\r?\n/)
    .map((x) => x.trim());
  function number(label) {
    const s = lines.find((x) => label.test(x));
    return s ? Number(s.split(":")[1]?.match(/\d+(?:\.\d+)?/)?.[0]) : null;
  }
  function average(label) {
    const s = lines.find((x) => label.test(x));
    if (!s) return 0;
    const hits = [...s.matchAll(/(\d+)\s*(?:到|至|[-–—~])\s*(\d+)/g)];
    if (!hits.length || hits.some((m) => +m[1] > +m[2]))
      throw Error("無法判讀傷害區間");
    return hits.reduce((sum, m) => sum + (+m[1] + +m[2]) / 2, 0);
  }
  const speed = number(/^(每秒攻擊次數|Attacks per Second)\s*:/i);
  const crit = number(
    /^(暴擊率|暴擊機率|Critical (?:Hit |Strike )?Chance)\s*:/i,
  );
  const phys = average(/^(物理傷害|Physical Damage)\s*:/i);
  const elem = average(/^(元素傷害|Elemental Damage)\s*:/i);
  const chaos = average(/^(混沌傷害|Chaos Damage)\s*:/i);
  if (!speed || !Number.isFinite(speed) || !(phys + elem + chaos))
    throw Error("需要武器面板的傷害範圍及每秒攻擊次數");
  return [
    phys,
    elem,
    chaos,
    speed,
    Number.isFinite(crit) ? crit : null,
    phys * speed,
    elem * speed,
    (phys + elem + chaos) * speed,
  ];
}

// Each outcome is the change to one weapon's displayed stats, not a combined skill DPS.
export function changes(main, off, candidate) {
  return [main, off].map((old) =>
    old && candidate
      ? candidate.map((v, i) =>
          v == null || old[i] == null ? null : v - old[i],
        )
      : null,
  );
}
