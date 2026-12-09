(() => {
  'use strict';

  const TRACKS = [
    {
      title: 'Прыгну со скалы',
      artist: 'Король и Шут',
      src: 'audio/01-prygnu-so-skaly.mp3',
    },
    {
      title: 'Лесник',
      artist: 'Король и Шут',
      src: 'audio/02-lesnik.mp3',
    },
    {
      title: 'Кукла колдуна',
      artist: 'Король и Шут',
      src: 'audio/03-kukla-kolduna.mp3',
    },
  ];

  // Единственный HTML-элемент <audio> для стабильного фонового автоперехода (в том числе в iOS Safari)
  const audio = document.getElementById('audio-player');
  const currentTitleEl = document.getElementById('current-title');
  const currentArtistEl = document.getElementById('current-artist');
  const trackCounterEl = document.getElementById('track-counter');
  const statusEl = document.getElementById('playback-status');
  const coverArtEl = document.getElementById('cover-art');

  const progressSlider = document.getElementById('progress-slider');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');

  const prevBtn = document.getElementById('prev-btn');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const playPauseLabel = document.getElementById('play-pause-label');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const nextBtn = document.getElementById('next-btn');
  const playlistEl = document.getElementById('playlist');

  let currentIndex = 0;
  let hasStartedOnce = false;
  let isSeeking = false;
  let lastPositionSync = 0;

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
    coverArtEl.classList.toggle('is-playing', Boolean(isPlaying));
  }

  function updatePlayPauseUI(isPlaying) {
    playIcon.classList.toggle('hidden', isPlaying);
    pauseIcon.classList.toggle('hidden', !isPlaying);
    const label = isPlaying ? 'Пауза' : 'Воспроизвести';
    playPauseLabel.textContent = label;
    playPauseBtn.setAttribute('aria-label', label);
    playPauseBtn.setAttribute('title', label);
  }

  function renderPlaylist() {
    playlistEl.innerHTML = '';
    const isPlaying = !audio.paused && !audio.ended;

    TRACKS.forEach((track, index) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'playlist-item-btn' + (index === currentIndex ? ' is-active' : '');
      btn.setAttribute('aria-current', index === currentIndex ? 'true' : 'false');

      const indexBadge = document.createElement('span');
      indexBadge.className = 'track-index';
      indexBadge.textContent = String(index + 1);

      const info = document.createElement('span');
      info.className = 'track-item-info';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'track-item-title';
      titleSpan.textContent = track.title;

      const artistSpan = document.createElement('span');
      artistSpan.className = 'track-item-artist';
      artistSpan.textContent = track.artist;

      info.appendChild(titleSpan);
      info.appendChild(artistSpan);

      const stateSpan = document.createElement('span');
      stateSpan.className = 'track-item-state';
      if (index === currentIndex) {
        stateSpan.textContent = isPlaying ? 'Играет' : 'Выбран';
      }

      btn.appendChild(indexBadge);
      btn.appendChild(info);
      btn.appendChild(stateSpan);

      btn.addEventListener('click', () => {
        selectAndPlay(index);
      });

      li.appendChild(btn);
      playlistEl.appendChild(li);
    });
  }

  function updateTrackDisplay() {
    const track = TRACKS[currentIndex];
    currentTitleEl.textContent = track.title;
    currentArtistEl.textContent = track.artist;
    trackCounterEl.textContent = 'Трек ' + (currentIndex + 1) + ' из ' + TRACKS.length;
    document.title = track.title + ' — Веб-плеер';
    renderPlaylist();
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
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') {
      return;
    }
    const track = TRACKS[currentIndex];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'Демо музыкального веб-плеера',
        artwork: [
          { src: getAbsoluteUrl('icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: getAbsoluteUrl('icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch (_) {
      // Игнорируем ограничения конкретного браузера
    }
  }

  function updateMediaSessionPlaybackState(state) {
    if (!('mediaSession' in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.playbackState = state;
    } catch (_) {
      // Игнорируем
    }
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
    } catch (_) {
      // Игнорируем
    }
  }

  function loadTrack(index, shouldPlay) {
    currentIndex = (index + TRACKS.length) % TRACKS.length;
    const track = TRACKS[currentIndex];

    // Обновляем src на том же единственном элементе <audio>
    audio.src = track.src;

    progressSlider.value = '0';
    updateSliderVisual(0);
    currentTimeEl.textContent = '0:00';
    totalTimeEl.textContent = '0:00';
    updateTrackDisplay();

    if (shouldPlay) {
      startPlayback();
    } else {
      audio.load();
    }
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

  function selectAndPlay(index) {
    hasStartedOnce = true;
    if (index === currentIndex && audio.src) {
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
    // Если прослушано более 4 секунд, можно вернуть к началу трека, либо сразу на предыдущий;
    // для предсказуемости теста переходим сразу к предыдущему треку.
    const prevIndex = (currentIndex - 1 + TRACKS.length) % TRACKS.length;
    loadTrack(prevIndex, hasStartedOnce || !audio.paused);
  }

  function playNext(forcePlay) {
    const nextIndex = (currentIndex + 1) % TRACKS.length;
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

  // Обработчики кнопок
  playPauseBtn.addEventListener('click', togglePlayPause);
  prevBtn.addEventListener('click', () => {
    hasStartedOnce = true;
    playPrevious();
  });
  nextBtn.addEventListener('click', () => {
    hasStartedOnce = true;
    playNext(true);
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
    if (!isSeeking) {
      return;
    }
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

  // События элемента <audio>
  audio.addEventListener('loadedmetadata', () => {
    totalTimeEl.textContent = formatTime(audio.duration);
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('durationchange', () => {
    totalTimeEl.textContent = formatTime(audio.duration);
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('timeupdate', () => {
    if (isSeeking) {
      return;
    }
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
    setStatusText('Воспроизводится', true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionMetadata();
    updateMediaSessionPosition(true);
    renderPlaylist();
  });

  audio.addEventListener('pause', () => {
    if (!audio.ended) {
      setStatusText('На паузе', false);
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
    setStatusText('Воспроизводится', true);
    updatePlayPauseUI(true);
    updateMediaSessionPlaybackState('playing');
    updateMediaSessionPosition(true);
  });

  audio.addEventListener('seeked', () => {
    updateMediaSessionPosition(true);
  });

  // Автоматический переход к следующему треку (критично для теста при заблокированном экране)
  audio.addEventListener('ended', () => {
    if (!hasStartedOnce) {
      return;
    }
    if (currentIndex < TRACKS.length - 1) {
      // Синхронно переключаем src и сразу вызываем play() на том же <audio> элементе
      currentIndex += 1;
      const nextTrack = TRACKS[currentIndex];
      audio.src = nextTrack.src;
      progressSlider.value = '0';
      updateSliderVisual(0);
      currentTimeEl.textContent = '0:00';
      totalTimeEl.textContent = '0:00';
      updateTrackDisplay();
      startPlayback();
    } else {
      setStatusText('Плейлист завершён', false);
      updatePlayPauseUI(false);
      updateMediaSessionPlaybackState('paused');
      renderPlaylist();
    }
  });

  audio.addEventListener('error', () => {
    setStatusText('Ошибка загрузки трека', false);
    updatePlayPauseUI(false);
    updateMediaSessionPlaybackState('paused');
  });

  // Media Session API для экрана блокировки и системных элементов управления
  function setupMediaSessionHandlers() {
    if (!('mediaSession' in navigator)) {
      return;
    }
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
        if (!details || typeof details.seekTime !== 'number') {
          return;
        }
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
      } catch (_) {
        // Некоторые действия могут не поддерживаться в конкретном браузере
      }
    }
  }

  // Регистрация Service Worker для установки как веб-приложение
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {
        // Не критично для работы плеера
      });
    });
  }

  // Инициализация
  setupMediaSessionHandlers();
  loadTrack(0, false);
})();
