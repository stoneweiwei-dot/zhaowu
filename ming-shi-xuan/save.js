import { sprite } from "./sprite";
import { ART } from "./art";
import paper from "./style.css?inline";
export function saveFile(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// Embed the two public pictures, never the visitor's details in a request.
async function offlineImage(path) {
  try {
    const response = await fetch(path, { credentials: "omit" });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith("image/")
    )
      return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
export async function saveBook(locale, name, brand, cover, article, footer) {
  const copy = article.cloneNode(true);
  copy.querySelectorAll("[hidden]").forEach((el) => (el.hidden = false));
  const [logo, silk] = await Promise.all([
    offlineImage(ART.logo),
    offlineImage(ART.silk),
  ]);
  const body = `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>昭梧 · ${name}</title><style>${paper}
  body{max-width:48rem;margin:auto;padding:5vw;background:var(--paper)}.leaf{display:block}h2,h3{break-after:avoid}p,.cycles,.facts{break-inside:avoid}</style>
  <body>${logo ? brand.replace('data-art="logo"', `src="${logo}"`) : "昭梧 ZHAOWU"}${cover.outerHTML}${silk ? `<img src="${silk}" alt="${name}">` : ""}${copy.outerHTML}${footer}</body></html>`;
  saveFile(
    new Blob([body], { type: "text/html;charset=utf-8" }),
    "Zhaowu-Book.html",
  );
}
async function load(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
// Only character artwork and symbolic copy enter this export.
export async function makeCard(page, { theme, name, verse, story }, label) {
  const pixel = page === "quest";
  const [art, logo] = await Promise.all([
    load(pixel ? ART.trail : theme === 4 ? ART.celadon : ART.series),
    load(ART.logo),
  ]);
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = pixel ? 1160 : 1540;
  const ctx = c.getContext("2d");
  ctx.fillStyle = pixel ? "#fff8df" : "#fff7e9";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#193e36";
  ctx.textAlign = "center";
  ctx.drawImage(logo, 46, 24, 96, 96);
  ctx.font = "32px Georgia";
  ctx.fillText("ZHAOWU   /   " + label, 486, 90, 658);
  if (pixel) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, 0, 144, 900, 600);
    ctx.drawImage(await load(sprite(theme)), 270, 200, 360, 510);
  } else {
    const w = art.width / (theme === 4 ? 1 : 2);
    ctx.drawImage(
      art,
      theme === 4 ? 0 : (theme % 2) * w,
      theme === 4 ? 0 : Math.floor(theme / 2) * w,
      w,
      w,
      48,
      144,
      804,
      804,
    );
  }
  const top = pixel ? 865 : 1045;
  ctx.font = "bold 68px Georgia,serif";
  ctx.fillText(name, 450, top, 800);
  ctx.font = "36px Georgia,serif";
  ctx.fillText(verse, 450, top + 85, 790);
  if (!pixel) {
    ctx.font = "29px Georgia,serif";
    const lines = [""];
    for (const word of story.includes(" ")
      ? story.split(" ").map((x) => x + " ")
      : [...story]) {
      if (ctx.measureText(lines.at(-1) + word).width > 765) lines.push("");
      lines[lines.length - 1] += word;
    }
    lines.forEach((line, i) =>
      ctx.fillText(line.trim(), 450, top + 166 + i * 46),
    );
  }
  ctx.font = "26px Georgia";
  ctx.fillText("昭 梧    ·    S T O N E", 450, c.height - 54);
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error("PNG"))), "image/png"),
  );
}
