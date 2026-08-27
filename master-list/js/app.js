// ==================== CONFIG ====================
// Change these to your own long codes any time. Keep them long — short codes get guessed.
const ACCESS_CODES = {
  user: "ML-6PNLE-9N9TP-AAYJI-YNMXQ",
  admin: "ML-ADMIN-TSXXR-ZXVRX-120HE-C5A7S",
};

const VIDEOS_KEY = "masterlist_videos";
const REQUESTS_KEY = "masterlist_requests";

// ==================== STATE ====================
let role = null; // 'user' | 'admin' | null
let videos = [];
let requests = [];
let currentQuery = "";
let uploadType = "movie";

// ==================== HELPERS ====================
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function displayTitle(v) {
  if (v.type === "movie") return v.title;
  const s = String(v.season).padStart(2, "0");
  const e = String(v.episode).padStart(2, "0");
  return `${v.show} — S${s}E${e}${v.title ? `: ${v.title}` : ""}`;
}

function looksLikeVideoFile(url) {
  return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url || "");
}

function loadVideos() {
  try {
    const raw = localStorage.getItem(VIDEOS_KEY);
    videos = raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to load videos:", err);
    videos = [];
  }
}

function saveVideos() {
  try {
    localStorage.setItem(VIDEOS_KEY, JSON.stringify(videos));
  } catch (err) {
    console.error("Failed to save videos:", err);
  }
}

function loadRequests() {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    requests = raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to load requests:", err);
    requests = [];
  }
}

function saveRequests() {
  try {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  } catch (err) {
    console.error("Failed to save requests:", err);
  }
}

function flashSaving() {
  const el = document.getElementById("saving-indicator");
  if (!el) return;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 500);
}

// ==================== DOM REFS ====================
const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const loginForm = document.getElementById("login-form");
const codeInput = document.getElementById("code-input");
const loginError = document.getElementById("login-error");

const searchInput = document.getElementById("search-input");
const adminTabs = document.getElementById("admin-tabs");
const roleBadge = document.getElementById("role-badge");
const logoutBtn = document.getElementById("logout-btn");

const browseView = document.getElementById("browse-view");
const manageView = document.getElementById("manage-view");

const idleState = document.getElementById("idle-state");
const loadingState = document.getElementById("loading-state");
const resultsState = document.getElementById("results-state");
const resultsCount = document.getElementById("results-count");
const resultsList = document.getElementById("results-list");
const noResultsState = document.getElementById("no-results-state");
const noResultsQuery = document.getElementById("no-results-query");
const requestSentEl = document.getElementById("request-sent");
const requestForm = document.getElementById("request-form");
const requestQueryDisplay = document.getElementById("request-query-display");
const requestNote = document.getElementById("request-note");

const addTitleBtn = document.getElementById("add-title-btn");
const uploadForm = document.getElementById("upload-form");
const uploadTypeTabs = document.getElementById("upload-type-tabs");
const movieFields = document.getElementById("movie-fields");
const episodeFields = document.getElementById("episode-fields");
const libraryList = document.getElementById("library-list");
const requestsList = document.getElementById("requests-list");

const playerModal = document.getElementById("player-modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

// ==================== LOGIN ====================
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const code = codeInput.value.trim();
  if (code === ACCESS_CODES.admin) {
    role = "admin";
    enterApp();
  } else if (code === ACCESS_CODES.user) {
    role = "user";
    enterApp();
  } else {
    loginError.textContent = "That code isn't in the system.";
    loginError.classList.remove("hidden");
  }
});

function enterApp() {
  loginScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");

  loadVideos();
  loadRequests();

  if (role === "admin") {
    adminTabs.classList.remove("hidden");
    roleBadge.textContent = "🛡 Admin";
    roleBadge.classList.add("admin");
  } else {
    adminTabs.classList.add("hidden");
    roleBadge.textContent = "👤 Guest";
    roleBadge.classList.remove("admin");
    manageView.classList.add("hidden");
    browseView.classList.remove("hidden");
  }

  renderBrowse();
  renderManage();
}

logoutBtn.addEventListener("click", () => {
  role = null;
  currentQuery = "";
  searchInput.value = "";
  codeInput.value = "";
  loginError.classList.add("hidden");
  appScreen.classList.add("hidden");
  loginScreen.classList.remove("hidden");
  setActiveTab("browse");
});

// ==================== TABS (browse / manage) ====================
adminTabs.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  setActiveTab(btn.dataset.view);
});

function setActiveTab(view) {
  [...adminTabs.querySelectorAll(".tab-btn")].forEach((b) =>
    b.classList.toggle("active", b.dataset.view === view)
  );
  browseView.classList.toggle("hidden", view !== "browse");
  manageView.classList.toggle("hidden", view !== "manage");
}

// ==================== SEARCH ====================
searchInput.addEventListener("input", () => {
  currentQuery = searchInput.value.trim();
  requestSentEl.classList.add("hidden");
  renderBrowse();
});

function matchVideos(q) {
  const lower = q.toLowerCase();
  return videos.filter((v) => {
    const haystack =
      v.type === "movie"
        ? v.title
        : `${v.show} ${v.title || ""} s${v.season}e${v.episode}`;
    return haystack.toLowerCase().includes(lower);
  });
}

function renderBrowse() {
  idleState.classList.add("hidden");
  loadingState.classList.add("hidden");
  resultsState.classList.add("hidden");
  noResultsState.classList.add("hidden");

  if (!currentQuery) {
    idleState.classList.remove("hidden");
    return;
  }

  const results = matchVideos(currentQuery);

  if (results.length === 0) {
    noResultsQuery.textContent = currentQuery;
    requestQueryDisplay.value = currentQuery;
    noResultsState.classList.remove("hidden");
    return;
  }

  resultsCount.textContent = `${results.length} match${results.length !== 1 ? "es" : ""}`;
  resultsList.innerHTML = "";
  results.forEach((v) => {
    const card = document.createElement("button");
    card.className = "result-card";
    card.innerHTML = `
      <div class="result-icon">${v.type === "movie" ? "🎞" : "📺"}</div>
      <div class="result-info">
        <div class="result-title">${escapeHtml(displayTitle(v))}</div>
        <div class="result-type">${v.type === "movie" ? "Movie" : "Episode"}</div>
      </div>
      <div class="result-play">▶</div>
    `;
    card.addEventListener("click", () => openPlayer(v));
    resultsList.appendChild(card);
  });
  resultsState.classList.remove("hidden");
}

// ==================== REQUEST FORM ====================
requestForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!currentQuery) return;
  requests.unshift({
    id: uid(),
    query: currentQuery,
    note: requestNote.value.trim(),
    requestedAt: new Date().toISOString(),
    status: "pending",
  });
  saveRequests();
  requestNote.value = "";
  requestSentEl.classList.remove("hidden");
  requestForm.classList.add("hidden");
  setTimeout(() => {
    requestSentEl.classList.add("hidden");
    requestForm.classList.remove("hidden");
  }, 3000);
  if (role === "admin") renderManage();
});

// ==================== ADMIN: UPLOAD ====================
addTitleBtn.addEventListener("click", () => {
  uploadForm.classList.toggle("hidden");
});

uploadTypeTabs.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  uploadType = btn.dataset.type;
  [...uploadTypeTabs.querySelectorAll(".tab-btn")].forEach((b) =>
    b.classList.toggle("active", b.dataset.type === uploadType)
  );
  movieFields.classList.toggle("hidden", uploadType !== "movie");
  episodeFields.classList.toggle("hidden", uploadType !== "episode");
});

uploadForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const url = document.getElementById("f-url").value.trim();
  if (!url) return;

  let entry;
  if (uploadType === "movie") {
    const title = document.getElementById("f-title").value.trim();
    if (!title) return;
    entry = {
      id: uid(),
      type: "movie",
      title,
      url,
      thumbnail: document.getElementById("f-thumb").value.trim(),
      addedAt: new Date().toISOString(),
    };
  } else {
    const show = document.getElementById("f-show").value.trim();
    if (!show) return;
    entry = {
      id: uid(),
      type: "episode",
      show,
      season: Number(document.getElementById("f-season").value) || 1,
      episode: Number(document.getElementById("f-episode").value) || 1,
      title: document.getElementById("f-ep-title").value.trim(),
      url,
      thumbnail: document.getElementById("f-thumb").value.trim(),
      addedAt: new Date().toISOString(),
    };
  }

  videos.unshift(entry);
  saveVideos();
  flashSaving();

  uploadForm.reset();
  uploadForm.classList.add("hidden");
  renderManage();
  renderBrowse();
});

// ==================== ADMIN: MANAGE LISTS ====================
function renderManage() {
  // library
  if (videos.length === 0) {
    libraryList.innerHTML = `<p class="empty-note">Nothing uploaded yet.</p>`;
  } else {
    libraryList.innerHTML = "";
    videos.forEach((v) => {
      const row = document.createElement("div");
      row.className = "library-row";
      row.innerHTML = `
        <span class="row-icon">${v.type === "movie" ? "🎞" : "📺"}</span>
        <span class="row-title">${escapeHtml(displayTitle(v))}</span>
        <button title="Remove" data-id="${v.id}">🗑</button>
      `;
      row.querySelector("button").addEventListener("click", () => {
        videos = videos.filter((x) => x.id !== v.id);
        saveVideos();
        flashSaving();
        renderManage();
        renderBrowse();
      });
      libraryList.appendChild(row);
    });
  }

  // requests
  if (requests.length === 0) {
    requestsList.innerHTML = `<p class="empty-note">No requests logged.</p>`;
  } else {
    requestsList.innerHTML = "";
    requests.forEach((r) => {
      const row = document.createElement("div");
      row.className = "library-row" + (r.status === "fulfilled" ? " fulfilled" : "");
      row.innerHTML = `
        <div class="row-title">
          <div class="${r.status === "fulfilled" ? "strike" : ""}">${escapeHtml(r.query)}</div>
          ${r.note ? `<div style="font-size:12px;color:var(--muted);">${escapeHtml(r.note)}</div>` : ""}
        </div>
        <button title="Toggle status" data-action="toggle">${r.status === "fulfilled" ? "✓" : "○"}</button>
        <button title="Delete" data-action="delete">🗑</button>
      `;
      row.querySelector('[data-action="toggle"]').addEventListener("click", () => {
        r.status = r.status === "pending" ? "fulfilled" : "pending";
        saveRequests();
        flashSaving();
        renderManage();
      });
      row.querySelector('[data-action="delete"]').addEventListener("click", () => {
        requests = requests.filter((x) => x.id !== r.id);
        saveRequests();
        flashSaving();
        renderManage();
      });
      requestsList.appendChild(row);
    });
  }
}

// ==================== PLAYER MODAL ====================
function openPlayer(video) {
  modalTitle.textContent = displayTitle(video);
  modalBody.innerHTML = "";

  if (looksLikeVideoFile(video.url)) {
    const vid = document.createElement("video");
    vid.src = video.url;
    vid.controls = true;
    vid.autoplay = true;
    modalBody.appendChild(vid);
  } else {
    const link = document.createElement("a");
    link.href = video.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Open source";
    modalBody.appendChild(link);
  }

  playerModal.classList.remove("hidden");
}

modalClose.addEventListener("click", closePlayer);
playerModal.addEventListener("click", (e) => {
  if (e.target === playerModal) closePlayer();
});

function closePlayer() {
  playerModal.classList.add("hidden");
  modalBody.innerHTML = "";
}

// ==================== UTIL ====================
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}
