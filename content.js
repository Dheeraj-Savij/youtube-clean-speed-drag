(() => {
  const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5];
  const DRAG_THRESHOLD = 10; // Pixels before drag activates

  let isMouseDown = false;
  let isDragging = false;
  let startX = 0;
  let activeVideo = null;
  let activePlayer = null;
  let dragHud = null;
  let badge = null;
  let hideDragHudTimeout = null;
  let hideBadgeTimeout = null;

  // Track the speed the user explicitly chose with our extension
  let lockedSpeed = 1;
  let isInternalUpdate = false;
  let attachedVideo = null;

  function formatSpeed(speed) {
    return `${speed}x`;
  }

  function getPlayerContainer(video) {
    return video.closest('#movie_player, .html5-video-player') || video.parentElement;
  }

  function getBadge(player) {
    if (!badge || !player.contains(badge)) {
      if (badge) badge.remove();
      badge = document.createElement('div');
      badge.className = 'csd-corner-badge';
      player.appendChild(badge);
    }
    return badge;
  }

  function updateCornerBadge(player, speed, tempShow = false) {
    const el = getBadge(player);
    el.textContent = formatSpeed(speed);
    clearTimeout(hideBadgeTimeout);

    if (speed > 1) {
      el.classList.add('csd-visible');
    } else if (tempShow) {
      el.classList.add('csd-visible');
      hideBadgeTimeout = setTimeout(() => {
        el.classList.remove('csd-visible');
      }, 900);
    } else {
      el.classList.remove('csd-visible');
    }
  }

  function getDragHud() {
    if (!dragHud) {
      dragHud = document.createElement('div');
      dragHud.className = 'csd-drag-hud';
      document.documentElement.appendChild(dragHud);
    }
    return dragHud;
  }

  function showDragHud(speed, x, y) {
    const el = getDragHud();
    el.textContent = formatSpeed(speed);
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

  function findYouTubeVideo(x, y) {
    const elements = document.elementsFromPoint(x, y);
    for (const el of elements) {
      if (el.tagName === 'VIDEO') return el;
      if (
        el.id === 'movie_player' ||
        (el.classList && el.classList.contains('html5-video-player'))
      ) {
        const video = el.querySelector('video');
        if (video) return video;
      }
    }
    return null;
  }

  function isControlElement(target) {
    return !!target.closest(
      'button, a, input, [role="slider"], .ytp-progress-bar, .ytp-chrome-bottom, .ytp-popup'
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

      // If YouTube's hold-for-2x or release reset tries to change the rate while dragging or while a speed is locked, force our locked speed back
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

  // Stop YouTube's built-in "hold left-click for 2x" timer from firing during a drag
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || isControlElement(e.target)) return;
      const video = findYouTubeVideo(e.clientX, e.clientY);
      if (!video) return;

      // Prevent YouTube's own pointerdown hold-to-2x handler from starting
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

      const player = getPlayerContainer(video);
      attachRateGuard(video, player);

      // Middle-click reset (button === 1)
      if (e.button === 1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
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

      if (isDragging && activeVideo && activePlayer) {
        hideDragHud(250);

        // Re-assert the chosen speed right after mouseup in case YouTube tries to reset it
        const targetVideo = activeVideo;
        const targetPlayer = activePlayer;
        const targetSpeed = lockedSpeed;
        setTimeout(() => {
          applySpeed(targetVideo, targetPlayer, targetSpeed);
        }, 50);

        // Prevent the release from pausing/playing the video
        const suppressClick = (clickEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          clickEvent.stopImmediatePropagation();
        };
        window.addEventListener('click', suppressClick, { capture: true, once: true });
        setTimeout(() => {
          window.removeEventListener('click', suppressClick, { capture: true });
        }, 60);
      }

      isDragging = false;
      activeVideo = null;
      activePlayer = null;
    },
    true
  );
})();