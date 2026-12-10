
document.addEventListener("DOMContentLoaded", () => {

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // 動きを減らす設定では通常のページ遷移
    if (prefersReducedMotion) return;

    let isLeaving = false;

    // サイト内リンクを取得
    const links = document.querySelectorAll("a[href]");

    links.forEach((link) => {

        link.addEventListener("click", (event) => {

            const href = link.getAttribute("href");

            // 対象外のリンク
            if (
                !href ||
                href.startsWith("#") ||
                href.startsWith("mailto:") ||
                href.startsWith("tel:") ||
                link.hasAttribute("download") ||
                link.target === "_blank" ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey ||
                isLeaving
            ) {
                return;
            }

            let destination;

            try {
                destination = new URL(href, window.location.href);
            } catch {
                return;
            }

            // 外部サイトへのリンクは対象外
            if (destination.origin !== window.location.origin) {
                return;
            }

            // 同じページ内の移動は対象外
            if (
                destination.pathname === window.location.pathname &&
                destination.search === window.location.search
            ) {
                return;
            }

            event.preventDefault();

            isLeaving = true;

            // ページ離脱演出
            document.documentElement.classList.add("page-leaving");

            // 演出終了後に移動
            window.setTimeout(() => {
                window.location.href = destination.href;
            }, 850);

        });

    });

});