/* ========================================
   farfalla_LUNA — BGM
   スマートフォンでは、ページを移ると自動再生が止められるため、
   再生中のページ移動は「音を鳴らしている画面」を残したまま、
   その上に次のページを開く（SHELL）。
   PC は通常のページ移動で、続きから再生する。
======================================== */
document.addEventListener("DOMContentLoaded", () => {
  const bgm = document.getElementById("site-bgm");
  const toggle = document.getElementById("sound-toggle");
  const icon = document.getElementById("sound-icon");
  const label = document.getElementById("sound-label");
  if (!bgm || !toggle || !icon || !label) return;

  const root = document.documentElement;

  // ボタン表示
  const show = on => {
    toggle.setAttribute("aria-pressed", String(on));
    toggle.setAttribute("aria-label", on ? "BGMを停止" : "BGMを再生");
    icon.textContent = on ? "♫" : "♪";
    label.textContent = on ? "SOUND ON" : "SOUND OFF";
    toggle.classList.toggle("is-playing", on);
  };

  /* ---------- SHELL の中で開かれたページ：音は外側の画面が鳴らす ---------- */
  let shell = null;
  try { shell = window.parent !== window && window.parent.lunaShell || null; } catch (e) { shell = null; }
  if (shell) {
    bgm.removeAttribute("src");
    bgm.load();
    show(shell.isPlaying());
    shell.attach(show, location.href, document.title);
    toggle.addEventListener("click", () => shell.toggle());
    return;
  }

  /* ---------- 通常のページ ---------- */
  const KEY = "luna-bgm-state";
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { saved = null; }

  let playing = false;
  let wanted = !!(saved && saved.isPlaying);         // 前のページで鳴っていたか
  let notify = null;                                 // SHELL の中のページのボタン表示

  bgm.volume = saved && Number.isFinite(saved.volume) ? saved.volume : 0.25;
  const restore = () => { if (saved && Number.isFinite(saved.currentTime)) bgm.currentTime = saved.currentTime; };
  if (bgm.readyState >= 1) restore();
  else bgm.addEventListener("loadedmetadata", restore, { once: true });

  const save = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        currentTime: bgm.currentTime, volume: bgm.volume, isPlaying: playing || wanted
      }));
    } catch (e) {}
  };
  const update = () => {
    show(playing);
    if (notify) { try { notify(playing); } catch (e) { notify = null; } }
  };
  const play = async () => {
    try { await bgm.play(); playing = true; wanted = false; }
    catch (e) { playing = false; }                   // 許可されなければ、最初のタップを待つ
    update(); save();
  };
  const stop = () => { bgm.pause(); playing = false; wanted = false; update(); save(); };
  const flip = () => (playing ? stop() : play());

  toggle.addEventListener("click", flip);
  bgm.addEventListener("play", () => { playing = true; update(); });
  bgm.addEventListener("pause", () => { playing = false; update(); });
  window.addEventListener("pagehide", save);
  update();

  // 自動で続きを再生。止められたら、最初に画面へ触れたときに再開する
  if (wanted) {
    play();
    const types = ["click", "touchend", "keydown"];
    const resume = e => {
      if (e.target instanceof Element && e.target.closest("#sound-toggle")) return;
      if (wanted && !playing) play();
      if (!wanted) types.forEach(t => document.removeEventListener(t, resume, true));
    };
    types.forEach(t => document.addEventListener(t, resume, true));
  }

  /* ---------- SHELL（スマートフォン・タブレットのみ） ---------- */
  if (!window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;

  let frame = null;
  const homeTitle = document.title;

  const open = url => {
    if (frame) frame.remove();
    frame = document.createElement("iframe");
    frame.src = url;
    frame.title = "farfalla_LUNA";
    frame.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100vh;height:100dvh;border:0;margin:0;z-index:2147483000;background:#030817;opacity:0;transition:opacity .5s ease";
    document.body.appendChild(frame);
    const f = frame;
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = "1"; }));
    root.classList.add("luna-shell");                // 下の画面の描画を休ませる
    root.style.overflow = "hidden";
  };
  const close = () => {
    if (!frame) return;
    frame.remove(); frame = null; notify = null;
    root.classList.remove("luna-shell", "page-leaving");
    root.style.overflow = "";
    document.title = homeTitle;
    update();
  };

  window.lunaShell = {
    isPlaying: () => playing,
    toggle: flip,
    attach: (fn, url, title) => {                    // 中のページが開くたびに呼ばれる
      notify = fn;
      document.title = title;
      if (frame) frame.title = title;
      try { history.replaceState({ lunaShell: true }, "", url); } catch (e) {}
    }
  };

  // 再生中にサイト内のページへ移るときだけ、上に重ねて開く
  document.addEventListener("click", e => {
    if (!playing || frame || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    let to;
    try { to = new URL(a.href, location.href); } catch (err) { return; }
    if (to.origin !== location.origin || !/\.html$/.test(to.pathname) || to.pathname === location.pathname) return;
    try { history.pushState({ lunaShell: true }, "", to.href); } catch (err) { return; }
    e.preventDefault();
    e.stopImmediatePropagation();
    open(to.href);
  }, true);

  window.addEventListener("popstate", e => {
    if (e.state && e.state.lunaShell) { if (!frame) open(location.href); }
    else close();
  });
});
