document.documentElement.classList.add("js");

/* 모바일 메뉴 */
const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".site-nav");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});

/* 이메일 복사 */
const copyButton = document.querySelector("[data-copy]");
const copyStatus = document.querySelector(".copy-status");
let statusTimer;

copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyButton.dataset.copy);
    copyStatus.textContent = "이메일 주소를 복사했습니다.";
  } catch {
    copyStatus.textContent = "복사하지 못했습니다. 주소를 직접 선택해 주세요.";
  }
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => (copyStatus.textContent = ""), 4000);
});
