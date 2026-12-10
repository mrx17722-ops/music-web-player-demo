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
  const APP_NAME = 'kaz_web_music';
  const FAVORITES_KEY = 'web_player_favorites_v2';
  const USER_TRACKS_KEY = 'web_player_user_tracks_v1';
  const ORDER_MODE_KEY = 'web_player_order_mode_v1';
  const THEME_KEY = 'web_player_theme_v1';
  const LANG_KEY = 'web_player_lang_v1';
  const PLAYLISTS_PREFIX = 'web_player_playlists_v1_';
  const IDB_NAME = 'web_player_offline_db';
  const IDB_STORE = 'audio_blobs';

  const BUILTIN_TRACKS = [];

  const I18N = {
    ru: {
      brand: 'kaz-web.музыка',
      settings: 'Настройки',
      settingsTitle: 'НАСТРОЙКИ',
      languageLabel: 'Язык интерфейса',
      themeLabel: 'Тема оформления',
      themeNeobrutal: 'Необрутализм',
      themeNeobrutalDesc: 'Контрастный рок-стиль',
      themeDarkRose: 'Тёмно-розовая',
      themeDarkRoseDesc: 'Мягкий ночной градиент',
      whatsNewLabel: 'Нововведения',
      changelog: [
        'Плейлисты с собственными аватарками — отдельные для каждой учётной записи',
        'Очередь «Играть следующим» — добавляйте любой трек, чтобы он заиграл следующим',
        'Переключение языка интерфейса (Русский / English)',
        'Новое название kaz-web.музыка и компактный блок поддержки',
      ],
      supportLabel: 'Поддержка:',
      whatsappBtn: 'WhatsApp',
      devPrefix: 'Разработчик:',
      stopped: 'Остановлено',
      playing: 'Играет',
      live: 'В эфире',
      paused: 'Пауза',
      loading: 'Загрузка…',
      finished: 'Завершено',
      streamError: 'Ошибка потока',
      tapPlay: 'Нажмите «Воспроизвести»',
      noTrack: 'НЕТ ТРЕКА',
      noTrackSub: 'Выберите трек в поиске или войдите в Admin',
      trackCounter: (i, n) => `Трек ${i} из ${n}`,
      ready: 'Готов',
      orderSeq: 'Подряд',
      orderShuffle: 'Вразброс',
      searchPlaceholder: 'Поиск треков, жанров, артистов…',
      find: 'Найти',
      tabMy: (n) => `Моя (${n})`,
      tabPlaylists: 'Плейлисты',
      tabSearch: 'Поиск',
      tabRadio: 'Радио',
      tabFav: (n) => `♥ (${n})`,
      addLocalMp3: '+ Добавить MP3 с устройства',
      createPlaylist: '+ Создать плейлист',
      allPlaylists: '← Все плейлисты',
      playAll: 'Слушать',
      editPlaylist: 'Изменить',
      delete: 'Удалить',
      newPlaylistTitle: 'НОВЫЙ ПЛЕЙЛИСТ',
      editPlaylistTitle: 'РЕДАКТИРОВАТЬ ПЛЕЙЛИСТ',
      chooseAvatar: 'Выбрать аватарку',
      removeAvatar: 'Убрать',
      playlistNameLabel: 'Название плейлиста',
      playlistNamePlaceholder: 'Например: В дорогу…',
      save: 'Сохранить',
      addToPlaylistTitle: 'ДОБАВИТЬ В ПЛЕЙЛИСТ',
      upNextTitle: 'ИГРАТЬ СЛЕДУЮЩИМ',
      clearQueue: 'Очистить очередь',
      queuePill: (n) => `Очередь: ${n}`,
      queueEmpty: 'Очередь пуста',
      addedToQueue: (t) => `Следующим: ${t}`,
      addedToPl: (pl) => `Добавлено в «${pl}»`,
      alreadyInPl: (pl) => `Уже есть в «${pl}»`,
      removedFromPl: 'Трек убран из плейлиста',
      noPlaylistsYet: 'Плейлистов пока нет — нажмите «+ Создать плейлист».',
      playlistEmpty: 'В этом плейлисте пока нет треков. Нажмите «+» у любой песни, чтобы добавить.',
      libraryEmpty: 'Здесь пока пусто. Добавьте MP3 с устройства, откройте Поиск/Радио или войдите в Admin.',
      favEmpty: 'В избранном пока пусто. Нажмите на ♥ у любого трека — он сохранится для офлайн-прослушивания.',
      searchEmptyPrompt: 'Введите название песни или исполнителя в строке поиска выше.',
      searching: 'Ищем в Audius и Jamendo…',
      loadingTrending: 'Загружаем популярные треки…',
      loadingRadio: 'Загружаем радиостанции…',
      nothingFound: (q) => `По запросу «${q}» ничего не найдено.`,
      tracksCount: (n) => `Треков: ${n}`,
      playNextTitle: 'Играть следующим',
      addPlTitle: 'Добавить в плейлист',
      removeFromPlTitle: 'Убрать из плейлиста',
      favTitle: 'В избранное',
      unfavTitle: 'Убрать из избранного',
      adminTitle: 'ADMIN • ПАПКА ПЕСЕН',
      adminPasswordLabel: 'Пароль доступа',
      adminPassPlaceholder: 'Введите пароль…',
      signIn: 'Войти',
      uploadB2: '+ Загрузить песни в папку (B2)',
      refreshList: 'Обновить список',
      signOut: 'Выйти',
      filesInFolder: (n) => `Файлы в папке (${n})`,
      offlineSaved: 'Офлайн ✓',
      downloading: 'Скачивание…',
      liveShort: 'Эфир',
      srcB2: 'Облако B2',
      srcDevice: 'Мой файл',
      genreRock: 'Рок',
      genreRussian: 'Русское',
      genrePop: 'Поп',
      genreLofi: 'Лоуфай',
      genreJazz: 'Джаз',
      genreElectronic: 'Электроника',
    },
    en: {
      brand: 'kaz-web.музыка',
      settings: 'Settings',
      settingsTitle: 'SETTINGS',
      languageLabel: 'Interface Language',
      themeLabel: 'Theme',
      themeNeobrutal: 'Neo-Brutalism',
      themeNeobrutalDesc: 'High-contrast rock style',
      themeDarkRose: 'Dark Rose',
      themeDarkRoseDesc: 'Soft night gradient',
      whatsNewLabel: "What's New",
      changelog: [
        'Playlists with custom avatars — separate for each account',
        'Play Next queue — queue any track to play right after the current one',
        'Interface language switcher (Russian / English)',
        'New kaz-web.музыка branding and compact support block',
      ],
      supportLabel: 'Support:',
      whatsappBtn: 'WhatsApp',
      devPrefix: 'Developer:',
      stopped: 'Stopped',
      playing: 'Playing',
      live: 'Live',
      paused: 'Paused',
      loading: 'Loading…',
      finished: 'Finished',
      streamError: 'Stream error',
      tapPlay: 'Tap Play',
      noTrack: 'NO TRACK',
      noTrackSub: 'Pick a song in Search or sign in via Admin',
      trackCounter: (i, n) => `Track ${i} of ${n}`,
      ready: 'Ready',
      orderSeq: 'In Order',
      orderShuffle: 'Shuffle',
      searchPlaceholder: 'Search tracks, genres, artists…',
      find: 'Search',
      tabMy: (n) => `My (${n})`,
      tabPlaylists: 'Playlists',
      tabSearch: 'Search',
      tabRadio: 'Radio',
      tabFav: (n) => `♥ (${n})`,
      addLocalMp3: '+ Add MP3 from device',
      createPlaylist: '+ Create Playlist',
      allPlaylists: '← All Playlists',
      playAll: 'Play All',
      editPlaylist: 'Edit',
      delete: 'Delete',
      newPlaylistTitle: 'NEW PLAYLIST',
      editPlaylistTitle: 'EDIT PLAYLIST',
      chooseAvatar: 'Choose Avatar',
      removeAvatar: 'Remove',
      playlistNameLabel: 'Playlist Name',
      playlistNamePlaceholder: 'e.g. Road Trip…',
      save: 'Save',
      addToPlaylistTitle: 'ADD TO PLAYLIST',
      upNextTitle: 'PLAY NEXT QUEUE',
      clearQueue: 'Clear Queue',
      queuePill: (n) => `Queue: ${n}`,
      queueEmpty: 'Queue is empty',
      addedToQueue: (t) => `Playing next: ${t}`,
      addedToPl: (pl) => `Added to "${pl}"`,
      alreadyInPl: (pl) => `Already in "${pl}"`,
      removedFromPl: 'Removed from playlist',
      noPlaylistsYet: 'No playlists yet — tap "+ Create Playlist".',
      playlistEmpty: 'This playlist is empty. Tap "+" on any song to add it.',
      libraryEmpty: 'Empty so far. Add MP3 files, open Search/Radio, or sign in via Admin.',
      favEmpty: 'No favorites yet. Tap ♥ on any track to save it for offline playback.',
      searchEmptyPrompt: 'Type a song or artist name in the search bar above.',
      searching: 'Searching Audius & Jamendo…',
      loadingTrending: 'Loading trending tracks…',
      loadingRadio: 'Loading radio stations…',
      nothingFound: (q) => `No results for "${q}".`,
      tracksCount: (n) => `Tracks: ${n}`,
      playNextTitle: 'Play next',
      addPlTitle: 'Add to playlist',
      removeFromPlTitle: 'Remove from playlist',
      favTitle: 'Add to favorites',
      unfavTitle: 'Remove from favorites',
      adminTitle: 'ADMIN • TRACKS FOLDER',
      adminPasswordLabel: 'Access Password',
      adminPassPlaceholder: 'Enter password…',
      signIn: 'Sign In',
      uploadB2: '+ Upload Songs to Folder (B2)',
      refreshList: 'Refresh List',
      signOut: 'Sign Out',
      filesInFolder: (n) => `Files in folder (${n})`,
      offlineSaved: 'Offline ✓',
      downloading: 'Saving…',
      liveShort: 'Live',
      srcB2: 'B2 Cloud',
      srcDevice: 'My File',
      genreRock: 'Rock',
      genreRussian: 'Russian',
      genrePop: 'Pop',
      genreLofi: 'Lo-Fi',
      genreJazz: 'Jazz',
      genreElectronic: 'Electronic',
    },
  };

  // --- DOM ---
  const audio = document.getElementById('audio-player');
  const currentTitleEl = document.getElementById('current-title');
  const currentArtistEl = document.getElementById('current-artist');
  const trackCounterEl = document.getElementById('track-counter');
  const sourcePillEl = document.getElementById('track-source-pill');
  const queuePillEl = document.getElementById('queue-pill');
  const statusEl = document.getElementById('playback-status');
  const coverImageEl = document.getElementById('cover-image');
  const coverSvgEl = document.getElementById('cover-svg');
  const currentFavBtn = document.getElementById('current-fav-btn');
  const currentAddPlBtn = document.getElementById('current-add-pl-btn');

  const progressSlider = document.getElementById('progress-slider');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');

  const prevBtn = document.getElementById('prev-btn');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const playPauseLabel = document.getElementById('play-pause-label');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const nextBtn = document.getElementById('next-btn');

  const orderSeqBtn = document.getElementById('order-seq-btn');
  const orderShuffleBtn = document.getElementById('order-shuffle-btn');

  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabLibraryEl = document.getElementById('tab-library');
  const tabPlaylistsEl = document.getElementById('tab-playlists');
  const tabSearchEl = document.getElementById('tab-search');
  const tabRadioEl = document.getElementById('tab-radio');
  const tabFavoritesEl = document.getElementById('tab-favorites');
  const libraryToolbarEl = document.getElementById('library-toolbar');
  const addLocalBtn = document.getElementById('add-local-btn');
  const localFileInput = document.getElementById('local-file-input');
  const radioChipsEl = document.getElementById('radio-chips');
  const radioChipButtons = Array.from(document.querySelectorAll('.chip-btn'));
  const listMessageEl = document.getElementById('list-message');
  const playlistEl = document.getElementById('playlist');
  const toastEl = document.getElementById('toast');

  // Плейлисты DOM
  const playlistsPanelEl = document.getElementById('playlists-panel');
  const playlistsListView = document.getElementById('playlists-list-view');
  const createPlaylistBtn = document.getElementById('create-playlist-btn');
  const playlistsGridEl = document.getElementById('playlists-grid');
  const playlistDetailView = document.getElementById('playlist-detail-view');
  const backToPlaylistsBtn = document.getElementById('back-to-playlists-btn');
  const plDetailAvatarEl = document.getElementById('pl-detail-avatar');
  const plDetailTitleEl = document.getElementById('pl-detail-title');
  const plDetailCountEl = document.getElementById('pl-detail-count');
  const plPlayAllBtn = document.getElementById('pl-play-all-btn');
  const plEditBtn = document.getElementById('pl-edit-btn');
  const plDeleteBtn = document.getElementById('pl-delete-btn');

  // Модалка редактора плейлиста
  const plEditorModal = document.getElementById('playlist-editor-modal');
  const plEditorTitleEl = document.getElementById('pl-editor-title');
  const plEditorCloseBtn = document.getElementById('pl-editor-close-btn');
  const plEditorForm = document.getElementById('playlist-editor-form');
  const plAvatarPreviewEl = document.getElementById('pl-avatar-preview');
  const plAvatarInput = document.getElementById('pl-avatar-input');
  const plAvatarChooseBtn = document.getElementById('pl-avatar-choose-btn');
  const plAvatarClearBtn = document.getElementById('pl-avatar-clear-btn');
  const plNameInput = document.getElementById('pl-name-input');

  // Модалка добавления трека в плейлист
  const addToPlModal = document.getElementById('add-to-pl-modal');
  const addToPlCloseBtn = document.getElementById('add-to-pl-close-btn');
  const pickerTrackNameEl = document.getElementById('picker-track-name');
  const pickerListEl = document.getElementById('picker-list');
  const pickerCreateNewBtn = document.getElementById('picker-create-new-btn');

  // Модалка очереди «Играть следующим»
  const queueModal = document.getElementById('queue-modal');
  const queueCloseBtn = document.getElementById('queue-close-btn');
  const queueListEl = document.getElementById('queue-list');
  const queueClearBtn = document.getElementById('queue-clear-btn');

  // Настройки DOM
  const themeColorMeta = document.getElementById('theme-color-meta');
  const settingsMenuBtn = document.getElementById('settings-menu-btn');
  const settingsModal = document.getElementById('settings-modal');
  const settingsCloseBtn = document.getElementById('settings-close-btn');
  const themeOptionBtns = Array.from(document.querySelectorAll('[data-theme-choice]'));
  const langOptionBtns = Array.from(document.querySelectorAll('[data-lang-choice]'));
  const changelogListEl = document.getElementById('changelog-list');

  // Admin DOM
  const adminMenuBtn = document.getElementById('admin-menu-btn');
  const adminModal = document.getElementById('admin-modal');
  const adminCloseBtn = document.getElementById('admin-close-btn');
  const adminLoginForm = document.getElementById('admin-login-form');
  const adminPasswordInput = document.getElementById('admin-password-input');
  const adminLoginError = document.getElementById('admin-login-error');
  const adminFolderPanel = document.getElementById('admin-folder-panel');
  const adminB2Status = document.getElementById('admin-b2-status');
  const b2UploadInput = document.getElementById('b2-upload-input');
  const b2UploadBtn = document.getElementById('b2-upload-btn');
  const b2RefreshBtn = document.getElementById('b2-refresh-btn');
  const adminLogoutBtn = document.getElementById('admin-logout-btn');
  const b2UploadStatus = document.getElementById('b2-upload-status');
  const adminFilesHeading = document.getElementById('admin-files-heading');
  const adminFilesList = document.getElementById('admin-files-list');

  // --- Состояние ---
  let lang = loadLang();
  let activeTab = 'library';
  let b2Tracks = [];
  let b2Configured = false;
  let adminAuthed = false;
  let adminFolder = null; // 'main' | 'folder2' | null
  let adminFolderLabel = null;
  let adminBucketName = null;

  let playlists = [];
  let openedPlaylistId = null;
  let editingPlaylistId = null;
  let draftAvatarDataUrl = null;
  let trackPendingPlaylistAdd = null;

  let upNextQueue = []; // Очередь «Играть следующим»
  let toastTimer = null;

  let userTracks = loadJsonArray(USER_TRACKS_KEY);
  let searchResults = [];
  let trendingLoaded = false;
  let radioStations = [];
  let activeRadioTag = 'rock';
  let favorites = loadJsonArray(FAVORITES_KEY);
  let cachedIds = new Set();
  let downloadingIds = new Set();

  let orderMode = loadOrderMode();
  let shuffleBag = [];
  let shuffleHistory = [];

  let playQueue = [];
  let currentIndex = 0;
  let currentTrack = null;
  let activeBlobUrl = null;

  let hasStartedOnce = false;
  let isSeeking = false;
  let lastPositionSync = 0;
  let dbPromise = null;

  function t(key) {
    const dict = I18N[lang] || I18N.ru;
    return dict[key] !== undefined ? dict[key] : I18N.ru[key];
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2200);
  }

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

  // --- Язык (RU / EN) ---
  function loadLang() {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ru';
    } catch (_) {
      return 'ru';
    }
  }

  function applyLang(newLang) {
    lang = newLang === 'en' ? 'en' : 'ru';
    document.documentElement.setAttribute('lang', lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (_) {}

    langOptionBtns.forEach((btn) => {
      const active = btn.dataset.langChoice === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (typeof val === 'string') {
        el.textContent = val;
      }
    });

    searchInput.placeholder = t('searchPlaceholder');
    plNameInput.placeholder = t('playlistNamePlaceholder');
    adminPasswordInput.placeholder = t('adminPassPlaceholder');

    // Рендерим список «Нововведения»
    changelogListEl.innerHTML = '';
    t('changelog').forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      changelogListEl.appendChild(li);
    });

    updateTabCounters();
    updateQueuePill();
    updateTrackDisplay();
    updateAdminModalView();
    if (activeTab === 'playlists') {
      renderPlaylistsView();
    } else {
      switchTab(activeTab);
    }
  }

  // --- Тема ---
  function loadTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark-rose' ? 'dark-rose' : 'neobrutal';
    } catch (_) {
      return 'neobrutal';
    }
  }

  function applyTheme(themeName) {
    const valid = themeName === 'dark-rose' ? 'dark-rose' : 'neobrutal';
    document.documentElement.setAttribute('data-theme', valid);
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', valid === 'dark-rose' ? '#1a0a14' : '#FAF8F0');
    }
    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch (_) {}
    themeOptionBtns.forEach((btn) => {
      const active = btn.dataset.themeChoice === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  // --- Плейлисты (отдельные для каждой учётной записи: guest / main / folder2) ---
  function getAccountScope() {
    return adminAuthed && adminFolder ? adminFolder : 'guest';
  }

  function getPlaylistsStorageKey() {
    return PLAYLISTS_PREFIX + getAccountScope();
  }

  async function loadAccountPlaylists() {
    openedPlaylistId = null;
    const localData = loadJsonArray(getPlaylistsStorageKey());
    playlists = localData;

    if (adminAuthed && b2Configured) {
      try {
        const res = await fetch('api/b2-playlists', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.playlists)) {
            playlists = data.playlists;
            saveJsonArray(getPlaylistsStorageKey(), playlists);
          }
        }
      } catch (_) {}
    }

    if (activeTab === 'playlists') {
      renderPlaylistsView();
    }
  }

  async function persistAccountPlaylists() {
    saveJsonArray(getPlaylistsStorageKey(), playlists);
    if (adminAuthed && b2Configured) {
      try {
        await fetch('api/b2-playlists', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playlists }),
        });
      } catch (_) {}
    }
  }

  function compressAvatarFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 200;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          try {
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          } catch (_) {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = reader.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  function renderAvatarEl(el, avatarUrl) {
    el.innerHTML = '';
    if (avatarUrl) {
      const img = document.createElement('img');
      img.src = avatarUrl;
      img.alt = '';
      el.appendChild(img);
    } else {
      el.textContent = '♪';
    }
  }

  function openPlaylistEditor(playlistToEdit) {
    if (playlistToEdit) {
      editingPlaylistId = playlistToEdit.id;
      plEditorTitleEl.textContent = t('editPlaylistTitle');
      plNameInput.value = playlistToEdit.name || '';
      draftAvatarDataUrl = playlistToEdit.avatar || null;
    } else {
      editingPlaylistId = null;
      plEditorTitleEl.textContent = t('newPlaylistTitle');
      plNameInput.value = '';
      draftAvatarDataUrl = null;
    }
    renderAvatarEl(plAvatarPreviewEl, draftAvatarDataUrl);
    plAvatarClearBtn.classList.toggle('hidden', !draftAvatarDataUrl);
    plEditorModal.classList.remove('hidden');
    plNameInput.focus();
  }

  function closePlaylistEditor() {
    plEditorModal.classList.add('hidden');
  }

  async function savePlaylistEditor(e) {
    e.preventDefault();
    const name = plNameInput.value.trim();
    if (!name) return;

    if (editingPlaylistId) {
      const target = playlists.find((p) => p.id === editingPlaylistId);
      if (target) {
        target.name = name;
        target.avatar = draftAvatarDataUrl || null;
      }
    } else {
      const newPl = {
        id: 'pl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name,
        avatar: draftAvatarDataUrl || null,
        tracks: [],
      };
      playlists.unshift(newPl);
      if (trackPendingPlaylistAdd) {
        addTrackObjectToPlaylist(newPl, trackPendingPlaylistAdd);
        trackPendingPlaylistAdd = null;
      }
    }

    await persistAccountPlaylists();
    closePlaylistEditor();
    if (activeTab === 'playlists') {
      renderPlaylistsView();
    }
  }

  function addTrackObjectToPlaylist(pl, track) {
    if (!pl || !track) return false;
    if (!Array.isArray(pl.tracks)) pl.tracks = [];
    if (pl.tracks.some((x) => x.id === track.id)) {
      showToast(t('alreadyInPl')(pl.name));
      return false;
    }
    pl.tracks.push({
      id: track.id,
      fileId: track.fileId || null,
      fileName: track.fileName || null,
      audiusId: track.audiusId || null,
      jamendoId: track.jamendoId || null,
      title: track.title,
      artist: track.artist,
      src: track.src,
      artwork: track.artwork || null,
      duration: track.duration || 0,
      source: track.source || 'collection',
      isLive: Boolean(track.isLive),
    });
    showToast(t('addedToPl')(pl.name));
    return true;
  }

  function openAddToPlaylistModal(track) {
    if (!track) return;
    trackPendingPlaylistAdd = track;
    pickerTrackNameEl.textContent = track.title + ' — ' + track.artist;
    pickerListEl.innerHTML = '';

    if (playlists.length === 0) {
      const li = document.createElement('li');
      li.className = 'admin-file-item';
      li.textContent = t('noPlaylistsYet');
      pickerListEl.appendChild(li);
    } else {
      playlists.forEach((pl) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'picker-item-btn';
        const left = document.createElement('span');
        left.textContent = pl.name;
        const right = document.createElement('span');
        right.textContent = String((pl.tracks && pl.tracks.length) || 0);
        btn.appendChild(left);
        btn.appendChild(right);
        btn.addEventListener('click', async () => {
          const added = addTrackObjectToPlaylist(pl, track);
          if (added) {
            await persistAccountPlaylists();
            if (activeTab === 'playlists') renderPlaylistsView();
          }
          trackPendingPlaylistAdd = null;
          addToPlModal.classList.add('hidden');
        });
        li.appendChild(btn);
        pickerListEl.appendChild(li);
      });
    }

    addToPlModal.classList.remove('hidden');
  }

  function getOpenedPlaylist() {
    if (!openedPlaylistId) return null;
    return playlists.find((p) => p.id === openedPlaylistId) || null;
  }

  function renderPlaylistsView() {
    const opened = getOpenedPlaylist();
    if (!opened) {
      playlistsListView.classList.remove('hidden');
      playlistDetailView.classList.add('hidden');
      playlistEl.innerHTML = '';

      playlistsGridEl.innerHTML = '';
      if (playlists.length === 0) {
        showListMessage(t('noPlaylistsYet'));
        return;
      }
      hideListMessage();

      playlists.forEach((pl) => {
        const card = document.createElement('div');
        card.className = 'pl-card';
        card.setAttribute('role', 'button');
        card.tabIndex = 0;

        const av = document.createElement('div');
        av.className = 'pl-card-avatar';
        renderAvatarEl(av, pl.avatar);

        const body = document.createElement('div');
        body.className = 'pl-card-body';

        const title = document.createElement('div');
        title.className = 'pl-card-title';
        title.textContent = pl.name;

        const meta = document.createElement('div');
        meta.className = 'pl-card-meta';
        meta.textContent = t('tracksCount')((pl.tracks && pl.tracks.length) || 0);

        body.appendChild(title);
        body.appendChild(meta);
        card.appendChild(av);
        card.appendChild(body);

        const open = () => {
          openedPlaylistId = pl.id;
          renderPlaylistsView();
        };
        card.addEventListener('click', open);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        });
        playlistsGridEl.appendChild(card);
      });
      return;
    }

    // Детальный вид выбранного плейлиста
    playlistsListView.classList.add('hidden');
    playlistDetailView.classList.remove('hidden');
    renderAvatarEl(plDetailAvatarEl, opened.avatar);
    plDetailTitleEl.textContent = opened.name;
    const count = (opened.tracks && opened.tracks.length) || 0;
    plDetailCountEl.textContent = t('tracksCount')(count);

    if (count === 0) {
      showListMessage(t('playlistEmpty'));
    } else {
      hideListMessage();
    }
    renderPlaylist();
  }

  // --- Очередь «Играть следующим» ---
  function enqueuePlayNext(track) {
    if (!track) return;
    upNextQueue.push(track);
    updateQueuePill();
    showToast(t('addedToQueue')(track.title));
  }

  function updateQueuePill() {
    if (upNextQueue.length > 0) {
      queuePillEl.textContent = t('queuePill')(upNextQueue.length);
      queuePillEl.classList.remove('hidden');
    } else {
      queuePillEl.classList.add('hidden');
    }
  }

  function renderQueueModal() {
    queueListEl.innerHTML = '';
    if (upNextQueue.length === 0) {
      const li = document.createElement('li');
      li.className = 'admin-file-item';
      li.textContent = t('queueEmpty');
      queueListEl.appendChild(li);
      return;
    }
    upNextQueue.forEach((tr, i) => {
      const li = document.createElement('li');
      li.className = 'admin-file-item';
      const span = document.createElement('span');
      span.className = 'admin-file-name';
      span.textContent = `${i + 1}. ${tr.title} — ${tr.artist}`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'admin-file-del';
      del.textContent = '✕';
      del.addEventListener('click', () => {
        upNextQueue.splice(i, 1);
        updateQueuePill();
        renderQueueModal();
      });
      li.appendChild(span);
      li.appendChild(del);
      queueListEl.appendChild(li);
    });
  }

  // --- Режим порядка: Подряд / Вразброс ---
  function loadOrderMode() {
    try {
      return localStorage.getItem(ORDER_MODE_KEY) === 'shuffle' ? 'shuffle' : 'sequential';
    } catch (_) {
      return 'sequential';
    }
  }

  function setOrderMode(mode) {
    orderMode = mode === 'shuffle' ? 'shuffle' : 'sequential';
    try {
      localStorage.setItem(ORDER_MODE_KEY, orderMode);
    } catch (_) {}
    shuffleBag = [];
    updateOrderModeUI();
  }

  function updateOrderModeUI() {
    const isShuffle = orderMode === 'shuffle';
    orderSeqBtn.classList.toggle('is-active', !isShuffle);
    orderSeqBtn.setAttribute('aria-pressed', !isShuffle ? 'true' : 'false');
    orderShuffleBtn.classList.toggle('is-active', isShuffle);
    orderShuffleBtn.setAttribute('aria-pressed', isShuffle ? 'true' : 'false');
  }

  function getNextIndexForQueue() {
    if (playQueue.length <= 1) return 0;
    if (orderMode !== 'shuffle') {
      return (currentIndex + 1) % playQueue.length;
    }
    shuffleBag = shuffleBag.filter((idx) => idx >= 0 && idx < playQueue.length && idx !== currentIndex);
    if (shuffleBag.length === 0) {
      for (let i = 0; i < playQueue.length; i++) {
        if (i !== currentIndex) shuffleBag.push(i);
      }
      for (let i = shuffleBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = shuffleBag[i];
        shuffleBag[i] = shuffleBag[j];
        shuffleBag[j] = tmp;
      }
    }
    shuffleHistory.push(currentIndex);
    if (shuffleHistory.length > 50) shuffleHistory.shift();
    return shuffleBag.pop();
  }

  function getPrevIndexForQueue() {
    if (playQueue.length <= 1) return 0;
    if (orderMode === 'shuffle' && shuffleHistory.length > 0) {
      const prevIdx = shuffleHistory.pop();
      if (prevIdx >= 0 && prevIdx < playQueue.length) return prevIdx;
    }
    return (currentIndex - 1 + playQueue.length) % playQueue.length;
  }

  function getLibraryTracks() {
    return b2Tracks.concat(BUILTIN_TRACKS, userTracks);
  }

  // --- IndexedDB ---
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

  // --- Backblaze B2 ---
  async function fetchB2Tracks() {
    if (!adminAuthed) {
      b2Tracks = [];
      updateTabCounters();
      if (activeTab === 'library') switchTab('library');
      return;
    }
    try {
      const res = await fetch('api/b2-tracks', { cache: 'no-store' });
      if (!res.ok) {
        if (res.status === 401) {
          b2Tracks = [];
          updateTabCounters();
          if (activeTab === 'library') switchTab('library');
        }
        return;
      }
      const data = await res.json();
      b2Configured = Boolean(data.configured);
      b2Tracks = Array.isArray(data.tracks) ? data.tracks : [];
      updateTabCounters();
      if (activeTab === 'library') switchTab('library');
      if (adminAuthed) renderAdminFilesList();
      if (!currentTrack && b2Tracks.length > 0) {
        playQueue = getLibraryTracks();
        loadTrack(0, false);
      } else if (!hasStartedOnce && currentTrack) {
        playQueue = getLibraryTracks();
        const foundIdx = playQueue.findIndex((tr) => tr.id === currentTrack.id);
        if (foundIdx >= 0) {
          currentIndex = foundIdx;
          updateTrackDisplay();
        }
      }
    } catch (_) {}
  }

  // --- Admin ---
  async function checkAdminSession() {
    try {
      const res = await fetch('api/admin-auth', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      adminAuthed = Boolean(data.authenticated);
      adminFolder = data.folder || null;
      adminFolderLabel = data.folderLabel || null;
      b2Configured = Boolean(data.b2Configured);
      adminBucketName = data.bucketName || null;
      adminMenuBtn.classList.toggle('is-authed', adminAuthed);
      updateAdminModalView();
    } catch (_) {}
  }

  function openAdminModal() {
    adminLoginError.classList.add('hidden');
    adminModal.classList.remove('hidden');
    checkAdminSession().then(() => {
      if (adminAuthed) {
        fetchB2Tracks();
      } else {
        adminPasswordInput.value = '';
        adminPasswordInput.focus();
      }
    });
  }

  function updateAdminModalView() {
    adminLoginForm.classList.toggle('hidden', adminAuthed);
    adminFolderPanel.classList.toggle('hidden', !adminAuthed);
    if (!adminAuthed) return;

    if (b2Configured) {
      adminB2Status.textContent =
        (adminFolderLabel || 'Backblaze B2') +
        (adminBucketName ? ' (' + adminBucketName + ')' : '') +
        (lang === 'en'
          ? ' connected. Tracks are visible only after signing in with this password.'
          : ' подключена. Файлы видны только после входа по этому паролю.');
      b2UploadBtn.disabled = false;
    } else {
      adminB2Status.textContent =
        lang === 'en' ? 'Backblaze B2 is not configured yet.' : 'Backblaze B2 ещё не привязан.';
      b2UploadBtn.disabled = true;
    }
    renderAdminFilesList();
  }

  function formatBytes(bytes) {
    if (!bytes) return '';
    return (bytes / (1024 * 1024)).toFixed(1) + (lang === 'en' ? ' MB' : ' МБ');
  }

  function renderAdminFilesList() {
    adminFilesHeading.textContent = t('filesInFolder')(b2Tracks.length);
    adminFilesList.innerHTML = '';
    if (b2Tracks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'admin-file-item';
      empty.textContent = lang === 'en' ? 'Folder is empty.' : 'Папка пока пуста.';
      adminFilesList.appendChild(empty);
      return;
    }
    b2Tracks.forEach((track) => {
      const li = document.createElement('li');
      li.className = 'admin-file-item';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'admin-file-name';
      nameSpan.textContent =
        (track.displayName || track.fileName) + (track.size ? ' (' + formatBytes(track.size) + ')' : '');
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'admin-file-del';
      delBtn.textContent = t('delete');
      delBtn.addEventListener('click', () => deleteB2Track(track));
      li.appendChild(nameSpan);
      li.appendChild(delBtn);
      adminFilesList.appendChild(li);
    });
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    adminLoginError.classList.add('hidden');
    const password = adminPasswordInput.value;
    try {
      const res = await fetch('api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        adminLoginError.textContent = data.error || (lang === 'en' ? 'Wrong password' : 'Неверный пароль');
        adminLoginError.classList.remove('hidden');
        return;
      }
      adminPasswordInput.value = '';
      await checkAdminSession();
      await Promise.all([fetchB2Tracks(), loadAccountPlaylists()]);
    } catch (_) {
      adminLoginError.textContent = lang === 'en' ? 'Connection error' : 'Ошибка соединения';
      adminLoginError.classList.remove('hidden');
    }
  }

  async function handleAdminLogout() {
    try {
      await fetch('api/admin-auth', { method: 'DELETE' });
    } catch (_) {}
    adminAuthed = false;
    adminFolder = null;
    adminFolderLabel = null;
    b2Tracks = [];
    upNextQueue = upNextQueue.filter((tr) => tr.source !== 'b2');
    updateQueuePill();
    adminMenuBtn.classList.remove('is-authed');

    if (currentTrack && currentTrack.source === 'b2') {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      playQueue = getLibraryTracks();
      if (playQueue.length > 0) {
        loadTrack(0, false);
      } else {
        currentTrack = null;
        currentIndex = 0;
        resetEmptyPlayerUI();
      }
    } else {
      playQueue = playQueue.filter((tr) => tr.source !== 'b2');
      if (!playQueue.length) playQueue = getLibraryTracks();
      const idx = playQueue.findIndex((tr) => currentTrack && tr.id === currentTrack.id);
      currentIndex = idx >= 0 ? idx : 0;
    }

    await loadAccountPlaylists();
    updateTabCounters();
    if (activeTab === 'library') switchTab('library');
    else if (activeTab === 'playlists') renderPlaylistsView();
    else renderPlaylist();
    updateTrackDisplay();
    updateAdminModalView();
  }

  async function handleB2Upload(fileList) {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);
    b2UploadBtn.disabled = true;
    b2UploadStatus.classList.remove('hidden');

    let okCount = 0;
    let errMsg = '';
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      b2UploadStatus.textContent = `${i + 1}/${files.length}: ${file.name}`;
      try {
        const res = await fetch('api/b2-manage', {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'audio/mpeg',
            'X-File-Name': encodeURIComponent(file.name),
          },
          body: file,
        });
        const data = await res.json();
        if (res.ok && data.ok) okCount += 1;
        else errMsg = data.error || 'Upload error';
      } catch (_) {
        errMsg = 'Network error';
      }
    }

    b2UploadBtn.disabled = false;
    b2UploadStatus.textContent =
      (lang === 'en' ? `Uploaded: ${okCount}/${files.length}` : `Загружено: ${okCount} из ${files.length}`) +
      (errMsg ? ' (' + errMsg + ')' : '');
    await fetchB2Tracks();
  }

  async function deleteB2Track(track) {
    b2UploadStatus.classList.remove('hidden');
    b2UploadStatus.textContent = '...';
    try {
      const url =
        'api/b2-manage?fileId=' +
        encodeURIComponent(track.fileId) +
        '&name=' +
        encodeURIComponent(track.fileName);
      const res = await fetch(url, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        b2UploadStatus.textContent = (lang === 'en' ? 'Deleted: ' : 'Удалено: ') + (track.displayName || track.fileName);
        await fetchB2Tracks();
      } else {
        b2UploadStatus.textContent = data.error || 'Error';
      }
    } catch (_) {
      b2UploadStatus.textContent = 'Network error';
    }
  }

  // --- Локальные MP3 ---
  async function handleLocalFilesSelected(fileList) {
    if (!fileList || !fileList.length) return;
    for (const file of Array.from(fileList)) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Audio';
      const id = 'user-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
      const saved = await idbPutBlob(id, file);
      if (saved) {
        cachedIds.add(id);
        userTracks.push({
          id,
          title: cleanName,
          artist: t('srcDevice'),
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
    if (activeTab === 'library') switchTab('library');
  }

  // --- Избранное ---
  function isFavorite(trackId) {
    return favorites.some((tr) => tr.id === trackId);
  }

  function updateTabCounters() {
    tabLibraryEl.textContent = t('tabMy')(getLibraryTracks().length);
    tabPlaylistsEl.textContent = t('tabPlaylists');
    tabSearchEl.textContent = t('tabSearch');
    tabRadioEl.textContent = t('tabRadio');
    tabFavoritesEl.textContent = t('tabFav')(favorites.length);
  }

  async function cacheTrackOffline(track) {
    if (track.isLive || cachedIds.has(track.id) || downloadingIds.has(track.id)) return;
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
        if (blob && blob.size > 0 && (await idbPutBlob(track.id, blob))) {
          cachedIds.add(track.id);
        }
      }
    } catch (_) {
    } finally {
      downloadingIds.delete(track.id);
      renderPlaylist();
      updateTrackDisplay();
    }
  }

  async function toggleFavorite(track) {
    if (!track) return;
    const idx = favorites.findIndex((tr) => tr.id === track.id);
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
      if (!track.isLive) cacheTrackOffline(track);
    }
    updateTabCounters();
    renderPlaylist();
    updateTrackDisplay();
  }

  // --- Поиск: Audius + Openverse (Jamendo) ---
  function mapAudiusItem(item) {
    return {
      id: 'audius-' + item.id,
      audiusId: String(item.id),
      title: item.title || 'Untitled',
      artist: (item.user && item.user.name) || 'Unknown',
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
        const res = await fetch(
          `${host}/v1/tracks/search?query=${encodeURIComponent(query)}&limit=20&app_name=${encodeURIComponent(APP_NAME)}`
        );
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
        const res = await fetch(`${host}/v1/tracks/trending?limit=20&app_name=${encodeURIComponent(APP_NAME)}`);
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
      const res = await fetch(`${OPENVERSE_API}?q=${encodeURIComponent(query)}&category=music&page_size=20`);
      if (!res.ok) return [];
      const json = await res.json();
      if (!json || !Array.isArray(json.results)) return [];
      return json.results
        .filter((item) => item && item.url && item.url.startsWith('https://'))
        .map((item) => {
          const jamMatch = /[?&]trackid=(\d+)/i.exec(item.url);
          return {
            id: 'ov-' + item.id,
            jamendoId: jamMatch ? jamMatch[1] : null,
            title: item.title || 'Untitled',
            artist: item.creator || 'Unknown',
            src: item.url,
            artwork: item.thumbnail || null,
            duration: item.duration ? Math.round(Number(item.duration) / 1000) : 0,
            source: item.source === 'jamendo' ? 'jamendo' : 'openverse',
            isLive: false,
          };
        });
    } catch (_) {
      return [];
    }
  }

  function interleaveLists(a, b) {
    const out = [];
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      if (i < a.length) out.push(a[i]);
      if (i < b.length) out.push(b[i]);
    }
    return out;
  }

  async function loadTrendingTracks() {
    if (trendingLoaded && searchResults.length > 0) return;
    showListMessage(t('loadingTrending'));
    const [audiusTop, jamendoRock] = await Promise.all([fetchAudiusTrending(), fetchOpenverseMusic('rock')]);
    searchResults = interleaveLists(audiusTop, jamendoRock);
    trendingLoaded = true;
    if (searchResults.length === 0) showListMessage(t('searchEmptyPrompt'));
    else hideListMessage();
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
    showListMessage(t('searching'));
    searchBtn.disabled = true;
    const [audiusList, openverseList] = await Promise.all([
      fetchAudiusSearch(trimmed),
      fetchOpenverseMusic(trimmed),
    ]);
    searchBtn.disabled = false;
    searchResults = interleaveLists(audiusList, openverseList);
    trendingLoaded = true;
    if (searchResults.length === 0) showListMessage(t('nothingFound')(trimmed));
    else hideListMessage();
    renderPlaylist();
  }

  // --- Радио ---
  async function loadRadioStations(term, isNameSearch) {
    showListMessage(t('loadingRadio'));
    let stations = null;
    for (const host of RADIO_HOSTS) {
      try {
        const param = isNameSearch ? 'name=' + encodeURIComponent(term) : 'tag=' + encodeURIComponent(term);
        const res = await fetch(
          `${host}/json/stations/search?${param}&limit=25&hidebroken=true&order=clickcount&reverse=true`
        );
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
      showListMessage(t('streamError'));
      renderPlaylist();
      return;
    }
    radioStations = stations
      .filter((s) => s && s.url_resolved && s.url_resolved.startsWith('https://'))
      .slice(0, 18)
      .map((s) => ({
        id: 'radio-' + s.stationuuid,
        title: (s.name || 'Radio').trim(),
        artist: [s.country, s.bitrate ? s.bitrate + ' kbps' : ''].filter(Boolean).join(' • ') || t('live'),
        src: s.url_resolved,
        artwork: s.favicon && s.favicon.startsWith('https://') ? s.favicon : null,
        duration: 0,
        source: 'radio',
        isLive: true,
      }));
    if (radioStations.length === 0) showListMessage(t('nothingFound')(term));
    else hideListMessage();
    renderPlaylist();
  }

  // --- Утилиты и UI ---
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  function updateSliderVisual(percent) {
    progressSlider.style.setProperty('--progress', Math.max(0, Math.min(100, percent)) + '%');
  }

  function setStatusText(text, isPlaying) {
    statusEl.textContent = text;
    statusEl.classList.toggle('is-playing', Boolean(isPlaying));
  }

  function updatePlayPauseUI(isPlaying) {
    playIcon.classList.toggle('hidden', isPlaying);
    pauseIcon.classList.toggle('hidden', !isPlaying);
    playPauseLabel.textContent = isPlaying ? t('paused') : t('playing');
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
    if (activeTab === 'playlists') {
      const opened = getOpenedPlaylist();
      return opened && Array.isArray(opened.tracks) ? opened.tracks : [];
    }
    if (activeTab === 'search') return searchResults;
    if (activeTab === 'radio') return radioStations;
    return favorites;
  }

  function getSourceLabel(track) {
    if (track.isLive) return t('liveShort');
    if (track.source === 'b2') return t('srcB2');
    if (track.source === 'audius') return 'Audius';
    if (track.source === 'jamendo') return 'Jamendo';
    if (track.source === 'device') return t('srcDevice');
    return 'kaz-web';
  }

  function switchTab(tabName) {
    activeTab = tabName;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    libraryToolbarEl.classList.toggle('hidden', tabName !== 'library');
    playlistsPanelEl.classList.toggle('hidden', tabName !== 'playlists');
    radioChipsEl.classList.toggle('hidden', tabName !== 'radio');

    if (tabName === 'playlists') {
      renderPlaylistsView();
      return;
    }

    if (tabName === 'search') {
      if (!trendingLoaded && searchResults.length === 0) {
        loadTrendingTracks();
      } else if (searchResults.length === 0) {
        showListMessage(t('searchEmptyPrompt'));
      } else {
        hideListMessage();
      }
    } else if (tabName === 'radio') {
      if (radioStations.length === 0) {
        loadRadioStations(activeRadioTag, false);
      } else {
        hideListMessage();
      }
    } else if (tabName === 'library' && getLibraryTracks().length === 0) {
      showListMessage(t('libraryEmpty'));
    } else if (tabName === 'favorites' && favorites.length === 0) {
      showListMessage(t('favEmpty'));
    } else {
      hideListMessage();
    }

    renderPlaylist();
  }

  function renderPlaylist() {
    if (activeTab === 'playlists' && !getOpenedPlaylist()) {
      playlistEl.innerHTML = '';
      return;
    }
    const list = getVisibleTracks();
    const openedPl = activeTab === 'playlists' ? getOpenedPlaylist() : null;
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
        badge.textContent = t('liveShort');
        subSpan.appendChild(badge);
      } else if (downloadingIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-loading';
        badge.textContent = t('downloading');
        subSpan.appendChild(badge);
      } else if (cachedIds.has(track.id)) {
        const badge = document.createElement('span');
        badge.className = 'cache-badge is-saved';
        badge.textContent = t('offlineSaved');
        subSpan.appendChild(badge);
      } else if (track.source === 'b2' || track.source === 'audius' || track.source === 'jamendo') {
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

      playBtn.addEventListener('click', () => playFromList(list, idx));

      // Кнопка «Играть следующим» (в очередь)
      const queueBtn = document.createElement('button');
      queueBtn.type = 'button';
      queueBtn.className = 'row-icon-btn';
      queueBtn.setAttribute('aria-label', t('playNextTitle'));
      queueBtn.setAttribute('title', t('playNextTitle'));
      queueBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<line x1="3" y1="6" x2="15" y2="6"></line>' +
        '<line x1="3" y1="12" x2="11" y2="12"></line>' +
        '<line x1="3" y1="18" x2="11" y2="18"></line>' +
        '<polygon points="15 11 21 15 15 19 15 11" fill="currentColor"></polygon>' +
        '</svg>';
      queueBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        enqueuePlayNext(track);
      });

      // Кнопка «В плейлист» (или «Убрать из плейлиста» внутри открытого плейлиста)
      const plBtn = document.createElement('button');
      plBtn.type = 'button';
      plBtn.className = 'row-icon-btn';
      if (openedPl) {
        plBtn.setAttribute('aria-label', t('removeFromPlTitle'));
        plBtn.setAttribute('title', t('removeFromPlTitle'));
        plBtn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">' +
          '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>' +
          '</svg>';
        plBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          openedPl.tracks.splice(idx, 1);
          await persistAccountPlaylists();
          showToast(t('removedFromPl'));
          renderPlaylistsView();
        });
      } else {
        plBtn.setAttribute('aria-label', t('addPlTitle'));
        plBtn.setAttribute('title', t('addPlTitle'));
        plBtn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">' +
          '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>' +
          '</svg>';
        plBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openAddToPlaylistModal(track);
        });
      }

      // Кнопка «Избранное»
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      const fav = isFavorite(track.id);
      favBtn.className = 'row-icon-btn' + (fav ? ' is-fav' : '');
      favBtn.setAttribute('aria-label', fav ? t('unfavTitle') : t('favTitle'));
      favBtn.setAttribute('title', fav ? t('unfavTitle') : t('favTitle'));
      favBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>' +
        '</svg>';
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(track);
      });

      li.appendChild(playBtn);
      li.appendChild(queueBtn);
      li.appendChild(plBtn);
      li.appendChild(favBtn);
      playlistEl.appendChild(li);
    });
  }

  function resetEmptyPlayerUI() {
    revokeActiveBlob();
    currentTitleEl.textContent = t('noTrack');
    currentArtistEl.textContent = t('noTrackSub');
    trackCounterEl.textContent = t('trackCounter')(0, 0);
    sourcePillEl.textContent = t('ready');
    sourcePillEl.classList.remove('is-offline');
    currentFavBtn.classList.remove('is-fav');
    coverImageEl.classList.add('hidden');
    coverSvgEl.classList.remove('hidden');
    progressSlider.value = '0';
    progressSlider.disabled = false;
    updateSliderVisual(0);
    currentTimeEl.textContent = '0:00';
    totalTimeEl.textContent = '0:00';
    setStatusText(t('stopped'), false);
    updatePlayPauseUI(false);
    document.title = t('brand');
  }

  function updateTrackDisplay() {
    if (!currentTrack) {
      resetEmptyPlayerUI();
      return;
    }
    currentTitleEl.textContent = currentTrack.title;
    currentArtistEl.textContent = currentTrack.artist;
    trackCounterEl.textContent = t('trackCounter')(currentIndex + 1, Math.max(playQueue.length, 1));
    document.title = currentTrack.title + ' — ' + t('brand');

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
    progressSlider.disabled = Boolean(currentTrack.isLive);
    if (currentTrack.isLive) {
      totalTimeEl.textContent = t('liveShort');
      updateSliderVisual(100);
    }

    if (downloadingIds.has(currentTrack.id)) {
      sourcePillEl.textContent = t('downloading');
      sourcePillEl.classList.remove('is-offline');
    } else if (cachedIds.has(currentTrack.id)) {
      sourcePillEl.textContent = t('offlineSaved');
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
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined' || !currentTrack) return;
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
        album: t('brand'),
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
    totalTimeEl.textContent = track.isLive ? t('liveShort') : track.duration ? formatTime(track.duration) : '0:00';
    updateTrackDisplay();
    renderPlaylist();
    if (shouldPlay) startPlayback();
    else audio.load();
  }

  async function loadTrackObject(track, shouldPlay) {
    if (!track) return;
    currentTrack = track;
    if (!track.isLive && cachedIds.has(track.id)) {
      const blob = await idbGetBlob(track.id);
      if (blob) {
        revokeActiveBlob();
        activeBlobUrl = URL.createObjectURL(blob);
        audio.src = activeBlobUrl;
        progressSlider.value = '0';
        updateSliderVisual(0);
        currentTimeEl.textContent = '0:00';
        totalTimeEl.textContent = track.duration ? formatTime(track.duration) : '0:00';
        updateTrackDisplay();
        renderPlaylist();
        if (shouldPlay) startPlayback();
        else audio.load();
        return;
      }
    }
    setAudioSourceSync(track, shouldPlay);
  }

  async function loadTrack(index, shouldPlay) {
    if (!playQueue.length) return;
    currentIndex = (index + playQueue.length) % playQueue.length;
    await loadTrackObject(playQueue[currentIndex], shouldPlay);
  }

  function startPlayback() {
    hasStartedOnce = true;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
        setStatusText(t('tapPlay'), false);
        updatePlayPauseUI(false);
        updateMediaSessionPlaybackState('paused');
        renderPlaylist();
      });
    }
  }

  function playFromList(list, index) {
    if (!list || !list.length) return;
    playQueue = list.slice();
    shuffleBag = [];
    const target = playQueue[index];
    hasStartedOnce = true;
    if (currentTrack && target && currentTrack.id === target.id && audio.src) {
      if (audio.paused) startPlayback();
      else if (!target.isLive) audio.currentTime = 0;
      return;
    }
    loadTrack(index, true);
  }

  function playPrevious() {
    if (!playQueue.length) return;
    loadTrack(getPrevIndexForQueue(), hasStartedOnce || !audio.paused);
  }

  function playNext(forcePlay) {
    // Сначала проверяем очередь «Играть следующим»!
    if (upNextQueue.length > 0) {
      const nextQueued = upNextQueue.shift();
      updateQueuePill();
      loadTrackObject(nextQueued, Boolean(forcePlay || hasStartedOnce || !audio.paused));
      return;
    }
    if (!playQueue.length) return;
    loadTrack(getNextIndexForQueue(), Boolean(forcePlay || hasStartedOnce || !audio.paused));
  }

  function togglePlayPause() {
    if (!audio.src) {
      if (playQueue.length > 0) loadTrack(currentIndex, true);
      return;
    }
    if (audio.paused || audio.ended) startPlayback();
    else audio.pause();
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
  currentFavBtn.addEventListener('click', () => toggleFavorite(currentTrack));
  currentAddPlBtn.addEventListener('click', () => openAddToPlaylistModal(currentTrack));

  orderSeqBtn.addEventListener('click', () => setOrderMode('sequential'));
  orderShuffleBtn.addEventListener('click', () => setOrderMode('shuffle'));

  queuePillEl.addEventListener('click', () => {
    renderQueueModal();
    queueModal.classList.remove('hidden');
  });
  queueCloseBtn.addEventListener('click', () => queueModal.classList.add('hidden'));
  queueModal.addEventListener('click', (e) => {
    if (e.target === queueModal) queueModal.classList.add('hidden');
  });
  queueClearBtn.addEventListener('click', () => {
    upNextQueue = [];
    updateQueuePill();
    renderQueueModal();
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    searchAllCatalogs(searchInput.value);
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  addLocalBtn.addEventListener('click', () => localFileInput.click());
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

  // События плейлистов
  createPlaylistBtn.addEventListener('click', () => {
    trackPendingPlaylistAdd = null;
    openPlaylistEditor(null);
  });
  backToPlaylistsBtn.addEventListener('click', () => {
    openedPlaylistId = null;
    renderPlaylistsView();
  });
  plPlayAllBtn.addEventListener('click', () => {
    const opened = getOpenedPlaylist();
    if (opened && opened.tracks && opened.tracks.length > 0) {
      playFromList(opened.tracks, 0);
    }
  });
  plEditBtn.addEventListener('click', () => {
    const opened = getOpenedPlaylist();
    if (opened) openPlaylistEditor(opened);
  });
  plDeleteBtn.addEventListener('click', async () => {
    const opened = getOpenedPlaylist();
    if (!opened) return;
    playlists = playlists.filter((p) => p.id !== opened.id);
    openedPlaylistId = null;
    await persistAccountPlaylists();
    renderPlaylistsView();
  });

  plEditorCloseBtn.addEventListener('click', closePlaylistEditor);
  plEditorModal.addEventListener('click', (e) => {
    if (e.target === plEditorModal) closePlaylistEditor();
  });
  plEditorForm.addEventListener('submit', savePlaylistEditor);
  plAvatarChooseBtn.addEventListener('click', () => plAvatarInput.click());
  plAvatarInput.addEventListener('change', async () => {
    const file = plAvatarInput.files && plAvatarInput.files[0];
    if (!file) return;
    const dataUrl = await compressAvatarFile(file);
    if (dataUrl) {
      draftAvatarDataUrl = dataUrl;
      renderAvatarEl(plAvatarPreviewEl, draftAvatarDataUrl);
      plAvatarClearBtn.classList.remove('hidden');
    }
    plAvatarInput.value = '';
  });
  plAvatarClearBtn.addEventListener('click', () => {
    draftAvatarDataUrl = null;
    renderAvatarEl(plAvatarPreviewEl, null);
    plAvatarClearBtn.classList.add('hidden');
  });

  addToPlCloseBtn.addEventListener('click', () => addToPlModal.classList.add('hidden'));
  addToPlModal.addEventListener('click', (e) => {
    if (e.target === addToPlModal) addToPlModal.classList.add('hidden');
  });
  pickerCreateNewBtn.addEventListener('click', () => {
    addToPlModal.classList.add('hidden');
    openPlaylistEditor(null);
  });

  // События Настроек
  settingsMenuBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  settingsCloseBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.add('hidden');
  });
  themeOptionBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice));
  });
  langOptionBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyLang(btn.dataset.langChoice));
  });

  // События Admin
  adminMenuBtn.addEventListener('click', openAdminModal);
  adminCloseBtn.addEventListener('click', () => adminModal.classList.add('hidden'));
  adminModal.addEventListener('click', (e) => {
    if (e.target === adminModal) adminModal.classList.add('hidden');
  });
  adminLoginForm.addEventListener('submit', handleAdminLogin);
  adminLogoutBtn.addEventListener('click', handleAdminLogout);
  b2UploadBtn.addEventListener('click', () => b2UploadInput.click());
  b2UploadInput.addEventListener('change', () => {
    handleB2Upload(b2UploadInput.files);
    b2UploadInput.value = '';
  });
  b2RefreshBtn.addEventListener('click', () => {
    b2UploadStatus.classList.remove('hidden');
    b2UploadStatus.textContent = t('loading');
    fetchB2Tracks().then(() => {
      b2UploadStatus.textContent = t('filesInFolder')(b2Tracks.length);
    });
  });

  coverImageEl.addEventListener('error', () => {
    coverImageEl.classList.add('hidden');
    coverSvgEl.classList.remove('hidden');
  });

  // Перемотка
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

  // --- События <audio> ---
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
    setStatusText(currentTrack && currentTrack.isLive ? t('live') : t('playing'), true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionMetadata();
    updateMediaSessionPosition(true);
    renderPlaylist();
  });

  audio.addEventListener('pause', () => {
    if (!audio.ended) {
      setStatusText(t('paused'), false);
      updatePlayPauseUI(false);
      updateMediaSessionPlaybackState('paused');
      updateMediaSessionPosition(true);
      renderPlaylist();
    }
  });

  audio.addEventListener('waiting', () => setStatusText(t('loading'), false));

  audio.addEventListener('playing', () => {
    setStatusText(currentTrack && currentTrack.isLive ? t('live') : t('playing'), true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('seeked', () => updateMediaSessionPosition(true));

  // Автопереход: сначала очередь «Играть следующим», затем Подряд/Вразброс
  audio.addEventListener('ended', () => {
    if (!hasStartedOnce) return;
    if (upNextQueue.length > 0) {
      const nextQueued = upNextQueue.shift();
      updateQueuePill();
      currentTrack = nextQueued;
      setAudioSourceSync(nextQueued, true);
      return;
    }
    if (!playQueue.length) return;
    if (orderMode === 'shuffle') {
      currentIndex = getNextIndexForQueue();
      currentTrack = playQueue[currentIndex];
      setAudioSourceSync(currentTrack, true);
    } else if (currentIndex < playQueue.length - 1) {
      currentIndex += 1;
      currentTrack = playQueue[currentIndex];
      setAudioSourceSync(currentTrack, true);
    } else {
      setStatusText(t('finished'), false);
      updatePlayPauseUI(false);
      updateMediaSessionPlaybackState('paused');
      renderPlaylist();
    }
  });

  audio.addEventListener('error', () => {
    setStatusText(t('streamError'), false);
    updatePlayPauseUI(false);
    updateMediaSessionPlaybackState('paused');
  });

  // Media Session API
  function setupMediaSessionHandlers() {
    if (!('mediaSession' in navigator)) return;
    const actions = [
      ['play', () => startPlayback()],
      ['pause', () => audio.pause()],
      ['previoustrack', () => { hasStartedOnce = true; playPrevious(); }],
      ['nexttrack', () => { hasStartedOnce = true; playNext(true); }],
      ['seekto', (d) => {
        if (!d || typeof d.seekTime !== 'number' || (currentTrack && currentTrack.isLive)) return;
        audio.currentTime = d.seekTime;
        updateMediaSessionPosition(true);
      }],
      ['seekbackward', (d) => {
        if (currentTrack && currentTrack.isLive) return;
        audio.currentTime = Math.max(0, audio.currentTime - ((d && d.seekOffset) || 10));
        updateMediaSessionPosition(true);
      }],
      ['seekforward', (d) => {
        if (currentTrack && currentTrack.isLive) return;
        const off = (d && d.seekOffset) || 10;
        const max = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + off;
        audio.currentTime = Math.min(max, audio.currentTime + off);
        updateMediaSessionPosition(true);
      }],
    ];
    for (const [action, handler] of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (_) {}
    }
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  async function init() {
    applyTheme(loadTheme());
    applyLang(lang);
    setupMediaSessionHandlers();
    updateOrderModeUI();
    const keys = await idbListKeys();
    cachedIds = new Set(keys);
    updateTabCounters();
    playQueue = getLibraryTracks();
    if (playQueue.length > 0) {
      loadTrack(0, false);
    } else {
      currentTrack = null;
      resetEmptyPlayerUI();
      switchTab('library');
    }
    await checkAdminSession();
    await loadAccountPlaylists();
    if (adminAuthed) {
      await fetchB2Tracks();
    }
  }

  init();
})();
