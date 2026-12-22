(() => {
  const DEFAULTS = {
    speeds: [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5],
    keyUp: ']',
    keyDown: '[',
    keyReset: '\\',
    boost1Key: 'z',
    boost1Speed: 2,
    boost2Key: 'x',
    boost2Speed: 2.5,
  };

  let settings = { ...DEFAULTS };
  let SPEEDS = [...DEFAULTS.speeds];
  let BOOST_KEYS = {
    [DEFAULTS.boost1Key]: DEFAULTS.boost1Speed,
    [DEFAULTS.boost2Key]: DEFAULTS.boost2Speed,
  };

  const DRAG_THRESHOLD = 10;

  let isMouseDown = false;
  let isDragging = false;
  let startX = 0;
  let activeVideo = null;
  let activePlayer = null;
  let dragHud = null;
  let hudLabel = null;
  let stepSegments = [];
  let badge = null;
  let popover = null;
  let hideDragHudTimeout = null;
  let hideBadgeTimeout = null;

  let lockedSpeed = 1;
  let boostKeyHeld = null;
  let preBoostSpeed = 1;
  let isInternalUpdate = false;
  let attachedVideo = null;
  let lastUrl = location.href;

  function applySettings(newSettings) {
    settings = { ...DEFAULTS, ...newSettings };
    SPEEDS =
      Array.isArray(settings.speeds) && settings.speeds.length > 0
        ? settings.speeds
        : [...DEFAULTS.speeds];

    BOOST_KEYS = {};
    if (settings.boost1Key) {
      BOOST_KEYS[settings.boost1Key.toLowerCase()] = Number(settings.boost1Speed) || 2;
    }
    if (settings.boost2Key) {
      BOOST_KEYS[settings.boost2Key.toLowerCase()] = Number(settings.boost2Speed) || 2.5;
    }

    if (dragHud) {
      dragHud.remove();
      dragHud = null;
      hudLabel = null;
      stepSegments = [];
    }
    if (popover) {
      renderPopoverButtons();
    }
  }

  chrome.storage.sync.get(DEFAULTS, (items) => {
    applySettings(items);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    const updated = { ...settings };
    Object.keys(changes).forEach((key) => {
      updated[key] = changes[key].newValue;
    });
    applySettings(updated);
  });

  function formatSpeed(speed) {
    return `${speed}x`;
  }

  function isShortsPage() {
    return location.pathname.startsWith('/shorts/');
  }

  function getPlayerContainer(video) {
    if (isShortsPage()) {
      return (
        video.closest('ytd-reel-video-renderer[is-active] #player-container') ||
        video.closest('#shorts-player') ||
        video.closest('.html5-video-player') ||
        video.parentElement
      );
    }
    return video.closest('#movie_player, .html5-video-player') || video.parentElement;
  }

  function getActivePageVideo() {
    if (isShortsPage()) {
      return (
        document.querySelector('ytd-reel-video-renderer[is-active] video') ||
        document.querySelector('#shorts-player video') ||
        document.querySelector('video')
      );
    }
    return (
      document.querySelector('#movie_player video') ||
      document.querySelector('.html5-video-player video') ||
      document.querySelector('video')
    );
  }

  function findYouTubeVideo(x, y) {
    const elements = document.elementsFromPoint(x, y);
    for (const el of elements) {
      if (el.tagName === 'VIDEO') return el;
      if (
        el.id === 'movie_player' ||
        el.id === 'shorts-player' ||
        el.id === 'player-container' ||
        (el.classList && el.classList.contains('html5-video-player'))
      ) {
        const video = el.querySelector('video');
        if (video) return video;
      }
    }
    return null;
  }

  function closePopover() {
    if (popover) {
      popover.classList.remove('csd-open');
    }
  }

  function renderPopoverButtons() {
    if (!popover) return;
    popover.innerHTML = '';

    SPEEDS.forEach((speed) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'csd-popover-btn';
      btn.textContent = formatSpeed(speed);
      if (speed === lockedSpeed) {
        btn.classList.add('csd-active');
      }

      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('mousedown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const video = getActivePageVideo();
        if (!video) return;
        const container = getPlayerContainer(video);
        boostKeyHeld = null;
        applySpeed(video, container, speed, speed === 1);
        closePopover();
      });

      popover.appendChild(btn);
    });
  }

  function getPopover(player) {
    if (!popover || !player.contains(popover)) {
      if (popover) popover.remove();
      popover = document.createElement('div');
      popover.className = 'csd-popover';
      popover.addEventListener('pointerdown', (e) => e.stopPropagation());
      popover.addEventListener('mousedown', (e) => e.stopPropagation());
      popover.addEventListener('click', (e) => e.stopPropagation());
      popover.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      renderPopoverButtons();
      player.appendChild(popover);
    }
    return popover;
  }

  function getBadge(player) {
    if (!badge || !player.contains(badge)) {
      if (badge) badge.remove();
      badge = document.createElement('div');
      badge.className = 'csd-corner-badge';
      badge.title = 'Left-click: reset to 1x | Right-click: pick speed';

      badge.addEventListener('pointerdown', (e) => e.stopPropagation());
      badge.addEventListener('mousedown', (e) => e.stopPropagation());
      badge.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        closePopover();
        const video = getActivePageVideo();
        if (!video) return;
        const container = getPlayerContainer(video);
        boostKeyHeld = null;
        applySpeed(video, container, 1, true);
        const pos = getHudCenterForPlayer(container);
        showDragHud(1, pos.x, pos.y);
        hideDragHud(500);
      });

      badge.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const pop = getPopover(player);
        renderPopoverButtons();
        pop.classList.toggle('csd-open');
      });

      player.appendChild(badge);
    }
    return badge;
  }

  function updateCornerBadge(player, speed, tempShow = false) {
    if (!player) return;
    const el = getBadge(player);
    el.textContent = formatSpeed(speed);
    clearTimeout(hideBadgeTimeout);

    if (popover && popover.classList.contains('csd-open')) {
      renderPopoverButtons();
    }

    if (speed > 1) {
      el.classList.add('csd-visible');
    } else if (tempShow) {
      el.classList.add('csd-visible');
      hideBadgeTimeout = setTimeout(() => {
        if (!popover || !popover.classList.contains('csd-open')) {
          el.classList.remove('csd-visible');
        }
      }, 900);
    } else {
      closePopover();
      el.classList.remove('csd-visible');
    }
  }

  function getDragHud() {
    if (!dragHud) {
      dragHud = document.createElement('div');
      dragHud.className = 'csd-drag-hud';

      hudLabel = document.createElement('div');
      hudLabel.className = 'csd-hud-label';

      const bar = document.createElement('div');
      bar.className = 'csd-step-bar';

      stepSegments = SPEEDS.map(() => {
        const seg = document.createElement('div');
        seg.className = 'csd-step-segment';
        bar.appendChild(seg);
        return seg;
      });

      dragHud.appendChild(hudLabel);
      dragHud.appendChild(bar);
      document.documentElement.appendChild(dragHud);
    }
    return dragHud;
  }

  function showDragHud(speed, x, y) {
    const el = getDragHud();
    const activeIndex = SPEEDS.indexOf(speed);

    hudLabel.textContent = formatSpeed(speed);
    stepSegments.forEach((seg, idx) => {
      seg.classList.toggle('csd-filled', activeIndex >= 0 && idx < activeIndex);
      seg.classList.toggle('csd-active', idx === activeIndex);
    });

    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.classList.add('csd-visible');
    clearTimeout(hideDragHudTimeout);
  }

  function hideDragHud(delay = 250) {
    clearTimeout(hideDragHudTimeout);
    hideDragHudTimeout = setTimeout(() => {
      if (dragHud) dragHud.classList.remove('csd-visible');
    }, delay);
  }

  function isControlElement(target) {
    return !!target.closest(
      '.csd-corner-badge, .csd-popover, button, a, input, [role="slider"], .ytp-progress-bar, .ytp-chrome-bottom, .ytp-popup, ytd-reel-player-overlay-renderer #actions'
    );
  }

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      target.isContentEditable ||
      !!target.closest('[contenteditable="true"]')
    );
  }

  function speedFromPosition(clientX, player) {
    const rect = player.getBoundingClientRect();
    const usableStart = rect.left + rect.width * 0.04;
    const usableWidth = rect.width * 0.92;
    const ratio = Math.max(0, Math.min(1, (clientX - usableStart) / usableWidth));
    const index = Math.round(ratio * (SPEEDS.length - 1));
    return SPEEDS[index];
  }

  function attachRateGuard(video, player) {
    if (attachedVideo === video) return;
    attachedVideo = video;

    video.addEventListener('ratechange', () => {
      if (isInternalUpdate) return;

      if (isDragging || video.playbackRate !== lockedSpeed) {
        isInternalUpdate = true;
        video.playbackRate = lockedSpeed;
        updateCornerBadge(player, lockedSpeed);
        isInternalUpdate = false;
      }
    });
  }

  function applySpeed(video, player, speed, isReset = false) {
    lockedSpeed = speed;
    attachRateGuard(video, player);

    isInternalUpdate = true;
    if (video.playbackRate !== speed) {
      video.playbackRate = speed;
    }
    isInternalUpdate = false;

    updateCornerBadge(player, speed, isReset);
  }

  function stepSpeed(video, player, direction) {
    let currentIndex = SPEEDS.indexOf(lockedSpeed);
    if (currentIndex === -1) currentIndex = 0;

    const nextIndex = Math.max(0, Math.min(SPEEDS.length - 1, currentIndex + direction));
    const nextSpeed = SPEEDS[nextIndex];
    applySpeed(video, player, nextSpeed, nextSpeed === 1 && direction < 0);
    return nextSpeed;
  }

  function getHudCenterForPlayer(player) {
    const rect = player.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + 80,
    };
  }

  function resetForNewVideo() {
    closePopover();
    lockedSpeed = 1;
    boostKeyHeld = null;
    preBoostSpeed = 1;
    attachedVideo = null;

    const video = getActivePageVideo();
    if (!video) {
      if (badge) badge.classList.remove('csd-visible');
      return;
    }
    const player = getPlayerContainer(video);
    applySpeed(video, player, 1, false);
  }

  function releaseBoost() {
    if (!boostKeyHeld) return;
    boostKeyHeld = null;

    const video = getActivePageVideo();
    if (!video) return;

    const player = getPlayerContainer(video);
    applySpeed(video, player, preBoostSpeed, preBoostSpeed === 1);
    hideDragHud(120);
  }

  // Close popover when clicking anywhere outside
  window.addEventListener('click', (e) => {
    if (popover && !e.target.closest('.csd-popover') && !e.target.closest('.csd-corner-badge')) {
      closePopover();
    }
  });

  // Auto-reset to 1x when navigating to a new YouTube video or Short
  window.addEventListener('yt-navigate-finish', () => {
    lastUrl = location.href;
    setTimeout(resetForNewVideo, 150);
  });

  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      resetForNewVideo();
    }
  }, 400);

  // Shift + Mouse Wheel support over the video player
  window.addEventListener(
    'wheel',
    (e) => {
      if (!e.shiftKey) return;

      const video = findYouTubeVideo(e.clientX, e.clientY);
      if (!video) return;

      e.preventDefault();
      e.stopPropagation();

      const player = getPlayerContainer(video);
      const direction = e.deltaY < 0 ? 1 : -1;
      const nextSpeed = stepSpeed(video, player, direction);

      showDragHud(nextSpeed, e.clientX, e.clientY);
      hideDragHud(500);
    },
    { passive: false, capture: true }
  );

  // Keyboard shortcuts and hold-to-boost keys
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || isTypingTarget(e.target)) return;

      if (e.key === 'Escape') {
        closePopover();
        return;
      }

      const keyLower = e.key.toLowerCase();

      if (Object.prototype.hasOwnProperty.call(BOOST_KEYS, keyLower)) {
        if (e.repeat) return;
        const video = getActivePageVideo();
        if (!video) return;

        const player = getPlayerContainer(video);
        if (!boostKeyHeld) {
          preBoostSpeed = lockedSpeed;
        }
        boostKeyHeld = keyLower;
        const boostSpeed = BOOST_KEYS[keyLower];

        e.preventDefault();
        e.stopPropagation();

        applySpeed(video, player, boostSpeed, false);
        const pos = getHudCenterForPlayer(player);
        showDragHud(boostSpeed, pos.x, pos.y);
        return;
      }

      if (e.key !== settings.keyUp && e.key !== settings.keyDown && e.key !== settings.keyReset) {
        return;
      }

      const video = getActivePageVideo();
      if (!video) return;

      const player = getPlayerContainer(video);
      let nextSpeed = lockedSpeed;
      let isReset = false;

      if (e.key === settings.keyUp) {
        nextSpeed = stepSpeed(video, player, 1);
      } else if (e.key === settings.keyDown) {
        nextSpeed = stepSpeed(video, player, -1);
      } else if (e.key === settings.keyReset) {
        nextSpeed = 1;
        isReset = true;
        applySpeed(video, player, nextSpeed, isReset);
      }

      e.preventDefault();
      e.stopPropagation();

      const pos = getHudCenterForPlayer(player);
      showDragHud(nextSpeed, pos.x, pos.y);
      hideDragHud(600);
    },
    true
  );

  window.addEventListener(
    'keyup',
    (e) => {
      if (e.key.toLowerCase() === boostKeyHeld) {
        releaseBoost();
      }
    },
    true
  );

  window.addEventListener('blur', releaseBoost);

  // Block YouTube's built-in "hold left-click for 2x" timer
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || isControlElement(e.target)) return;
      const video = findYouTubeVideo(e.clientX, e.clientY);
      if (!video) return;

      e.stopPropagation();
    },
    true
  );

  window.addEventListener(
    'mousedown',
    (e) => {
      if (isControlElement(e.target)) return;

      const video = findYouTubeVideo(e.clientX, e.clientY);
      if (!video) return;

      closePopover();
      const player = getPlayerContainer(video);
      attachRateGuard(video, player);

      // Middle-click reset (button === 1)
      if (e.button === 1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        boostKeyHeld = null;
        applySpeed(video, player, 1, true);
        showDragHud(1, e.clientX, e.clientY);
        hideDragHud(500);
        return;
      }

      // Left-click drag start (button === 0)
      if (e.button !== 0) return;
      e.stopPropagation();
      isMouseDown = true;
      isDragging = false;
      activeVideo = video;
      activePlayer = player;
      startX = e.clientX;
    },
    true
  );

  window.addEventListener(
    'mousemove',
    (e) => {
      if (!isMouseDown || !activeVideo || !activePlayer) return;

      if (!isDragging && Math.abs(e.clientX - startX) > DRAG_THRESHOLD) {
        isDragging = true;
        document.documentElement.classList.add('csd-dragging');
      }

      if (isDragging) {
        const newSpeed = speedFromPosition(e.clientX, activePlayer);
        applySpeed(activeVideo, activePlayer, newSpeed);
        showDragHud(newSpeed, e.clientX, e.clientY);
      }
    },
    true
  );

  window.addEventListener(
    'mouseup',
    () => {
      if (!isMouseDown) return;
      isMouseDown = false;
      document.documentElement.classList.remove('csd-dragging');

      const targetVideo = activeVideo;
      const targetPlayer = activePlayer;
      const wasDragging = isDragging;

      // Suppress YouTube's native click so it neither pauses after a drag nor double-toggles
      const suppressClick = (clickEvent) => {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();
        clickEvent.stopImmediatePropagation();
      };
      window.addEventListener('click', suppressClick, { capture: true, once: true });
      setTimeout(() => {
        window.removeEventListener('click', suppressClick, { capture: true });
      }, 60);

      if (wasDragging && targetVideo && targetPlayer) {
        hideDragHud(250);
        const targetSpeed = lockedSpeed;
        setTimeout(() => {
          applySpeed(targetVideo, targetPlayer, targetSpeed);
        }, 50);
      } else if (!wasDragging && targetVideo) {
        // Normal left-click: toggle play/pause cleanly
        if (targetVideo.paused) {
          targetVideo.play();
        } else {
          targetVideo.pause();
        }
      }

      isDragging = false;
      activeVideo = null;
      activePlayer = null;
    },
    true
  );
})();