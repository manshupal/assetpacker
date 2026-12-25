const TRACKING_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "fbclid", "gclid", "igshid", "si", "ref", "ref_"
]);

let lastPackExt = "txt";

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

function copyEl(id) {
  const text = document.getElementById(id).textContent.trim();
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => toast("Copied"));
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function initTabs() {
  const tabs = document.querySelectorAll(".tab");
  const panels = document.querySelectorAll(".panel");
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
}

function cleanLinks() {
  const lines = document.getElementById("rawLinks").value.split("\n").map((s) => s.trim()).filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const raw of lines) {
    try {
      const u = new URL(raw);
      for (const k of [...u.searchParams.keys()]) {
        if (TRACKING_PARAMS.has(k.toLowerCase())) u.searchParams.delete(k);
      }
      const clean = u.toString();
      if (!seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    } catch {
      out.push("[INVALID] " + raw);
    }
  }
  document.getElementById("cleanOut").textContent = out.join("\n") || "No URLs found.";
}

function buildUtm() {
  const base = document.getElementById("utmBase").value.trim();
  try {
    const u = new URL(base);
    const s = document.getElementById("utmSource").value.trim();
    const m = document.getElementById("utmMedium").value.trim();
    const c = document.getElementById("utmCampaign").value.trim();
    if (s) u.searchParams.set("utm_source", s);
    if (m) u.searchParams.set("utm_medium", m);
    if (c) u.searchParams.set("utm_campaign", c);
    document.getElementById("utmOut").textContent = u.toString();
  } catch {
    document.getElementById("utmOut").textContent = "Enter a valid Base URL starting with https://";
  }
}

function checkPolicy() {
  const plat = document.getElementById("platform").value;
  const title = document.getElementById("postTitle").value.trim();
  const desc = document.getElementById("postDesc").value.trim();
  const items = [];

  if (!title) items.push({ cls: "err", msg: "Title/Hook is empty." });
  else if (plat === "yt" && title.length > 100) items.push({ cls: "err", msg: `YouTube Title too long: ${title.length}/100` });
  else items.push({ cls: "ok", msg: `Title length OK (${title.length} chars).` });

  if (plat === "ig" && desc.length > 2200) items.push({ cls: "err", msg: `Instagram caption too long (${desc.length}/2200).` });
  else items.push({ cls: "ok", msg: `Description length OK (${desc.length} chars).` });

  const hasUrl = /https?:\/\//i.test(desc);
  const hasDisc = /(affiliate|sponsored|disclaimer|ad\b|commission|disclosure)/i.test(desc);
  if (hasUrl && !hasDisc) items.push({ cls: "warn", msg: "Link found, but no disclosure/affiliate note." });
  else if (hasUrl) items.push({ cls: "ok", msg: "Link and disclosure note both present." });

  const tags = (desc.match(/#[\p{L}\p{N}_]+/gu) || []).length;
  items.push({ cls: tags > 15 ? "warn" : "ok", msg: `Hashtags: ${tags}` });

  document.getElementById("checkList").innerHTML = items
    .map((i) => `<li class="check-item ${i.cls}">${i.msg}</li>`)
    .join("");
}

function packData(mode) {
  const lines = document.getElementById("rawPack").value.split("\n").map((s) => s.trim()).filter(Boolean);
  const rows = lines.map((line) => {
    const [name, ...rest] = line.split("|").map((x) => x.trim());
    return { name: name || "", value: rest.join(" | ") || "" };
  });

  let out = "";
  if (mode === "json") {
    lastPackExt = "json";
    out = JSON.stringify(rows, null, 2);
  } else if (mode === "csv") {
    lastPackExt = "csv";
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    out = "Name,Value\n" + rows.map((r) => `${esc(r.name)},${esc(r.value)}`).join("\n");
  } else if (mode === "html") {
    lastPackExt = "html";
    out = "<ul>\n" + rows.map((r) => `  <li><strong>${r.name}:</strong> ${r.value}</li>`).join("\n") + "\n</ul>";
  } else {
    lastPackExt = "md";
    out = rows.map((r) => `- **${r.name}:** ${r.value}`).join("\n");
  }
  document.getElementById("packOut").textContent = out;
}

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  const savedLinks = localStorage.getItem("ap_links");
  if (savedLinks) document.getElementById("rawLinks").value = savedLinks;

  document.getElementById("btnClean").addEventListener("click", cleanLinks);
  document.getElementById("btnCopyClean").addEventListener("click", () => copyEl("cleanOut"));
  document.getElementById("btnDlClean").addEventListener("click", () =>
    downloadText("clean-links.txt", document.getElementById("cleanOut").textContent)
  );
  document.getElementById("btnSaveLinks").addEventListener("click", () => {
    localStorage.setItem("ap_links", document.getElementById("rawLinks").value);
    toast("Preset saved");
  });

  document.getElementById("btnBuildUtm").addEventListener("click", buildUtm);
  document.getElementById("btnCopyUtm").addEventListener("click", () => copyEl("utmOut"));
  document.getElementById("btnCheck").addEventListener("click", checkPolicy);

  document.querySelectorAll("[data-pack]").forEach((btn) =>
    btn.addEventListener("click", () => packData(btn.dataset.pack))
  );
  document.getElementById("btnCopyPack").addEventListener("click", () => copyEl("packOut"));
  document.getElementById("btnDlPack").addEventListener("click", () =>
    downloadText(`assetpacker-export.${lastPackExt}`, document.getElementById("packOut").textContent)
  );
});
