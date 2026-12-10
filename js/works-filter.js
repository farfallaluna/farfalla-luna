/* ========================================
   farfalla_LUNA
   WORKS — CATEGORY FILTER
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const filterButtons = document.querySelectorAll(
        ".works-filter [data-filter]"
    );

    const projects = document.querySelectorAll(
        ".works-gallery .work-project"
    );

    if (!filterButtons.length || !projects.length) return;

    filterButtons.forEach((button) => {

        button.addEventListener("click", () => {

            const selectedCategory = button.dataset.filter;

            // ボタンの選択状態を更新
            filterButtons.forEach((item) => {
                const isActive = item === button;

                item.classList.toggle("is-active", isActive);
                item.setAttribute("aria-pressed", String(isActive));
            });

            // 作品の表示・非表示を切り替え
            projects.forEach((project) => {

                const categories = (
                    project.dataset.category || ""
                ).split(/\s+/);

                const shouldShow =
                    selectedCategory === "all" ||
                    categories.includes(selectedCategory);

                project.hidden = !shouldShow;

            });

        });

    });

});