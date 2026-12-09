(() => {
  'use strict';

  const AUDIUS_HOSTS = [
    'https://discoveryprovider.audius.co',
    'https://discoveryprovider2.audius.co',
    'https://discoveryprovider3.audius.co',
  ];
  const APP_NAME = 'web_player_demo';
  const FAVORITES_KEY = 'web_player_favorites_v1';
  const IDB_NAME = 'web_player_offline_db';
  const IDB_STORE = 'audio_blobs';

  const DEMO_TRACKS = [
    {
      id: 'demo-1',
      title: 'Прыгну со скалы',
      artist: 'Король и Шут',
      src: 'audio/01-prygnu-so-skaly.mp3',
      artwork: null,
      duration: 192,
      source: 'demo',
    },
    {
      id: 'demo-2',
      title: 'Лесник',
      artist: 'Король и Шут',
      src: 'audio/02-lesnik.mp3',
      artwork: null,
      duration: 187,
      source: 'demo',
    },
    {
      id: 'demo-3',
      title: 'Кукла колдуна',
      artist: 'Король и Шут',
      src: 'audio/03-kukla-kolduna.mp3',
      artwork: null,
      duration: 204,
      source: 'demo',
    },
  ];

  // Единственный HTML-элемент <audio> для стабильного автоперехода при заблокированном экране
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
  const tabFavoritesEl = document.getElementById('tab-favorites');
  const listMessageEl = document.getElementById('list-message');
  const playlistEl = document.getElementById('playlist');

  let activeTab = 'demo';
  let searchResults = [];
  let favorites = loadFavoritesMeta();
  let cachedIds = new Set();
  let downloadingIds = new Set();

  // Текущая очередь воспроизведения и индекс
  let playQueue = DEMO_TRACKS.slice();
  let currentIndex = 0;
  let currentTrack = playQueue[0];
  let activeBlobUrl = null;

  let hasStartedOnce = false;
  let isSeeking = false;
  let lastPositionSync = 0;
  let dbPromise = null;

  // --- IndexedDB для офлайн-хранения избранных треков ---
  function openOfflineDB() {
    if (dbPromise) {
      return dbPromise;
    }
    if (!('indexedDB' in window)) {
      return Promise.resolve(null);
    }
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

  // --- Избранное (метаданные в localStorage + аудиофайл в IndexedDB) ---
  function loadFavoritesMeta() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveFavoritesMeta() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch (_) {
      // Игнорируем переполнение localStorage
    }
    updateFavoritesTabLabel();
  }

  function isFavorite(trackId) {
    return favorites.some((t) => t.id === trackId);
  }

  function updateFavoritesTabLabel() {
    tabFavoritesEl.textContent = 'Избранное (' + favorites.length + ')';
  }

  async function cacheTrackOffline(track) {
    if (cachedIds.has(track.id) || downloadingIds.has(track.id)) {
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

      // Если прямой CORS-запрос к узлу Audius не прошёл, пробуем наш fallback-эндпоинт для Audius
      if ((!response || !response.ok) && track.source === 'audius' && track.audiusId) {
        response = await fetch('api/audius-stream?id=' + encodeURIComponent(track.audiusId));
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
      // Если нет сети или ошибка загрузки — остаётся в Избранном как онлайн-трек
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
      saveFavoritesMeta();
      cachedIds.delete(track.id);
      downloadingIds.delete(track.id);
      await idbDeleteBlob(track.id);
    } else {
      favorites.unshift({
        id: track.id,
        audiusId: track.audiusId || null,
        title: track.title,
        artist: track.artist,
        src: track.src,
        artwork: track.artwork || null,
        duration: track.duration || 0,
        source: track.source || 'audius',
      });
      saveFavoritesMeta();
      cacheTrackOffline(track);
    }
    renderPlaylist();
    updateTrackDisplay();
  }

  // --- Поиск через легальный открытый Audius API ---
  async function searchAudius(query) {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    switchTab('search');
    showListMessage('Ищем треки в каталоге Audius…');
    searchBtn.disabled = true;

    let data = null;
    for (const host of AUDIUS_HOSTS) {
      try {
        const url =
          host +
          '/v1/tracks/search?query=' +
          encodeURIComponent(trimmed) +
          '&limit=15&app_name=' +
          encodeURIComponent(APP_NAME);
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (json && Array.isArray(json.data)) {
            data = json.data;
            break;
          }
        }
      } catch (_) {
        // Пробуем следующий узел Audius
      }
    }

    searchBtn.disabled = false;

    if (!data) {
      searchResults = [];
      showListMessage('Не удалось связаться с Audius. Проверьте интернет и попробуйте снова.');
      renderPlaylist();
      return;
    }

    searchResults = data
      .filter((item) => item && item.id && item.is_streamable !== false)
      .map((item) => ({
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
      }));

    if (searchResults.length === 0) {
      showListMessage('По запросу «' + trimmed + '» ничего не найдено.');
    } else {
      hideListMessage();
    }
    renderPlaylist();
  }

  // --- Утилиты и интерфейс ---
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return '0:00';
    }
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
    if (activeTab === 'demo') return DEMO_TRACKS;
    if (activeTab === 'search') return searchResults;
    return favorites;
  }

  function switchTab(tabName) {
    activeTab = tabName;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (tabName === 'search' && searchResults.length === 0) {
      showListMessage('Введите название песни или исполнителя в строке поиска выше.');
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
      artistSpan.textContent = track.artist + (track.duration ? ' • ' + formatTime(track.duration) : '');
      subSpan.appendChild(artistSpan);

      if (downloadingIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-loading';
        badge.textContent = 'Скачивание…';
        subSpan.appendChild(badge);
      } else if (cachedIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-saved';
        badge.textContent = 'Офлайн ✓';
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
      favBtn.setAttribute('title', fav ? 'Убрать из избранного' : 'В избранное (скачать офлайн)');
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

    if (downloadingIds.has(currentTrack.id)) {
      sourcePillEl.textContent = 'Скачивание…';
      sourcePillEl.classList.remove('is-offline');
    } else if (cachedIds.has(currentTrack.id)) {
      sourcePillEl.textContent = 'Офлайн ✓';
      sourcePillEl.classList.add('is-offline');
    } else if (currentTrack.source === 'audius') {
      sourcePillEl.textContent = 'Audius онлайн';
      sourcePillEl.classList.remove('is-offline');
    } else {
      sourcePillEl.textContent = 'Демо';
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
        album: currentTrack.source === 'audius' ? 'Audius' : 'Веб-плеер • Демо',
        artwork: artworkList,
      });
    } catch (_) {
      // Игнорируем ограничения браузера
    }
  }

  function updateMediaSessionPlaybackState(state) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch (_) {}
  }

  function updateMediaSessionPosition(force) {
    if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') {
      return;
    }
    const now = Date.now();
    if (!force && now - lastPositionSync < 1000) {
      return;
    }
    const duration = audio.duration;
    const position = audio.currentTime;
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) {
      return;
    }
    lastPositionSync = now;
    try {
      navigator.mediaSession.setPositionState({
        duration: duration,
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
    updateSliderVisual(0);
    currentTimeEl.textContent = '0:00';
    totalTimeEl.textContent = track.duration ? formatTime(track.duration) : '0:00';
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

    // Если трек есть в локальном офлайн-кэше IndexedDB — играем прямо оттуда
    if (cachedIds.has(currentTrack.id)) {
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
      } else {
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
    searchAudius(searchInput.value);
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Перемотка полосой прогресса
  progressSlider.addEventListener('input', () => {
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
    totalTimeEl.textContent = formatTime(audio.duration);
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('durationchange', () => {
    totalTimeEl.textContent = formatTime(audio.duration);
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('timeupdate', () => {
    if (isSeeking) return;
    const duration = audio.duration;
    const current = audio.currentTime;
    currentTimeEl.textContent = formatTime(current);
    if (Number.isFinite(duration) && duration > 0) {
      const pct = (current / duration) * 100;
      progressSlider.value = String(pct);
      updateSliderVisual(pct);
    }
    updateMediaSessionPosition(false);
  });

  audio.addEventListener('play', () => {
    hasStartedOnce = true;
    setStatusText('Играет', true);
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
    setStatusText('Играет', true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('seeked', () => {
    updateMediaSessionPosition(true);
  });

  // Автопереход к следующему треку синхронно на том же <audio> элементе (для iOS lock screen)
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
    setStatusText('Ошибка трека', false);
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
        if (!details || typeof details.seekTime !== 'number') return;
        if (details.fastSeek && typeof audio.fastSeek === 'function') {
          audio.fastSeek(details.seekTime);
        } else {
          audio.currentTime = details.seekTime;
        }
        updateMediaSessionPosition(true);
      }],
      ['seekbackward', (details) => {
        const offset = (details && details.seekOffset) || 10;
        audio.currentTime = Math.max(0, audio.currentTime - offset);
        updateMediaSessionPosition(true);
      }],
      ['seekforward', (details) => {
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
    updateFavoritesTabLabel();
    const keys = await idbListKeys();
    cachedIds = new Set(keys);
    loadTrack(0, false);
  }

  init();
})();
