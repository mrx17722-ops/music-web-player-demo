(() => {
  'use strict';

  const AUDIUS_HOSTS = [
    'https://discoveryprovider.audius.co',
    'https://discoveryprovider2.audius.co',
    'https://discoveryprovider3.audius.co',
  ];
  const OPENVERSE_API = 'https://api.openverse.org/v1/audio/';
  const RADIO_HOSTS = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
  ];
  const APP_NAME = 'web_player';
  const FAVORITES_KEY = 'web_player_favorites_v2';
  const USER_TRACKS_KEY = 'web_player_user_tracks_v1';
  const IDB_NAME = 'web_player_offline_db';
  const IDB_STORE = 'audio_blobs';

  const BUILTIN_TRACKS = [
    {
      id: 'local-1',
      title: 'Прыгну со скалы',
      artist: 'Король и Шут',
      src: 'audio/01-prygnu-so-skaly.mp3',
      artwork: null,
      duration: 192,
      source: 'collection',
      isLive: false,
    },
    {
      id: 'local-2',
      title: 'Лесник',
      artist: 'Король и Шут',
      src: 'audio/02-lesnik.mp3',
      artwork: null,
      duration: 187,
      source: 'collection',
      isLive: false,
    },
    {
      id: 'local-3',
      title: 'Кукла колдуна',
      artist: 'Король и Шут',
      src: 'audio/03-kukla-kolduna.mp3',
      artwork: null,
      duration: 204,
      source: 'collection',
      isLive: false,
    },
  ];

  // Единственный HTML-элемент <audio> для стабильного фонового воспроизведения и автоперехода
  const audio = document.getElementById('audio-player');
  const currentTitleEl = document.getElementById('current-title');
  const currentArtistEl = document.getElementById('current-artist');
  const trackCounterEl = document.getElementById('track-counter');
  const sourcePillEl = document.getElementById('track-source-pill');
  const statusEl = document.getElementById('playback-status');
  const coverImageEl = document.getElementById('cover-image');
  const coverSvgEl = document.getElementById('cover-svg');
  const currentFavBtn = document.getElementById('current-fav-btn');

  const progressSlider = document.getElementById('progress-slider');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');

  const prevBtn = document.getElementById('prev-btn');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const playPauseLabel = document.getElementById('play-pause-label');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const nextBtn = document.getElementById('next-btn');

  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabLibraryEl = document.getElementById('tab-library');
  const tabFavoritesEl = document.getElementById('tab-favorites');
  const libraryToolbarEl = document.getElementById('library-toolbar');
  const addLocalBtn = document.getElementById('add-local-btn');
  const localFileInput = document.getElementById('local-file-input');
  const radioChipsEl = document.getElementById('radio-chips');
  const radioChipButtons = Array.from(document.querySelectorAll('.chip-btn'));
  const listMessageEl = document.getElementById('list-message');
  const playlistEl = document.getElementById('playlist');

  let activeTab = 'library';
  let userTracks = loadJsonArray(USER_TRACKS_KEY);
  let searchResults = [];
  let trendingLoaded = false;
  let radioStations = [];
  let activeRadioTag = 'rock';
  let favorites = loadJsonArray(FAVORITES_KEY);
  let cachedIds = new Set();
  let downloadingIds = new Set();

  let playQueue = getLibraryTracks();
  let currentIndex = 0;
  let currentTrack = playQueue[0];
  let activeBlobUrl = null;

  let hasStartedOnce = false;
  let isSeeking = false;
  let lastPositionSync = 0;
  let dbPromise = null;

  function loadJsonArray(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveJsonArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (_) {}
  }

  function getLibraryTracks() {
    return BUILTIN_TRACKS.concat(userTracks);
  }

  // --- IndexedDB для офлайн-кэша избранного и загруженных пользователем MP3 ---
  function openOfflineDB() {
    if (dbPromise) return dbPromise;
    if (!('indexedDB' in window)) return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function idbGetBlob(id) {
    const db = await openOfflineDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbPutBlob(id, blob) {
    const db = await openOfflineDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(blob, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function idbDeleteBlob(id) {
    const db = await openOfflineDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }

  async function idbListKeys() {
    const db = await openOfflineDB();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) {
        resolve([]);
      }
    });
  }

  // --- Добавление собственных MP3 файлов с устройства ---
  async function handleLocalFilesSelected(fileList) {
    if (!fileList || !fileList.length) return;
    for (const file of Array.from(fileList)) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Аудиофайл';
      const id = 'user-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
      const saved = await idbPutBlob(id, file);
      if (saved) {
        cachedIds.add(id);
        userTracks.push({
          id,
          title: cleanName,
          artist: 'Мой файл',
          src: '',
          artwork: null,
          duration: 0,
          source: 'device',
          isLive: false,
        });
      }
    }
    saveJsonArray(USER_TRACKS_KEY, userTracks);
    updateTabCounters();
    renderPlaylist();
  }

  // --- Избранное + офлайн-кэш ---
  function isFavorite(trackId) {
    return favorites.some((t) => t.id === trackId);
  }

  function updateTabCounters() {
    tabLibraryEl.textContent = 'Моя (' + getLibraryTracks().length + ')';
    tabFavoritesEl.textContent = '♥ (' + favorites.length + ')';
  }

  async function cacheTrackOffline(track) {
    if (track.isLive || cachedIds.has(track.id) || downloadingIds.has(track.id)) {
      return;
    }
    downloadingIds.add(track.id);
    renderPlaylist();
    updateTrackDisplay();

    try {
      let response = null;
      try {
        response = await fetch(track.src, { mode: 'cors' });
      } catch (_) {
        response = null;
      }

      if ((!response || !response.ok) && track.source === 'audius' && track.audiusId) {
        response = await fetch('api/audius-stream?id=' + encodeURIComponent(track.audiusId));
      } else if ((!response || !response.ok) && track.source === 'jamendo' && track.jamendoId) {
        response = await fetch('api/audius-stream?jamendo=' + encodeURIComponent(track.jamendoId));
      }

      if (response && response.ok) {
        const blob = await response.blob();
        if (blob && blob.size > 0) {
          const saved = await idbPutBlob(track.id, blob);
          if (saved) {
            cachedIds.add(track.id);
          }
        }
      }
    } catch (_) {
      // Остаётся доступным онлайн
    } finally {
      downloadingIds.delete(track.id);
      renderPlaylist();
      updateTrackDisplay();
    }
  }

  async function toggleFavorite(track) {
    if (!track) return;
    const idx = favorites.findIndex((t) => t.id === track.id);
    if (idx >= 0) {
      favorites.splice(idx, 1);
      saveJsonArray(FAVORITES_KEY, favorites);
      if (track.source !== 'device') {
        cachedIds.delete(track.id);
        downloadingIds.delete(track.id);
        await idbDeleteBlob(track.id);
      }
    } else {
      favorites.unshift({
        id: track.id,
        audiusId: track.audiusId || null,
        jamendoId: track.jamendoId || null,
        title: track.title,
        artist: track.artist,
        src: track.src,
        artwork: track.artwork || null,
        duration: track.duration || 0,
        source: track.source || 'audius',
        isLive: Boolean(track.isLive),
      });
      saveJsonArray(FAVORITES_KEY, favorites);
      if (!track.isLive) {
        cacheTrackOffline(track);
      }
    }
    updateTabCounters();
    renderPlaylist();
    updateTrackDisplay();
  }

  // --- Поиск: Audius + Openverse (Jamendo & CC) одновременно ---
  function mapAudiusItem(item) {
    return {
      id: 'audius-' + item.id,
      audiusId: String(item.id),
      title: item.title || 'Без названия',
      artist: (item.user && item.user.name) || 'Неизвестный исполнитель',
      src:
        AUDIUS_HOSTS[0] +
        '/v1/tracks/' +
        encodeURIComponent(item.id) +
        '/stream?app_name=' +
        encodeURIComponent(APP_NAME),
      artwork: (item.artwork && (item.artwork['480x480'] || item.artwork['150x150'])) || null,
      duration: Number(item.duration) || 0,
      source: 'audius',
      isLive: false,
    };
  }

  async function fetchAudiusSearch(query) {
    for (const host of AUDIUS_HOSTS) {
      try {
        const url =
          host +
          '/v1/tracks/search?query=' +
          encodeURIComponent(query) +
          '&limit=20&app_name=' +
          encodeURIComponent(APP_NAME);
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (json && Array.isArray(json.data)) {
            return json.data.filter((i) => i && i.id && i.is_streamable !== false).map(mapAudiusItem);
          }
        }
      } catch (_) {}
    }
    return [];
  }

  async function fetchAudiusTrending() {
    for (const host of AUDIUS_HOSTS) {
      try {
        const url =
          host + '/v1/tracks/trending?limit=20&app_name=' + encodeURIComponent(APP_NAME);
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (json && Array.isArray(json.data)) {
            return json.data.filter((i) => i && i.id && i.is_streamable !== false).map(mapAudiusItem);
          }
        }
      } catch (_) {}
    }
    return [];
  }

  async function fetchOpenverseMusic(query) {
    try {
      const url =
        OPENVERSE_API +
        '?q=' +
        encodeURIComponent(query) +
        '&category=music&page_size=20';
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      if (!json || !Array.isArray(json.results)) return [];
      return json.results
        .filter((item) => item && item.url && item.url.startsWith('https://'))
        .map((item) => {
          const jamMatch = /[?&]trackid=(\d+)/i.exec(item.url);
          const durationSec = item.duration ? Math.round(Number(item.duration) / 1000) : 0;
          return {
            id: 'ov-' + item.id,
            jamendoId: jamMatch ? jamMatch[1] : null,
            title: item.title || 'Без названия',
            artist: item.creator || 'Неизвестный исполнитель',
            src: item.url,
            artwork: item.thumbnail || null,
            duration: durationSec,
            source: item.source === 'jamendo' ? 'jamendo' : 'openverse',
            isLive: false,
          };
        });
    } catch (_) {
      return [];
    }
  }

  function interleaveLists(listA, listB) {
    const merged = [];
    const maxLen = Math.max(listA.length, listB.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < listA.length) merged.push(listA[i]);
      if (i < listB.length) merged.push(listB[i]);
    }
    return merged;
  }

  async function loadTrendingTracks() {
    if (trendingLoaded && searchResults.length > 0) return;
    showListMessage('Загружаем популярные треки…');
    const [audiusTop, jamendoRock] = await Promise.all([
      fetchAudiusTrending(),
      fetchOpenverseMusic('rock'),
    ]);
    searchResults = interleaveLists(audiusTop, jamendoRock);
    trendingLoaded = true;
    if (searchResults.length === 0) {
      showListMessage('Не удалось загрузить каталог. Введите запрос в поиск выше.');
    } else {
      hideListMessage();
    }
    renderPlaylist();
  }

  async function searchAllCatalogs(query) {
    const trimmed = query.trim();
    if (!trimmed) return;

    if (activeTab === 'radio') {
      await loadRadioStations(trimmed, true);
      return;
    }

    switchTab('search');
    showListMessage('Ищем в Audius и Jamendo…');
    searchBtn.disabled = true;

    const [audiusList, openverseList] = await Promise.all([
      fetchAudiusSearch(trimmed),
      fetchOpenverseMusic(trimmed),
    ]);

    searchBtn.disabled = false;
    searchResults = interleaveLists(audiusList, openverseList);
    trendingLoaded = true;

    if (searchResults.length === 0) {
      showListMessage('По запросу «' + trimmed + '» ничего не найдено.');
    } else {
      hideListMessage();
    }
    renderPlaylist();
  }

  // --- Онлайн-радио (Radio Browser, только HTTPS-потоки) ---
  async function loadRadioStations(term, isNameSearch) {
    showListMessage('Загружаем радиостанции…');
    let stations = null;

    for (const host of RADIO_HOSTS) {
      try {
        const param = isNameSearch
          ? 'name=' + encodeURIComponent(term)
          : 'tag=' + encodeURIComponent(term);
        const url =
          host +
          '/json/stations/search?' +
          param +
          '&limit=25&hidebroken=true&order=clickcount&reverse=true';
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json)) {
            stations = json;
            break;
          }
        }
      } catch (_) {}
    }

    if (!stations) {
      radioStations = [];
      showListMessage('Не удалось загрузить радиостанции. Попробуйте позже.');
      renderPlaylist();
      return;
    }

    radioStations = stations
      .filter((s) => s && s.url_resolved && s.url_resolved.startsWith('https://'))
      .slice(0, 18)
      .map((s) => ({
        id: 'radio-' + s.stationuuid,
        title: (s.name || 'Радиостанция').trim(),
        artist: [s.country, s.bitrate ? s.bitrate + ' кбит/с' : ''].filter(Boolean).join(' • ') || 'Прямой эфир',
        src: s.url_resolved,
        artwork: s.favicon && s.favicon.startsWith('https://') ? s.favicon : null,
        duration: 0,
        source: 'radio',
        isLive: true,
      }));

    if (radioStations.length === 0) {
      showListMessage('HTTPS-радиостанции по этому запросу не найдены.');
    } else {
      hideListMessage();
    }
    renderPlaylist();
  }

  // --- Утилиты и интерфейс ---
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
  }

  function updateSliderVisual(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    progressSlider.style.setProperty('--progress', clamped + '%');
  }

  function setStatusText(text, isPlaying) {
    statusEl.textContent = text;
    statusEl.classList.toggle('is-playing', Boolean(isPlaying));
  }

  function updatePlayPauseUI(isPlaying) {
    playIcon.classList.toggle('hidden', isPlaying);
    pauseIcon.classList.toggle('hidden', !isPlaying);
    const label = isPlaying ? 'Пауза' : 'Воспроизвести';
    playPauseLabel.textContent = label;
    playPauseBtn.setAttribute('aria-label', label);
    playPauseBtn.setAttribute('title', label);
  }

  function showListMessage(text) {
    listMessageEl.textContent = text;
    listMessageEl.classList.remove('hidden');
  }

  function hideListMessage() {
    listMessageEl.classList.add('hidden');
  }

  function getVisibleTracks() {
    if (activeTab === 'library') return getLibraryTracks();
    if (activeTab === 'search') return searchResults;
    if (activeTab === 'radio') return radioStations;
    return favorites;
  }

  function getSourceLabel(track) {
    if (track.isLive) return 'Эфир';
    if (track.source === 'audius') return 'Audius';
    if (track.source === 'jamendo') return 'Jamendo';
    if (track.source === 'openverse') return 'Каталог';
    if (track.source === 'device') return 'Мой файл';
    return 'Коллекция';
  }

  function switchTab(tabName) {
    activeTab = tabName;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    libraryToolbarEl.classList.toggle('hidden', tabName !== 'library');
    radioChipsEl.classList.toggle('hidden', tabName !== 'radio');

    if (tabName === 'search') {
      if (!trendingLoaded && searchResults.length === 0) {
        loadTrendingTracks();
      } else if (searchResults.length === 0) {
        showListMessage('Введите название песни или исполнителя в строке поиска выше.');
      } else {
        hideListMessage();
      }
    } else if (tabName === 'radio') {
      if (radioStations.length === 0) {
        loadRadioStations(activeRadioTag, false);
      } else {
        hideListMessage();
      }
    } else if (tabName === 'favorites' && favorites.length === 0) {
      showListMessage('В избранном пока пусто. Нажмите на ♥ у любого трека — он сохранится для офлайн-прослушивания.');
    } else {
      hideListMessage();
    }

    renderPlaylist();
  }

  function renderPlaylist() {
    const list = getVisibleTracks();
    playlistEl.innerHTML = '';
    const isPlaying = !audio.paused && !audio.ended;

    list.forEach((track, idx) => {
      const li = document.createElement('li');
      const isCurrent = currentTrack && currentTrack.id === track.id;
      li.className = 'playlist-row' + (isCurrent ? ' is-active' : '');

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'playlist-play-btn';
      playBtn.setAttribute('aria-current', isCurrent ? 'true' : 'false');

      const numSpan = document.createElement('span');
      numSpan.className = 'track-num';
      numSpan.textContent = String(idx + 1) + '.';

      const infoSpan = document.createElement('span');
      infoSpan.className = 'track-row-info';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'track-row-title';
      titleSpan.textContent = track.title;

      const subSpan = document.createElement('span');
      subSpan.className = 'track-row-sub';

      const artistSpan = document.createElement('span');
      artistSpan.className = 'track-row-artist';
      artistSpan.textContent =
        track.artist + (!track.isLive && track.duration ? ' • ' + formatTime(track.duration) : '');
      subSpan.appendChild(artistSpan);

      if (track.isLive) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-live';
        badge.textContent = 'Эфир';
        subSpan.appendChild(badge);
      } else if (downloadingIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-loading';
        badge.textContent = 'Скачивание…';
        subSpan.appendChild(badge);
      } else if (cachedIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-saved';
        badge.textContent = 'Офлайн ✓';
        subSpan.appendChild(badge);
      } else if (track.source === 'audius' || track.source === 'jamendo') {
        const badge = document.createElement('span');
        badge.className = 'cache-badge';
        badge.textContent = getSourceLabel(track);
        subSpan.appendChild(badge);
      }

      infoSpan.appendChild(titleSpan);
      infoSpan.appendChild(subSpan);

      playBtn.appendChild(numSpan);
      playBtn.appendChild(infoSpan);

      if (isCurrent && isPlaying) {
        const eq = document.createElement('span');
        eq.className = 'eq-bars';
        eq.setAttribute('aria-hidden', 'true');
        eq.innerHTML = '<i></i><i></i><i></i><i></i>';
        playBtn.appendChild(eq);
      }

      playBtn.addEventListener('click', () => {
        playFromList(list, idx);
      });

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      const fav = isFavorite(track.id);
      favBtn.className = 'playlist-fav-btn' + (fav ? ' is-fav' : '');
      favBtn.setAttribute('aria-label', fav ? 'Убрать из избранного' : 'Добавить в избранное');
      favBtn.setAttribute('title', fav ? 'Убрать из избранного' : 'В избранное');
      favBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>' +
        '</svg>';
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(track);
      });

      li.appendChild(playBtn);
      li.appendChild(favBtn);
      playlistEl.appendChild(li);
    });
  }

  function updateTrackDisplay() {
    if (!currentTrack) return;
    currentTitleEl.textContent = currentTrack.title;
    currentArtistEl.textContent = currentTrack.artist;
    trackCounterEl.textContent = 'Трек ' + (currentIndex + 1) + ' из ' + playQueue.length;
    document.title = currentTrack.title + ' — Веб-плеер';

    if (currentTrack.artwork) {
      coverImageEl.src = currentTrack.artwork;
      coverImageEl.classList.remove('hidden');
      coverSvgEl.classList.add('hidden');
    } else {
      coverImageEl.classList.add('hidden');
      coverSvgEl.classList.remove('hidden');
    }

    const fav = isFavorite(currentTrack.id);
    currentFavBtn.classList.toggle('is-fav', fav);
    currentFavBtn.setAttribute('aria-label', fav ? 'Убрать из избранного' : 'Добавить в избранное');

    progressSlider.disabled = Boolean(currentTrack.isLive);
    if (currentTrack.isLive) {
      totalTimeEl.textContent = 'Эфир';
      updateSliderVisual(100);
    }

    if (downloadingIds.has(currentTrack.id)) {
      sourcePillEl.textContent = 'Скачивание…';
      sourcePillEl.classList.remove('is-offline');
    } else if (cachedIds.has(currentTrack.id)) {
      sourcePillEl.textContent = 'Офлайн ✓';
      sourcePillEl.classList.add('is-offline');
    } else {
      sourcePillEl.textContent = getSourceLabel(currentTrack);
      sourcePillEl.classList.remove('is-offline');
    }

    updateMediaSessionMetadata();
  }

  function getAbsoluteUrl(relativePath) {
    try {
      return new URL(relativePath, window.location.href).href;
    } catch (_) {
      return relativePath;
    }
  }

  function updateMediaSessionMetadata() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined' || !currentTrack) {
      return;
    }
    const artworkList = currentTrack.artwork
      ? [{ src: currentTrack.artwork, sizes: '480x480', type: 'image/jpeg' }]
      : [
          { src: getAbsoluteUrl('icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: getAbsoluteUrl('icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
        ];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: getSourceLabel(currentTrack),
        artwork: artworkList,
      });
    } catch (_) {}
  }

  function updateMediaSessionPlaybackState(state) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch (_) {}
  }

  function updateMediaSessionPosition(force) {
    if (
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function' ||
      (currentTrack && currentTrack.isLive)
    ) {
      return;
    }
    const now = Date.now();
    if (!force && now - lastPositionSync < 1000) return;
    const duration = audio.duration;
    const position = audio.currentTime;
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) return;
    lastPositionSync = now;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(Math.max(0, position), duration),
      });
    } catch (_) {}
  }

  function revokeActiveBlob() {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
  }

  function setAudioSourceSync(track, shouldPlay) {
    revokeActiveBlob();
    audio.src = track.src;
    progressSlider.value = '0';
    updateSliderVisual(track.isLive ? 100 : 0);
    currentTimeEl.textContent = '0:00';
    totalTimeEl.textContent = track.isLive ? 'Эфир' : track.duration ? formatTime(track.duration) : '0:00';
    updateTrackDisplay();
    renderPlaylist();

    if (shouldPlay) {
      startPlayback();
    } else {
      audio.load();
    }
  }

  async function loadTrack(index, shouldPlay) {
    if (!playQueue.length) return;
    currentIndex = (index + playQueue.length) % playQueue.length;
    currentTrack = playQueue[currentIndex];

    if (!currentTrack.isLive && cachedIds.has(currentTrack.id)) {
      const blob = await idbGetBlob(currentTrack.id);
      if (blob) {
        revokeActiveBlob();
        activeBlobUrl = URL.createObjectURL(blob);
        audio.src = activeBlobUrl;
        progressSlider.value = '0';
        updateSliderVisual(0);
        currentTimeEl.textContent = '0:00';
        totalTimeEl.textContent = currentTrack.duration ? formatTime(currentTrack.duration) : '0:00';
        updateTrackDisplay();
        renderPlaylist();
        if (shouldPlay) {
          startPlayback();
        } else {
          audio.load();
        }
        return;
      }
    }

    setAudioSourceSync(currentTrack, shouldPlay);
  }

  function startPlayback() {
    hasStartedOnce = true;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
        setStatusText('Нажмите «Воспроизвести»', false);
        updatePlayPauseUI(false);
        updateMediaSessionPlaybackState('paused');
        renderPlaylist();
      });
    }
  }

  function playFromList(list, index) {
    if (!list || !list.length) return;
    playQueue = list.slice();
    const target = playQueue[index];
    hasStartedOnce = true;

    if (currentTrack && target && currentTrack.id === target.id && audio.src) {
      if (audio.paused) {
        startPlayback();
      } else if (!target.isLive) {
        audio.currentTime = 0;
      }
      return;
    }
    loadTrack(index, true);
  }

  function playPrevious() {
    if (!playQueue.length) return;
    const prevIndex = (currentIndex - 1 + playQueue.length) % playQueue.length;
    loadTrack(prevIndex, hasStartedOnce || !audio.paused);
  }

  function playNext(forcePlay) {
    if (!playQueue.length) return;
    const nextIndex = (currentIndex + 1) % playQueue.length;
    loadTrack(nextIndex, Boolean(forcePlay || hasStartedOnce || !audio.paused));
  }

  function togglePlayPause() {
    if (!audio.src) {
      loadTrack(currentIndex, true);
      return;
    }
    if (audio.paused || audio.ended) {
      startPlayback();
    } else {
      audio.pause();
    }
  }

  // --- События UI ---
  playPauseBtn.addEventListener('click', togglePlayPause);
  prevBtn.addEventListener('click', () => {
    hasStartedOnce = true;
    playPrevious();
  });
  nextBtn.addEventListener('click', () => {
    hasStartedOnce = true;
    playNext(true);
  });
  currentFavBtn.addEventListener('click', () => {
    toggleFavorite(currentTrack);
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    searchAllCatalogs(searchInput.value);
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  addLocalBtn.addEventListener('click', () => {
    localFileInput.click();
  });

  localFileInput.addEventListener('change', () => {
    handleLocalFilesSelected(localFileInput.files);
    localFileInput.value = '';
  });

  radioChipButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRadioTag = btn.dataset.radioTag;
      radioChipButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      loadRadioStations(activeRadioTag, false);
    });
  });

  // Если внешняя обложка не загрузилась — возвращаем векторную обложку
  coverImageEl.addEventListener('error', () => {
    coverImageEl.classList.add('hidden');
    coverSvgEl.classList.remove('hidden');
  });

  // Перемотка полосой прогресса
  progressSlider.addEventListener('input', () => {
    if (currentTrack && currentTrack.isLive) return;
    isSeeking = true;
    const pct = Number(progressSlider.value);
    updateSliderVisual(pct);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      currentTimeEl.textContent = formatTime((pct / 100) * audio.duration);
    }
  });

  function commitSeek() {
    if (!isSeeking) return;
    isSeeking = false;
    if (currentTrack && currentTrack.isLive) return;
    const pct = Number(progressSlider.value);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (pct / 100) * audio.duration;
      updateMediaSessionPosition(true);
    }
  }

  progressSlider.addEventListener('change', commitSeek);
  progressSlider.addEventListener('pointerup', commitSeek);
  progressSlider.addEventListener('touchend', commitSeek);

  // --- События единственного элемента <audio> ---
  audio.addEventListener('loadedmetadata', () => {
    if (!currentTrack || !currentTrack.isLive) {
      totalTimeEl.textContent = formatTime(audio.duration);
      updateMediaSessionPosition(true);
    }
  });

  audio.addEventListener('durationchange', () => {
    if (!currentTrack || !currentTrack.isLive) {
      totalTimeEl.textContent = formatTime(audio.duration);
      updateMediaSessionPosition(true);
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (isSeeking) return;
    const current = audio.currentTime;
    currentTimeEl.textContent = formatTime(current);
    if (currentTrack && currentTrack.isLive) return;
    const duration = audio.duration;
    if (Number.isFinite(duration) && duration > 0) {
      const pct = (current / duration) * 100;
      progressSlider.value = String(pct);
      updateSliderVisual(pct);
    }
    updateMediaSessionPosition(false);
  });

  audio.addEventListener('play', () => {
    hasStartedOnce = true;
    setStatusText(currentTrack && currentTrack.isLive ? 'В эфире' : 'Играет', true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionMetadata();
    updateMediaSessionPosition(true);
    renderPlaylist();
  });

  audio.addEventListener('pause', () => {
    if (!audio.ended) {
      setStatusText('Пауза', false);
      updatePlayPauseUI(false);
      updateMediaSessionPlaybackState('paused');
      updateMediaSessionPosition(true);
      renderPlaylist();
    }
  });

  audio.addEventListener('waiting', () => {
    setStatusText('Загрузка…', false);
  });

  audio.addEventListener('playing', () => {
    setStatusText(currentTrack && currentTrack.isLive ? 'В эфире' : 'Играет', true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('seeked', () => {
    updateMediaSessionPosition(true);
  });

  // Автопереход к следующему треку синхронно на том же <audio> элементе
  audio.addEventListener('ended', () => {
    if (!hasStartedOnce) return;
    if (currentIndex < playQueue.length - 1) {
      currentIndex += 1;
      currentTrack = playQueue[currentIndex];
      setAudioSourceSync(currentTrack, true);
    } else {
      setStatusText('Завершено', false);
      updatePlayPauseUI(false);
      updateMediaSessionPlaybackState('paused');
      renderPlaylist();
    }
  });

  audio.addEventListener('error', () => {
    setStatusText('Ошибка потока', false);
    updatePlayPauseUI(false);
    updateMediaSessionPlaybackState('paused');
  });

  // Media Session API
  function setupMediaSessionHandlers() {
    if (!('mediaSession' in navigator)) return;
    const actions = [
      ['play', () => startPlayback()],
      ['pause', () => audio.pause()],
      ['previoustrack', () => {
        hasStartedOnce = true;
        playPrevious();
      }],
      ['nexttrack', () => {
        hasStartedOnce = true;
        playNext(true);
      }],
      ['seekto', (details) => {
        if (!details || typeof details.seekTime !== 'number' || (currentTrack && currentTrack.isLive)) return;
        if (details.fastSeek && typeof audio.fastSeek === 'function') {
          audio.fastSeek(details.seekTime);
        } else {
          audio.currentTime = details.seekTime;
        }
        updateMediaSessionPosition(true);
      }],
      ['seekbackward', (details) => {
        if (currentTrack && currentTrack.isLive) return;
        const offset = (details && details.seekOffset) || 10;
        audio.currentTime = Math.max(0, audio.currentTime - offset);
        updateMediaSessionPosition(true);
      }],
      ['seekforward', (details) => {
        if (currentTrack && currentTrack.isLive) return;
        const offset = (details && details.seekOffset) || 10;
        const max = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + offset;
        audio.currentTime = Math.min(max, audio.currentTime + offset);
        updateMediaSessionPosition(true);
      }],
    ];

    for (const [action, handler] of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (_) {}
    }
  }

  // Регистрация Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  // Инициализация
  async function init() {
    setupMediaSessionHandlers();
    const keys = await idbListKeys();
    cachedIds = new Set(keys);
    updateTabCounters();
    playQueue = getLibraryTracks();
    loadTrack(0, false);
  }

  init();
})();
