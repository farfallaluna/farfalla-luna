document.addEventListener("DOMContentLoaded", () => {

    const filterButtons = document.querySelectorAll(
      ".journal-categories [data-filter]"
    );
  
    const articles = document.querySelectorAll(
      ".journal-list article[data-category]"
    );
  
    const emptyMessage = document.getElementById("journal-empty");
  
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
  
      });
  
    });
  
  });  