/* ========================================
   farfalla_LUNA
   WORKS — FALLING WHITE LEAVES
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    // WORKSページ以外では動かさない
    if (!document.body.classList.contains("works")) return;

    // 動きを減らす設定の場合は実行しない
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const layer = document.createElement("div");
    layer.className = "works-leaf-layer";
    layer.setAttribute("aria-hidden", "true");

    const leafCount = 24;

    for (let i = 0; i < leafCount; i++) {
        const leaf = document.createElement("span");

        leaf.className = "works-leaf";

        leaf.style.setProperty("--left", `${Math.random() * 100}%`);
        leaf.style.setProperty("--size", `${8 + Math.random() * 10}px`);
        leaf.style.setProperty("--duration", `${12 + Math.random() * 13}s`);
        leaf.style.setProperty("--delay", `${-Math.random() * 25}s`);
        leaf.style.setProperty("--sway", `${30 + Math.random() * 70}px`);
        leaf.style.setProperty("--opacity", `${0.25 + Math.random() * 0.5}`);

        layer.appendChild(leaf);
    }

    document.body.appendChild(layer);

});