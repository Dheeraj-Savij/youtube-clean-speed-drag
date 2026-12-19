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
      if (el.id === 'movie_player' || (el.classList && el.classList.contains('html5-video-player'))) {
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
    // Map cursor X across the player width (with a small 4% margin on left/right)
    const usableStart = rect.left + rect.width * 0.04;
    const usableWidth = rect.width * 0.92;
    const ratio = Math.max(0, Math.min(1, (clientX - usableStart) / usableWidth));
    const index = Math.round(ratio * (SPEEDS.length - 1));
    return SPEEDS[index];
  }

  function applySpeed(video, player, speed, isReset = false) {
    if (video.playbackRate !== speed) {
      video.playbackRate = speed;
    }
    updateCornerBadge(player, speed, isReset);
  }

  // Handle Left-Click drag start AND Middle-Click reset
  window.addEventListener(
    'mousedown',
    (e) => {
      if (isControlElement(e.target)) return;

      const video = findYouTubeVideo(e.clientX, e.clientY);
      if (!video) return;

      const player = getPlayerContainer(video);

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

      if (isDragging) {
        hideDragHud(250);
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