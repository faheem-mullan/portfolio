export function initContactToast() {
  const sayHiLink = document.querySelector("[data-say-hi]");
  const toast = document.querySelector("#toast");
  if (!sayHiLink || !toast) return;

  const emailAddress = "faheem.s.v1@gmail.com";
  let toastTimer = 0;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  }

  sayHiLink.addEventListener("click", () => {
    showToast("Opening Gmail…");
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      showToast(`Opening Gmail • Copy ${emailAddress} manually`);
      return;
    }

    try {
      navigator.clipboard.writeText(emailAddress).then(
        () => showToast("Opening Gmail • Email copied to clipboard"),
        () => showToast(`Opening Gmail • Copy ${emailAddress} manually`)
      );
    } catch {
      showToast(`Opening Gmail • Copy ${emailAddress} manually`);
    }
  });
}
