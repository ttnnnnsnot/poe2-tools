// Inspect a bounded XML envelope locally. Never execute or insert imported markup.
export async function validBuild(code) {
  if (!/^[A-Za-z0-9_+-]{40,}={0,2}$/.test(code) || code.length > 200000)
    return false;
  try {
    const raw = Uint8Array.from(
      atob(code.replaceAll("-", "+").replaceAll("_", "/")),
      (c) => c.charCodeAt(0),
    );
    const reader = new Blob([raw])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"))
      .getReader();
    const chunks = [];
    let n = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > 4000000) {
        await reader.cancel();
        return false;
      }
      chunks.push(value);
    }
    const xml = await new Blob(chunks).text();
    if (/<!DOCTYPE/i.test(xml)) return false;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    return (
      doc.documentElement.nodeName === "PathOfBuilding2" &&
      !!doc.querySelector("PathOfBuilding2 > Build") &&
      !doc.querySelector("parsererror")
    );
  } catch {
    return false;
  }
}
