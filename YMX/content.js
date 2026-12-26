(() => {
  if (window.__YMX_LOADED__) return;
  window.__YMX_LOADED__ = true;

  const sources = [
    { id: "soundcloud", name: "SoundCloud", url: q => `https://soundcloud.com/search?q=${encodeURIComponent(q)}` },
    { id: "youtube", name: "YouTube", url: q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
    { id: "spotify", name: "Spotify", url: q => `https://open.spotify.com/search/${encodeURIComponent(q)}` },
    { id: "bandcamp", name: "Bandcamp", url: q => `https://bandcamp.com/search?q=${encodeURIComponent(q)}` }
  ];

  const root = document.createElement("div");
  root.id = "ymx-root";
  root.innerHTML = `
    <button id="ymx-launcher" title="Yandex Music Extended">YMX</button>
    <section id="ymx-panel" aria-label="Yandex Music Extended" hidden>
      <header id="ymx-header">
        <div><strong>YMX</strong><span>Multi-source music</span></div>
        <button id="ymx-close" aria-label="Закрыть">×</button>
      </header>
      <div class="ymx-body">
        <label for="ymx-query">Найти отсутствующий трек</label>
        <div class="ymx-search">
          <input id="ymx-query" type="search" placeholder="Название — исполнитель">
          <button id="ymx-search-btn">Искать</button>
        </div>
        <div class="ymx-hint">Поиск откроется в выбранных источниках. Автоматический сбор результатов пока не подключён.</div>
        <div id="ymx-sources"></div>
        <hr>
        <label for="ymx-url">Ссылка на трек для встроенного плеера</label>
        <input id="ymx-url" type="url" placeholder="SoundCloud или Spotify URL">
        <button id="ymx-play-btn" class="ymx-wide">Открыть встроенный плеер</button>
        <div id="ymx-player" hidden></div>
        <div id="ymx-status" role="status"></div>
      </div>
      <footer>YMX 0.1.0 · Яндекс остаётся основным плеером</footer>
    </section>
  `;
  document.documentElement.appendChild(root);

  const $ = id => root.querySelector(`#${id}`);
  const panel = $("ymx-panel");
  const query = $("ymx-query");
  const status = $("ymx-status");
  const player = $("ymx-player");

  $("ymx-launcher").addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) query.focus();
  });
  $("ymx-close").addEventListener("click", () => panel.hidden = true);

  const sourceWrap = $("ymx-sources");
  for (const source of sources) {
    const row = document.createElement("label");
    row.className = "ymx-source";
    row.innerHTML = `<input type="checkbox" checked data-source="${source.id}"><span>${source.name}</span>`;
    sourceWrap.appendChild(row);
  }

  function runSearch() {
    const q = query.value.trim();
    if (!q) {
      status.textContent = "Введи название трека или исполнителя.";
      return;
    }
    const selected = [...root.querySelectorAll("[data-source]:checked")];
    if (!selected.length) {
      status.textContent = "Выбери хотя бы один источник.";
      return;
    }
    const map = new Map(sources.map(s => [s.id, s]));
    selected.forEach((el, i) => {
      const source = map.get(el.dataset.source);
      if (source) setTimeout(() => window.open(source.url(q), "_blank", "noopener"), i * 120);
    });
    status.textContent = `Открыт поиск в ${selected.length} источниках. Выбери трек и вставь его ссылку ниже.`;
  }
  $("ymx-search-btn").addEventListener("click", runSearch);
  query.addEventListener("keydown", e => { if (e.key === "Enter") runSearch(); });

  function spotifyEmbed(url) {
    const match = url.match(/open\.spotify\.com\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
    return match ? `https://open.spotify.com/embed/${match[1]}/${match[2]}` : null;
  }
  function soundcloudEmbed(url) {
    try {
      const u = new URL(url);
      if (!/(^|\.)soundcloud\.com$/.test(u.hostname)) return null;
      return `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.href)}&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true`;
    } catch { return null; }
  }

  $("ymx-play-btn").addEventListener("click", () => {
    const raw = $("ymx-url").value.trim();
    player.replaceChildren();
    player.hidden = true;
    status.textContent = "";
    const sc = soundcloudEmbed(raw);
    const sp = spotifyEmbed(raw);
    let src = null, height = "166";
    if (sc) src = sc;
    else if (sp) { src = sp; height = "352"; }
    else {
      status.textContent = "Поддерживаются ссылки на SoundCloud и Spotify.";
      return;
    }
    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.width = "100%";
    iframe.height = height;
    iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    iframe.title = "YMX embedded music player";
    iframe.style.border = "0";
    iframe.style.borderRadius = "10px";
    player.appendChild(iframe);
    player.hidden = false;
    status.textContent = "Плеер загружен. Воспроизведение зависит от ограничений источника.";
  });

  chrome.storage.local.get(["ymxEnabledSources"], data => {
    if (Array.isArray(data.ymxEnabledSources)) {
      root.querySelectorAll("[data-source]").forEach(el => {
        el.checked = data.ymxEnabledSources.includes(el.dataset.source);
      });
    }
  });
  root.addEventListener("change", e => {
    if (!e.target.matches("[data-source]")) return;
    const enabled = [...root.querySelectorAll("[data-source]:checked")].map(el => el.dataset.source);
    chrome.storage.local.set({ ymxEnabledSources: enabled });
  });
})();