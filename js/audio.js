
document.addEventListener("DOMContentLoaded", () => {
    const bgm = document.getElementById("site-bgm");
    const toggle = document.getElementById("sound-toggle");
    const icon = document.getElementById("sound-icon");
    const label = document.getElementById("sound-label");
  
    if (!bgm || !toggle || !icon || !label) return;
  
    const STORAGE_KEY = "luna-bgm-state";
  
    let isPlaying = false;
    let savedState = null;
  
    // 前のページの状態を取得
    try {
      savedState = JSON.parse(
        sessionStorage.getItem(STORAGE_KEY)
      );
    } catch (error) {
      savedState = null;
    }
  
    // 初期音量
    bgm.volume = savedState?.volume ?? 0.25;
  
    // 前のページの再生位置を復元
    const restorePosition = () => {
      if (
        savedState &&
        Number.isFinite(savedState.currentTime)
      ) {
        bgm.currentTime = savedState.currentTime;
      }
    };
  
    if (bgm.readyState >= 1) {
      restorePosition();
    } else {
      bgm.addEventListener("loadedmetadata", restorePosition, {
        once: true
      });
    }
  
    // 状態を保存
function saveState() {
  savedState = {
    currentTime: bgm.currentTime,
    volume: bgm.volume,
    isPlaying: isPlaying
  };

  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(savedState)
  );
}
  
    // ボタン表示
    function updateButton() {
      toggle.setAttribute("aria-pressed", String(isPlaying));
      toggle.setAttribute(
        "aria-label",
        isPlaying ? "BGMを停止" : "BGMを再生"
      );
  
      icon.textContent = isPlaying ? "♫" : "♪";
      label.textContent = isPlaying ? "SOUND ON" : "SOUND OFF";
  
      toggle.classList.toggle("is-playing", isPlaying);
    }
  
    // 再生
    async function playBGM() {
      try {
        await bgm.play();
        isPlaying = true;
        updateButton();
        saveState();
      } catch (error) {
        isPlaying = false;
        updateButton();
        saveState();
        console.log("BGMの再生にはユーザー操作が必要です。");
      }
    }
  
    // 停止
    function stopBGM() {
      bgm.pause();
      isPlaying = false;
      updateButton();
      saveState();
    }
  
    // 前のページで再生中だった場合
    if (savedState?.isPlaying) {
      playBGM();
    } else {
      isPlaying = false;
      updateButton();
    }
  
    // ブラウザが再生を許可しなかった場合は
    // 最初のユーザー操作で再生する
    function startOnFirstInteraction(event) {
      if (event.target.closest("#sound-toggle")) return;
  
      if (isPlaying || !savedState?.isPlaying) return;
  
      playBGM();
  
      document.removeEventListener(
        "pointerdown",
        startOnFirstInteraction
      );
      document.removeEventListener(
        "keydown",
        startOnFirstInteraction
      );
    }
  
    document.addEventListener(
      "pointerdown",
      startOnFirstInteraction
    );
  
    document.addEventListener(
      "keydown",
      startOnFirstInteraction
    );
  
    // サウンドボタン
    toggle.addEventListener("click", () => {
      if (isPlaying) {
        stopBGM();
      } else {
        playBGM();
      }
    });
  
    // 再生状態を反映
    bgm.addEventListener("play", () => {
      isPlaying = true;
      updateButton();
    });
  
    bgm.addEventListener("pause", () => {
      isPlaying = false;
      updateButton();
    });
  
    // ページ移動・終了前に状態を保存
    window.addEventListener("pagehide", saveState);
  
    updateButton();
  });