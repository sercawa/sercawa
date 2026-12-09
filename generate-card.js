// Discord profil kartini SVG olarak uretir (Lanyard verisiyle).
// Kullanim: node generate-card.js  ->  assets/discord-card.svg
const fs = require("fs");
const path = require("path");

const USER_ID = "278671095719133185";
const OUT = path.join(__dirname, "assets", "discord-card.svg");

// Kartin icinde gosterilecek rozetler (Discord CDN rozet gorselleri), soldan saga.
const BADGES = [
  { title: "Nitro Zumrut", id: "11e2d339068b55d3a506cff34d3780f3" },
  { title: "Erken Donem Destekcisi", id: "7060786766c9c840eb3019e725d2b358" },
  { title: "Sunucu Takviyesi", id: "991c9f39ee33d7537d9f408c3e53141e" },
];

const STATUS = {
  online: ["#23a55a", "Çevrimiçi"],
  idle: ["#f0b232", "Boşta"],
  dnd: ["#f23f43", "Rahatsız Etmeyin"],
  offline: ["#80848e", "Çevrimdışı"],
};

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const trunc = (s = "", n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

async function img(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const type = r.headers.get("content-type") || "image/png";
    return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

(async () => {
  const res = await fetch(`https://api.lanyard.rest/v1/users/${USER_ID}`);
  const { data } = await res.json();
  const u = data.discord_user;
  const name = u.global_name || u.username;
  const [statusColor, statusText] = STATUS[data.discord_status] || STATUS.offline;
  const custom = (data.activities || []).find((a) => a.type === 4);
  const sp = data.listening_to_spotify ? data.spotify : null;
  const guild = u.primary_guild && u.primary_guild.identity_enabled ? u.primary_guild : null;

  const [avatar, clanIcon, ...badgeImgs] = await Promise.all([
    img(`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=256`),
    guild ? img(`https://cdn.discordapp.com/clan-badges/${guild.identity_guild_id}/${guild.badge}.png?size=64`) : null,
    ...BADGES.map((b) => img(`https://cdn.discordapp.com/badge-icons/${b.id}.png`)),
  ]);
  const art = sp ? await img(sp.album_art_url) : null;

  const W = 480;
  let y = 0;
  const parts = [];

  // --- ust banner + durum etiketi
  parts.push(`<rect x="0" y="0" width="${W}" height="120" fill="url(#banner)"/>`);
  const sw = 40 + statusText.length * 6.4 + 18;
  parts.push(
    `<g transform="translate(${W - 18 - sw},16)"><rect width="${sw}" height="26" rx="13" fill="#000" fill-opacity=".55"/>` +
      `<circle cx="15" cy="13" r="4.5" fill="${statusColor}"/>` +
      `<text x="28" y="17.5" font-size="12" font-weight="700" fill="#e4e4e7">${esc(statusText)}</text></g>`
  );

  // --- avatar
  parts.push(
    `<circle cx="78" cy="122" r="52" fill="#0a0a0b"/>` +
      (avatar ? `<image href="${avatar}" x="30" y="74" width="96" height="96" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="78" cy="122" r="48" fill="#27272a"/>`) +
      `<circle cx="78" cy="122" r="49" fill="none" stroke="#e4e4e7" stroke-width="3"/>` +
      `<circle cx="116" cy="160" r="13" fill="#0a0a0b"/><circle cx="116" cy="160" r="8.5" fill="${statusColor}"/>`
  );

  // --- isim satiri
  y = 208;
  parts.push(`<text x="30" y="${y}" font-size="26" font-weight="800" fill="#ffffff">${esc(trunc(name, 24))}</text>`);

  // --- kullanici adi + sunucu etiketi + rozet kutusu
  y = 236;
  let x = 30;
  parts.push(`<text x="${x}" y="${y}" font-size="13" fill="#a1a1aa">${esc(u.username)}</text>`);
  x += u.username.length * 7.2 + 14;
  if (guild) {
    const tw = 30 + guild.tag.length * 7.5;
    parts.push(
      `<rect x="${x}" y="${y - 17}" width="${tw}" height="24" rx="7" fill="#fff" fill-opacity=".09"/>` +
        (clanIcon ? `<image href="${clanIcon}" x="${x + 7}" y="${y - 13}" width="16" height="16"/>` : "") +
        `<text x="${x + 27}" y="${y - 0.5}" font-size="12.5" font-weight="700" fill="#fff">${esc(guild.tag)}</text>`
    );
    x += tw + 8;
  }
  const have = badgeImgs.map((b, i) => ({ b, t: BADGES[i].title })).filter((o) => o.b);
  if (have.length) {
    const bw = 12 + have.length * 26;
    parts.push(`<rect x="${x}" y="${y - 17}" width="${bw}" height="24" rx="7" fill="#fff" fill-opacity=".09"/>`);
    have.forEach((o, i) => {
      parts.push(`<image href="${o.b}" x="${x + 8 + i * 26}" y="${y - 15}" width="20" height="20"><title>${esc(o.t)}</title></image>`);
    });
  }

  // --- ozel durum
  y = 258;
  if (custom && custom.state) {
    const t = trunc(custom.state, 36);
    const cw = 28 + t.length * 7;
    parts.push(
      `<rect x="30" y="${y}" width="${cw}" height="32" rx="16" fill="#fff" fill-opacity=".07"/>` +
        `<text x="44" y="${y + 21}" font-size="13" fill="#e4e4e7">${esc(t)}</text>`
    );
    y += 48;
  } else y += 6;

  // --- spotify
  if (sp) {
    const total = sp.timestamps.end - sp.timestamps.start;
    const done = Math.min(total, Date.now() - sp.timestamps.start);
    const pct = total > 0 ? done / total : 0;
    parts.push(
      `<rect x="24" y="${y}" width="${W - 48}" height="116" rx="14" fill="#fff" fill-opacity=".05"/>` +
        `<rect x="24" y="${y + 6}" width="3" height="104" rx="1.5" fill="#1ed760"/>` +
        `<text x="44" y="${y + 24}" font-size="11" font-weight="800" fill="#1ed760" letter-spacing=".6">SPOTIFY'DA DİNLİYOR</text>` +
        (art ? `<image href="${art}" x="44" y="${y + 36}" width="52" height="52" preserveAspectRatio="xMidYMid slice" clip-path="url(#ar${y})"/>` : "") +
        `<clipPath id="ar${y}"><rect x="44" y="${y + 36}" width="52" height="52" rx="8"/></clipPath>` +
        `<text x="108" y="${y + 52}" font-size="14" font-weight="700" fill="#fff">${esc(trunc(sp.song, 34))}</text>` +
        `<text x="108" y="${y + 69}" font-size="12.5" fill="#d4d4d8">${esc(trunc(sp.artist, 38))}</text>` +
        `<text x="108" y="${y + 85}" font-size="12" fill="#8b8b94">${esc(trunc(sp.album, 38))}</text>` +
        `<rect x="44" y="${y + 98}" width="${W - 88}" height="5" rx="2.5" fill="#fff" fill-opacity=".14"/>` +
        `<rect x="44" y="${y + 98}" width="${(W - 88) * pct}" height="5" rx="2.5" fill="#1ed760"/>` +
        `<circle cx="${44 + (W - 88) * pct}" cy="${y + 100.5}" r="5.5" fill="#fff"/>`
    );
    y += 116 + 22;
  } else y += 6;

  const H = y;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Segoe UI', Helvetica, Arial, sans-serif">
<defs>
  <linearGradient id="banner" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1b1f"/><stop offset=".55" stop-color="#52525b"/><stop offset="1" stop-color="#d4d4d8"/></linearGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0a0b" stop-opacity="0"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient>
  <clipPath id="card"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22"/></clipPath>
  <clipPath id="av"><circle cx="78" cy="122" r="48"/></clipPath>
</defs>
<g clip-path="url(#card)">
  <rect width="${W}" height="${H}" fill="#0a0a0b"/>
  ${parts.join("\n  ")}
  <rect x="0" y="60" width="${W}" height="60" fill="url(#fade)"/>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/>
</svg>`;

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log("yazildi:", OUT, `(${W}x${H})`, "rozet:", have.length, "spotify:", !!sp);
})();
