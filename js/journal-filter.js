document.addEventListener("DOMContentLoaded", () => {

    const filterButtons = document.querySelectorAll(
      ".journal-categories [data-filter]"
    );
  
    const articles = document.querySelectorAll(
      ".journal-list article[data-category]"
    );
  
    const emptyMessage = document.getElementById("journal-empty");

    // 記事のないカテゴリーは隠す（記事を追加すると自動で表示される）
    filterButtons.forEach((button) => {
        const category = button.dataset.filter;
        if (category === "all") return;
        const hasArticle = [...articles].some((article) =>
            article.dataset.category.split(" ").includes(category)
        );
        if (!hasArticle) button.style.display = "none";
    });
  
    filterButtons.forEach((button) => {
  
      button.addEventListener("click", (event) => {
  
        event.preventDefault();
  
        const selectedCategory = button.dataset.filter;
  
        let visibleCount = 0;
  
        // カテゴリーの選択状態を更新
        filterButtons.forEach((item) => {
          const isActive = item === button;
  
          item.classList.toggle("is-active", isActive);
          item.setAttribute("aria-pressed", String(isActive));
        });
  
        // 記事を絞り込む
        articles.forEach((article) => {
  
          const categories = article.dataset.category.split(" ");
  
          const shouldShow =
            selectedCategory === "all" ||
            categories.includes(selectedCategory);
  
          article.hidden = !shouldShow;
  
          if (shouldShow) {
            visibleCount++;
          }
  
        });
  
        // 該当記事がない場合
        if (emptyMessage) {
          emptyMessage.hidden = visibleCount !== 0;
        }

        // 押した直後に結果が見える位置まで動かす
        const bar = document.querySelector(".journal-categories");
        const header = document.querySelector(".site-header");
        if (bar && header) {
          const fixed = getComputedStyle(header).position === "fixed" ? header.offsetHeight : 0;
          const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({
            top: bar.getBoundingClientRect().top + window.scrollY - fixed - 14,
            behavior: reduce ? "auto" : "smooth"
          });
        }
  
      });
  
    });
  
  });  