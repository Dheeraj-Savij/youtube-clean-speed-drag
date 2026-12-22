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
      // Do NOT call e.stopPropagation() here so normal clicks still pause/unpause
      if (e.button !== 0) return;
      isMouseDown = true;
      isDragging = false;
      activeVideo = video;
      activePlayer = player;
      startX = e.clientX;
    },
    true
  );