import { applyTranslations, resolveInitialLang, TRANSLATIONS } from "./i18n.js";

const EMAIL = "david.jimenezcastro61@outlook.es";
const PHONE = "+34 634 64 60 67";
let currentLang = "en";
let toastTimer = null;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2400);
}

function initLanguage() {
  currentLang = applyTranslations(resolveInitialLang());

  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.langBtn;
      if (!next || next === currentLang) return;
      currentLang = applyTranslations(next);

      const url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", currentLang);
        history.replaceState({}, "", url.toString());
      }
    });
  });
}

function initMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-nav");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => {
    setOpen(!drawer.classList.contains("open"));
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function initScrollSpy() {
  const sections = [...document.querySelectorAll("main section[id]")];
  const navLinks = [...document.querySelectorAll(".nav-links a, .mobile-nav-list a")];
  if (!sections.length || !navLinks.length) return;

  const setActive = (id) => {
    navLinks.forEach((link) => {
      const match = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", match);
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]?.target?.id) {
        setActive(visible[0].target.id);
      }
    },
    {
      rootMargin: "-25% 0px -60% 0px",
      threshold: [0.1, 0.35, 0.6],
    }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
  );

  items.forEach((el) => observer.observe(el));
}

async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}

  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  ta.remove();
  return ok;
}

function initCopyContact() {
  const copyEmailBtn = document.getElementById("copy-email-btn");
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      if (await copyTextToClipboard(EMAIL)) {
        showToast(TRANSLATIONS[currentLang]?.closing?.toastCopied || "Email copied");
      }
    });
  }

  const copyPhoneBtn = document.getElementById("copy-phone-btn");
  if (copyPhoneBtn) {
    copyPhoneBtn.addEventListener("click", async () => {
      if (await copyTextToClipboard(PHONE)) {
        showToast(TRANSLATIONS[currentLang]?.closing?.toastPhoneCopied || "Phone copied");
      }
    });
  }
}

function initFooterYear() {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

document.addEventListener("DOMContentLoaded", () => {
  initLanguage();
  initMobileMenu();
  initScrollSpy();
  initReveal();
  initCopyContact();
  initFooterYear();
});
