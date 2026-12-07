const NASA_API_KEY = "DEMO_KEY"; 
const APOD_URL = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=10";
const SOLAR_API_KEY = "PUT_YOUR_KEY_HERE";
const PLANETS_URL = "https://api.le-systeme-solaire.net/rest/bodies/?filter[]=isPlanet,eq,true";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (n, d = 2) => (n == null || n === "" || isNaN(n) ? "N/A" : Number(n).toLocaleString("en-US", { maximumFractionDigits: d }));
const sup = (n) => String(n).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);

async function getJSON(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
function errorBox(msg, retryId) {
  return `<div class="col-span-full text-center py-12">
    <i class="fas fa-exclamation-triangle text-5xl text-red-400 mb-4"></i>
    <p class="text-slate-300">${esc(msg)}</p>
    <p class="text-slate-500 text-sm mt-2">Please try again later</p>
    ${retryId ? `<button id="${retryId}" class="mt-4 px-4 py-2 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold text-sm">Retry</button>` : ""}
  </div>`;
}

const ACTIVE = ["bg-blue-500/10", "text-blue-400"];
const INACTIVE = ["text-slate-300", "hover:bg-slate-800"];
const sidebar = $("sidebar");
let overlay = null;

function closeSidebar() {
  sidebar.classList.remove("sidebar-open");
  if (overlay) { overlay.remove(); overlay = null; }
}
function openSidebar() {
  sidebar.classList.add("sidebar-open");
  overlay = document.createElement("div");
  overlay.className = "sidebar-overlay";
  overlay.addEventListener("click", closeSidebar);
  document.body.appendChild(overlay);
}
function showSection(name) {
  document.querySelectorAll(".app-section").forEach((s) => s.classList.toggle("hidden", s.dataset.section !== name));
  document.querySelectorAll(".nav-link").forEach((a) => {
    const on = a.dataset.section === name;
    ACTIVE.forEach((c) => a.classList.toggle(c, on));
    INACTIVE.forEach((c) => a.classList.toggle(c, !on));
  });
  window.scrollTo({ top: 0 });
  closeSidebar();
}
document.querySelectorAll(".nav-link").forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); showSection(a.dataset.section); })
);
$("sidebar-toggle").addEventListener("click", () => (sidebar.classList.contains("sidebar-open") ? closeSidebar() : openSidebar()));

const fmtShort = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const fmtLong = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const apodBox = $("apod-image-container");
const apodImg = $("apod-image");
const dateInput = $("apod-date-input");
const dateLabel = dateInput.parentElement.querySelector("span");
let apodHD = null;

function setDateLabel(iso) { dateLabel.textContent = fmtShort(iso); }
function clearApodExtras() { apodBox.querySelectorAll("#apod-video, #apod-error").forEach((n) => n.remove()); }

async function loadAPOD(date) {
  clearApodExtras();
  apodImg.classList.add("hidden");
  $("apod-loading").classList.remove("hidden");
  $("apod-title").textContent = "Loading...";
  $("apod-explanation").textContent = "Loading description...";
  $("apod-date").textContent = "Astronomy Picture of the Day - Loading...";
  try {
    const url = `${APOD_URL}?api_key=${NASA_API_KEY}` + (date ? `&date=${date}` : "");
    const d = await getJSON(url);
    $("apod-loading").classList.add("hidden");
    apodHD = d.hdurl || d.url;
    if (d.media_type === "video") {
      apodImg.classList.add("hidden");
      apodBox.insertAdjacentHTML("afterbegin", `<iframe id="apod-video" class="w-full h-full" src="${esc(d.url)}" allowfullscreen></iframe>`);
    } else {
      apodImg.src = d.url;
      apodImg.alt = d.title;
      apodImg.classList.remove("hidden");
    }
    $("apod-title").textContent = d.title;
    $("apod-explanation").textContent = d.explanation;
    $("apod-date").textContent = "Astronomy Picture of the Day - " + fmtLong(d.date);
    $("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${esc(d.date)}`;
    $("apod-date-info").textContent = d.date;
    $("apod-media-type").textContent = d.media_type === "video" ? "Video" : "Image";
    $("apod-copyright").innerHTML = "&copy; " + esc(d.copyright ? d.copyright.replace(/\s+/g, " ").trim() : "NASA");
    dateInput.value = d.date;
    setDateLabel(d.date);
  } catch (err) {
    $("apod-loading").classList.add("hidden");
    apodBox.insertAdjacentHTML("afterbegin",
      `<div id="apod-error" class="text-center px-6"><i class="fas fa-exclamation-triangle text-5xl text-red-400 mb-4"></i>
       <p class="text-slate-300">Failed to load the image (${esc(err.message)})</p>
       <p class="text-slate-500 text-sm mt-1">Pick another date or try again later</p></div>`);
    $("apod-title").textContent = "Image unavailable";
    $("apod-explanation").textContent = "NASA's service did not return an image for this request.";
    $("apod-date").textContent = "Astronomy Picture of the Day";
  }
}
(function initDate() {
  const today = new Date().toLocaleDateString("en-CA"); 
  dateInput.max = today;
  dateInput.min = "1995-06-16";
  dateInput.value = today;
  setDateLabel(today);
})();
dateInput.addEventListener("change", () => dateInput.value && setDateLabel(dateInput.value));
$("load-date-btn").addEventListener("click", () => dateInput.value && loadAPOD(dateInput.value));
$("today-apod-btn").addEventListener("click", () => loadAPOD());
apodBox.querySelector("button").addEventListener("click", () => apodHD && window.open(apodHD, "_blank", "noopener"));

const STATUS_COLORS = { Go: "#22c55e", TBC: "#eab308", TBD: "#3b82f6", Success: "#10b981", Hold: "#f97316", Failure: "#ef4444" };
const COUNTRIES = { USA: "United States of America", CHN: "China", RUS: "Russia", FRA: "France", GUF: "French Guiana", IND: "India", JPN: "Japan", NZL: "New Zealand", GBR: "United Kingdom", KAZ: "Kazakhstan", IRN: "Iran", PRK: "North Korea", KOR: "South Korea", ISR: "Israel", AUS: "Australia", BRA: "Brazil", NOR: "Norway" };
let launchesData = [];

const lTime = (net) => new Date(net).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
const lDate = (net) => new Date(net).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const lDateLong = (net) => new Date(net).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const statusOf = (l) => l.status?.abbrev || l.status?.name || "TBD";
const badgeStyle = (s) => `background:${STATUS_COLORS[s] || "#64748b"}e6`;
const countryOf = (l) => l.pad?.country?.name || COUNTRIES[l.pad?.location?.country_code] || l.pad?.location?.country_code || "N/A";
const providerOf = (l) => l.launch_service_provider?.name || "Unknown";
const rocketOf = (l) => l.rocket?.configuration?.name || "Unknown";
const placeOf = (l) => l.pad?.location?.name || "Unknown";

function launchCard(l, i) {
  const s = statusOf(l);
  const img = l.image
    ? `<img src="${esc(l.image)}" alt="${esc(l.name)}" class="w-full h-full object-cover" loading="lazy" />`
    : `<i class="fas fa-rocket text-5xl text-slate-700"></i>`;
  return `<div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer" data-launch="${i}">
    <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">${img}
      <div class="absolute top-3 right-3"><span class="px-3 py-1 text-white backdrop-blur-sm rounded-full text-xs font-semibold" style="${badgeStyle(s)}">${esc(s)}</span></div>
    </div>
    <div class="p-5">
      <div class="mb-3">
        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${esc(l.name)}</h4>
        <p class="text-sm text-slate-400 flex items-center gap-2"><i class="fas fa-building text-xs"></i>${esc(providerOf(l))}</p>
      </div>
      <div class="space-y-2 mb-4">
        <div class="flex items-center gap-2 text-sm"><i class="fas fa-calendar text-slate-500 w-4"></i><span class="text-slate-300">${lDate(l.net)}</span></div>
        <div class="flex items-center gap-2 text-sm"><i class="fas fa-clock text-slate-500 w-4"></i><span class="text-slate-300">${lTime(l.net)}</span></div>
        <div class="flex items-center gap-2 text-sm"><i class="fas fa-rocket text-slate-500 w-4"></i><span class="text-slate-300">${esc(rocketOf(l))}</span></div>
        <div class="flex items-center gap-2 text-sm"><i class="fas fa-map-marker-alt text-slate-500 w-4"></i><span class="text-slate-300 line-clamp-1">${esc(placeOf(l))}</span></div>
      </div>
      <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
        <button data-details="${i}" class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</button>
      </div>
    </div></div>`;
}

function featuredLaunch(l) {
  const s = statusOf(l);
  const days = Math.max(0, Math.ceil((new Date(l.net) - Date.now()) / 864e5));
  const desc = l.mission?.description || "No mission description available yet.";
  const img = l.image
    ? `<img src="${esc(l.image)}" alt="${esc(l.name)}" class="w-full h-full object-cover absolute inset-0" />`
    : `<div class="flex items-center justify-center h-full min-h-[400px] bg-slate-800"><i class="fas fa-rocket text-9xl text-slate-700/50"></i></div>`;
  return `<div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
    <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
      <div class="flex flex-col justify-between"><div>
        <div class="flex items-center gap-3 mb-4">
          <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2"><i class="fas fa-star"></i>Featured Launch</span>
          <span class="px-4 py-1.5 rounded-full text-sm font-semibold text-white" style="${badgeStyle(s)}">${esc(s)}</span>
        </div>
        <h3 class="text-3xl font-bold mb-3 leading-tight">${esc(l.name)}</h3>
        <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
          <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${esc(providerOf(l))}</span></div>
          <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${esc(rocketOf(l))}</span></div>
        </div>
        <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
          <i class="fas fa-clock text-2xl text-blue-400"></i>
          <div><p class="text-2xl font-bold text-blue-400">${days}</p><p class="text-xs text-slate-400">Days Until Launch</p></div>
        </div>
        <div class="grid xl:grid-cols-2 gap-4 mb-6">
          <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i>Launch Date</p><p class="font-semibold">${lDateLong(l.net)}</p></div>
          <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i>Launch Time</p><p class="font-semibold">${lTime(l.net)}</p></div>
          <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i>Location</p><p class="font-semibold text-sm">${esc(placeOf(l))}</p></div>
          <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-globe"></i>Country</p><p class="font-semibold">${esc(countryOf(l))}</p></div>
        </div>
        <p class="text-slate-300 leading-relaxed mb-6">${esc(desc)}</p>
      </div>
      <div class="flex flex-col md:flex-row gap-3">
        <button data-details="0" class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2"><i class="fas fa-info-circle"></i>View Full Details</button>
      </div></div>
      <div class="relative"><div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">${img}
        <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div></div></div>
    </div></div>`;
}

function showLaunchModal(l) {
  const old = $("launch-modal"); if (old) old.remove();
  const rows = [["Status", l.status?.name], ["Date", lDateLong(l.net) + " · " + lTime(l.net)], ["Provider", providerOf(l)], ["Rocket", rocketOf(l)], ["Launch site", placeOf(l)], ["Country", countryOf(l)], ["Mission", l.mission?.name], ["Orbit", l.mission?.orbit?.name]]
    .filter((r) => r[1]).map((r) => `<div class="flex justify-between gap-4 py-2 border-b border-slate-700 text-sm"><span class="text-slate-400">${r[0]}</span><span class="font-semibold text-right">${esc(r[1])}</span></div>`).join("");
  const m = document.createElement("div");
  m.id = "launch-modal";
  m.style.cssText = "position:fixed;inset:0;z-index:60;background:#000000b3;display:flex;align-items:center;justify-content:center;padding:16px";
  m.innerHTML = `<div class="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full" style="max-width:560px;max-height:90vh;overflow:auto">
    <div class="flex items-start justify-between gap-4 mb-4"><h3 class="text-xl font-space font-bold">${esc(l.name)}</h3>
    <button id="launch-modal-close" class="w-10 h-10 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors shrink-0"><i class="fas fa-times"></i></button></div>
    ${rows}<p class="text-slate-300 leading-relaxed text-sm mt-4">${esc(l.mission?.description || "No mission description available yet.")}</p></div>`;
  m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("#launch-modal-close")) m.remove(); });
  document.body.appendChild(m);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-details]");
  if (b && launchesData[+b.dataset.details]) showLaunchModal(launchesData[+b.dataset.details]);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("launch-modal")?.remove(); });

async function loadLaunches() {
  $("featured-launch").innerHTML = `<div class="text-center py-12"><i class="fas fa-spinner fa-spin text-4xl text-blue-400 mb-4"></i><p class="text-slate-400">Loading launches...</p></div>`;
  $("launches-grid").innerHTML = "";
  try {
    const d = await getJSON(LAUNCHES_URL);
    launchesData = d.results || [];
    if (!launchesData.length) throw new Error("No upcoming launches");
    $("featured-launch").innerHTML = featuredLaunch(launchesData[0]);
    $("launches-grid").innerHTML = launchesData.slice(1).map((l, i) => launchCard(l, i + 1)).join("");
    $("launches-count").textContent = launchesData.length + " Launches";
    $("launches-count-mobile").textContent = launchesData.length;
  } catch (err) {
    $("featured-launch").innerHTML = errorBox("Failed to load launches (" + err.message + ")", "retry-launches");
    $("retry-launches")?.addEventListener("click", loadLaunches);
  }
}

const AU = 149597870.7, EARTH_MASS = 5.972e24;
const PLANET_INFO = {
  mercury: { color: "#eab308", type: "Terrestrial", desc: "Mercury is the smallest planet in the Solar System and the closest to the Sun. It has almost no atmosphere, so its surface swings from scorching days to freezing nights.", facts: ["Smallest planet in the Solar System", "A year lasts only 88 Earth days", "Surface is covered in impact craters", "Has no moons and almost no atmosphere"] },
  venus: { color: "#f97316", type: "Terrestrial", desc: "Venus is the hottest planet, wrapped in a thick carbon dioxide atmosphere that traps heat. It spins backwards compared with most planets.", facts: ["Hottest planet in the Solar System", "Rotates in the opposite direction to Earth", "A day is longer than its year", "Atmospheric pressure is about 90 times Earth's"] },
  earth: { color: "#3b82f6", type: "Terrestrial", desc: "Earth is the third planet from the Sun and the only astronomical object known to harbor life. About 29% of its surface is land and the remaining 71% is covered with water.", facts: ["Only known planet with liquid water on its surface", "Atmosphere is about 78% nitrogen", "Magnetic field protects from the solar wind", "Formed about 4.54 billion years ago"] },
  mars: { color: "#ef4444", type: "Terrestrial", desc: "Mars is a cold desert world with a thin atmosphere. Its red color comes from iron oxide, and it hosts Olympus Mons, the tallest volcano in the Solar System.", facts: ["Home to Olympus Mons, the tallest volcano known", "Has two small moons: Phobos and Deimos", "A day is about 24.6 hours long", "Evidence shows water once flowed on its surface"] },
  jupiter: { color: "#fb923c", type: "Gas Giant", desc: "Jupiter is the largest planet in the Solar System, a gas giant made mostly of hydrogen and helium. Its Great Red Spot is a storm larger than Earth.", facts: ["More massive than all other planets combined", "The Great Red Spot is a storm lasting centuries", "Has the shortest day of all planets (about 10 hours)", "Has faint rings and many moons"] },
  saturn: { color: "#facc15", type: "Gas Giant", desc: "Saturn is a gas giant famous for its spectacular ring system made of ice and rock. It is the least dense planet and would float in a big enough ocean.", facts: ["Has the most extensive ring system", "Less dense than water", "Its moon Titan has a thick atmosphere", "Winds can exceed 1,000 km/h"] },
  uranus: { color: "#06b6d4", type: "Ice Giant", desc: "Uranus is an ice giant that rotates on its side, with an axial tilt of about 98 degrees. Methane in its atmosphere gives it a pale blue-green color.", facts: ["Rotates on its side", "Coldest planetary atmosphere in the Solar System", "Discovered by William Herschel in 1781", "Has faint rings and 27+ known moons"] },
  neptune: { color: "#2563eb", type: "Ice Giant", desc: "Neptune is the most distant planet from the Sun, a dark, cold and windy ice giant. It was the first planet located through mathematical prediction.", facts: ["Strongest winds of any planet", "Takes about 165 Earth years to orbit the Sun", "Its moon Triton orbits backwards", "Visible only with a telescope"] },
};
let planets = [];
const key = (p) => p.englishName.toLowerCase();
const periodText = (d) => (d == null ? "N/A" : d >= 365 ? num(d / 365.25, 1) + " years" : num(d, 0) + " days");
const mkm = (km) => (km == null ? "N/A" : num(km / 1e6, 1) + "M km");

function renderPlanetCards() {
  $("planets-grid").innerHTML = planets.map((p) => {
    const c = PLANET_INFO[key(p)]?.color || "#3b82f6";
    return `<div class="planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group" data-planet-id="${key(p)}" style="--planet-color:${c}" onmouseover="this.style.borderColor='${c}80'" onmouseout="this.style.borderColor=this.dataset.active?'${c}':'#334155'">
      <div class="relative mb-3 h-24 flex items-center justify-center"><img class="w-20 h-20 object-contain group-hover:scale-110 transition-transform" src="./images/${key(p)}.png" alt="${esc(p.englishName)}" /></div>
      <h4 class="font-semibold text-center text-sm">${esc(p.englishName)}</h4>
      <p class="text-xs text-slate-400 text-center">${num(p.semimajorAxis / AU)} AU</p></div>`;
  }).join("");
  $("planets-grid").querySelectorAll(".planet-card").forEach((card) =>
    card.addEventListener("click", () => selectPlanet(card.dataset.planetId)));
}

function selectPlanet(id) {
  const p = planets.find((x) => key(x) === id);
  if (!p) return;
  const info = PLANET_INFO[id] || {};
  document.querySelectorAll(".planet-card").forEach((c) => {
    const on = c.dataset.planetId === id;
    on ? (c.dataset.active = "1") : delete c.dataset.active;
    c.style.borderColor = on ? info.color || "#3b82f6" : "#334155";
  });
  const set = (i, v) => ($(i).textContent = v);
  $("planet-detail-image").src = `./images/${id}.png`;
  $("planet-detail-image").alt = p.englishName;
  set("planet-detail-name", p.englishName);
  set("planet-detail-description", info.desc || "");
  set("planet-distance", mkm(p.semimajorAxis));
  set("planet-radius", num(p.meanRadius, 1) + " km");
  set("planet-mass", p.mass ? `${num(p.mass.massValue)} × 10${sup(p.mass.massExponent)} kg` : "N/A");
  set("planet-density", num(p.density) + " g/cm³");
  set("planet-orbital-period", num(p.sideralOrbit, 2) + " days");
  set("planet-rotation", p.sideralRotation == null ? "N/A" : num(Math.abs(p.sideralRotation), 2) + " hours");
  set("planet-moons", p.moons ? p.moons.length : 0);
  set("planet-gravity", num(p.gravity) + " m/s²");
  set("planet-discoverer", p.discoveredBy || "Known since antiquity");
  set("planet-discovery-date", p.discoveryDate || "Ancient times");
  set("planet-body-type", p.bodyType || "Planet");
  set("planet-volume", p.vol ? `${num(p.vol.volValue, 5)} × 10${sup(p.vol.volExponent)} km³` : "N/A");
  set("planet-perihelion", mkm(p.perihelion));
  set("planet-aphelion", mkm(p.aphelion));
  set("planet-eccentricity", num(p.eccentricity, 5));
  set("planet-inclination", p.inclination == null ? "N/A" : num(p.inclination, 2) + "°");
  set("planet-axial-tilt", p.axialTilt == null ? "N/A" : num(p.axialTilt, 2) + "°");
  set("planet-temp", p.avgTemp == null ? "N/A" : num(p.avgTemp - 273.15, 0) + "°C");
  set("planet-escape", p.escapeSpeed == null ? "N/A" : num(p.escapeSpeed / 1000) + " km/s");
  $("planet-facts").innerHTML = (info.facts || []).map((f) =>
    `<li class="flex items-start"><i class="fas fa-check text-green-400 mt-1 mr-2"></i><span class="text-slate-300">${esc(f)}</span></li>`).join("");
}

function renderComparison() {
  const td = "px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap";
  $("planet-comparison-tbody").innerHTML = planets.map((p) => {
    const info = PLANET_INFO[key(p)] || { color: "#3b82f6", type: "Planet" };
    const mass = p.mass ? (p.mass.massValue * 10 ** p.mass.massExponent) / EARTH_MASS : null;
    return `<tr class="hover:bg-slate-800/30 transition-colors">
      <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10"><div class="flex items-center space-x-2 md:space-x-3">
        <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color:${info.color}"></div>
        <span class="font-semibold text-sm md:text-base whitespace-nowrap">${esc(p.englishName)}</span></div></td>
      <td class="${td}">${num(p.semimajorAxis / AU)}</td>
      <td class="${td}">${num(p.meanRadius * 2, 0)}</td>
      <td class="${td}">${num(mass, 3)}</td>
      <td class="${td}">${periodText(p.sideralOrbit)}</td>
      <td class="${td}">${p.moons ? p.moons.length : 0}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap"><span class="px-2 py-1 rounded text-xs text-white" style="background-color:${info.color}80">${info.type}</span></td></tr>`;
  }).join("");
}

const P = (englishName, semimajorAxis, meanRadius, massValue, massExponent, density, sideralOrbit, sideralRotation, moonCount, gravity, perihelion, aphelion, eccentricity, inclination, axialTilt, avgTemp, escapeSpeed, volValue, volExponent, discoveredBy = "", discoveryDate = "") => ({
  englishName, semimajorAxis, meanRadius, mass: { massValue, massExponent }, density, sideralOrbit, sideralRotation,
  moons: Array(moonCount).fill({}), gravity, perihelion, aphelion, eccentricity, inclination, axialTilt, avgTemp, escapeSpeed,
  vol: { volValue, volExponent }, discoveredBy, discoveryDate, bodyType: "Planet",
});
const FALLBACK_PLANETS = [
  P("Mercury", 57909050, 2439.7, 3.3011, 23, 5.4291, 87.97, 1407.6, 0, 3.7, 46001200, 69816900, 0.20563, 7.0, 0.03, 440, 4250, 6.083, 10),
  P("Venus", 108208000, 6051.8, 4.8675, 24, 5.243, 224.7, -5832.5, 0, 8.87, 107476000, 108941000, 0.0068, 3.39, 177.4, 737, 10360, 9.2843, 11),
  P("Earth", 149598023, 6371.0084, 5.97237, 24, 5.5136, 365.256, 23.9345, 1, 9.8, 147095000, 152100000, 0.0167, 0, 23.44, 288, 11190, 1.08321, 12),
  P("Mars", 227939366, 3389.5, 6.4171, 23, 3.9341, 686.98, 24.6229, 2, 3.71, 206650000, 249261000, 0.0935, 1.85, 25.19, 210, 5030, 1.6318, 11),
  P("Jupiter", 778547200, 69911, 1.8982, 27, 1.326, 4332.589, 9.925, 115, 24.79, 740595000, 816363000, 0.0489, 1.304, 3.13, 165, 59500, 1.4313, 15),
  P("Saturn", 1433449370, 58232, 5.6834, 26, 0.687, 10759.22, 10.656, 293, 10.44, 1357554000, 1506527000, 0.0565, 2.485, 26.73, 134, 35500, 8.2713, 14),
  P("Uranus", 2876679082, 25362, 8.681, 25, 1.27, 30685.4, -17.24, 29, 8.87, 2732696000, 3001390000, 0.0457, 0.77, 97.77, 76, 21300, 6.833, 13, "William Herschel", "13/03/1781"),
  P("Neptune", 4503443661, 24622, 1.02413, 26, 1.638, 60189, 16.11, 16, 11.15, 4459631496, 4537039826, 0.0113, 1.77, 28.32, 72, 23500, 6.254, 13, "Urbain Le Verrier", "23/09/1846"),
];

async function loadPlanets() {
  $("planets-grid").innerHTML = `<div class="col-span-full text-center py-12"><i class="fas fa-spinner fa-spin text-4xl text-blue-400 mb-4"></i><p class="text-slate-400">Loading planets...</p></div>`;
  $("planets-note")?.remove();
  let list;
  try {
    const d = await getJSON(PLANETS_URL, { headers: { Authorization: "Bearer " + SOLAR_API_KEY } });
    list = d.bodies || [];
  } catch (err) {
    console.warn("Planets API failed, showing saved data:", err.message);
    list = FALLBACK_PLANETS;
    $("planets-grid").insertAdjacentHTML("beforebegin",
      `<p id="planets-note" class="text-xs text-yellow-400 mb-3">Showing saved data (live API unavailable: ${esc(err.message)}). Add a valid SOLAR_API_KEY in index.js.</p>`);
  }
  planets = list.filter((p) => PLANET_INFO[key(p)]).sort((a, b) => a.semimajorAxis - b.semimajorAxis);
  renderPlanetCards();
  renderComparison();
  selectPlanet("earth");
}

loadAPOD();
loadLaunches();
loadPlanets();