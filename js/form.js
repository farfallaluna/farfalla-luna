document.addEventListener("DOMContentLoaded", () => {

    const form = document.querySelector(".contact-form");
  
    if (!form) return;
  
    const endpoint = "https://formspree.io/f/mrpqoqgr";
  
    const submitButton = form.querySelector(
      'button[type="submit"]'
    );
  
    // 送信結果の表示エリア
    const statusMessage = document.createElement("p");
  
    statusMessage.className = "form-status";
    statusMessage.setAttribute("role", "status");
    statusMessage.setAttribute("aria-live", "polite");
  
    form.appendChild(statusMessage);
  
    // フォーム送信
    form.addEventListener("submit", async (event) => {
  
      event.preventDefault();
  
      const originalText = submitButton.textContent;
  
      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
  
      statusMessage.textContent = "送信しています...";
      statusMessage.style.color = "#dce8ff";
  
      try {
  
        const response = await fetch(endpoint, {
          method: "POST",
          body: new FormData(form),
          headers: {
            Accept: "application/json"
          }
        });
  
        if (response.ok) {
  
          statusMessage.textContent =
            "お問い合わせを送信しました。ありがとうございます。";
  
          statusMessage.style.color = "#a8e6cf";
  
          form.reset();
  
        } else {
  
          throw new Error("送信に失敗しました。");
  
        }
  
      } catch (error) {
  
        statusMessage.textContent =
          "送信できませんでした。時間をおいて再度お試しください。";
  
        statusMessage.style.color = "#ffaaaa";
  
      } finally {
  
        submitButton.disabled = false;
        submitButton.textContent = originalText;
  
      }
  
    });
  
  });