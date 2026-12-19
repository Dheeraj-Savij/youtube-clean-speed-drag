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

const els = {
  speeds: document.getElementById('speeds'),
  keyUp: document.getElementById('keyUp'),
  keyDown: document.getElementById('keyDown'),
  keyReset: document.getElementById('keyReset'),
  boost1Key: document.getElementById('boost1Key'),
  boost1Speed: document.getElementById('boost1Speed'),
  boost2Key: document.getElementById('boost2Key'),
  boost2Speed: document.getElementById('boost2Speed'),
  save: document.getElementById('save'),
  reset: document.getElementById('reset'),
  status: document.getElementById('status'),
};

function populateForm(data) {
  els.speeds.value = data.speeds.join(', ');
  els.keyUp.value = data.keyUp;
  els.keyDown.value = data.keyDown;
  els.keyReset.value = data.keyReset;
  els.boost1Key.value = data.boost1Key;
  els.boost1Speed.value = data.boost1Speed;
  els.boost2Key.value = data.boost2Key;
  els.boost2Speed.value = data.boost2Speed;
}

function showStatus(msg, isError = false) {
  els.status.style.color = isError ? '#f87171' : '#4ade80';
  els.status.textContent = msg;
  setTimeout(() => {
    els.status.textContent = '';
  }, 1800);
}

chrome.storage.sync.get(DEFAULTS, (items) => {
  populateForm(items);
});

els.save.addEventListener('click', () => {
  const parsedSpeeds = Array.from(
    new Set(
      els.speeds.value
        .split(',')
        .map((v) => parseFloat(v.trim()))
        .filter((v) => !Number.isNaN(v) && v >= 0.25 && v <= 4)
    )
  ).sort((a, b) => a - b);

  if (parsedSpeeds.length === 0) {
    showStatus('Enter at least one valid speed (0.25 to 4).', true);
    return;
  }

  const nextSettings = {
    speeds: parsedSpeeds,
    keyUp: els.keyUp.value.trim() || DEFAULTS.keyUp,
    keyDown: els.keyDown.value.trim() || DEFAULTS.keyDown,
    keyReset: els.keyReset.value.trim() || DEFAULTS.keyReset,
    boost1Key: (els.boost1Key.value.trim() || DEFAULTS.boost1Key).toLowerCase(),
    boost1Speed: Math.max(1, Math.min(4, parseFloat(els.boost1Speed.value) || DEFAULTS.boost1Speed)),
    boost2Key: (els.boost2Key.value.trim() || DEFAULTS.boost2Key).toLowerCase(),
    boost2Speed: Math.max(1, Math.min(4, parseFloat(els.boost2Speed.value) || DEFAULTS.boost2Speed)),
  };

  chrome.storage.sync.set(nextSettings, () => {
    populateForm(nextSettings);
    showStatus('Saved! Applies immediately.');
  });
});

els.reset.addEventListener('click', () => {
  chrome.storage.sync.set(DEFAULTS, () => {
    populateForm(DEFAULTS);
    showStatus('Reset to defaults.');
  });
});