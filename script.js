/* Кукла — интерактивные элементы сайта. Без внешних библиотек. */
(() => {
  "use strict";

  const header = document.querySelector(".header");
  const burger = document.querySelector(".burger");
  const nav = document.getElementById("primary-menu");
  const body = document.body;

  /* --------------------------- Мобильное меню --------------------------- */
  const isMenuOpen = () => burger && burger.getAttribute("aria-expanded") === "true";

  const closeMenu = () => {
    if (!burger || !nav || !isMenuOpen()) return;
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
    nav.classList.remove("is-open");
    header.classList.remove("is-menu-open");
    body.classList.remove("no-scroll");
  };

  if (burger && nav) {
    burger.addEventListener("click", () => {
      const willOpen = !isMenuOpen();
      burger.setAttribute("aria-expanded", String(willOpen));
      burger.setAttribute("aria-label", willOpen ? "Закрыть меню" : "Открыть меню");
      nav.classList.toggle("is-open", willOpen);
      header.classList.toggle("is-menu-open", willOpen);
      body.classList.toggle("no-scroll", willOpen);
    });

    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("click", (event) => {
      if (isMenuOpen() && !nav.contains(event.target) && !burger.contains(event.target)) closeMenu();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 960) closeMenu();
    });
  }

  /* --------------------------- Тень при скролле -------------------------- */
  if (header) {
    let ticking = false;
    const updateHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });
    updateHeader();
  }

  /* --------------------- Плавное появление секций ----------------------- */
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -36px 0px" });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* ------------------------ Вкладки услуг и цен ------------------------- */
  const tabsRoot = document.querySelector("[data-tabs]");
  if (tabsRoot) {
    const tabs = Array.from(tabsRoot.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

    const activateTab = (tab, moveFocus = false) => {
      tabs.forEach((item, index) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
        if (panels[index]) {
          panels[index].hidden = !active;
          panels[index].classList.toggle("is-active", active);
          if (active) {
            panels[index].style.animation = "none";
            void panels[index].offsetWidth;
            panels[index].style.animation = "";
          }
        }
      });
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        const nextTab = tabs[nextIndex];
        activateTab(nextTab, true);
        nextTab.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest", inline: "center" });
      });
    });
  }

  /* ----------------------- Портфолио: фильтры --------------------------- */
  const filterButtons = Array.from(document.querySelectorAll(".filter"));
  const workCards = Array.from(document.querySelectorAll(".work-card"));
  let visibleCards = workCards.slice();

  const applyFilter = (filter) => {
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    workCards.forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
    visibleCards = workCards.filter((card) => !card.hidden);
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter || "all"));
  });

  /* ----------------------- Портфолио: лайтбокс -------------------------- */
  const dialog = document.getElementById("lightbox");
  if (dialog && workCards.length) {
    const dialogImage = document.getElementById("lightbox-image");
    const dialogTitle = document.getElementById("lightbox-title");
    const dialogSubtitle = document.getElementById("lightbox-subtitle");
    const dialogCounter = document.getElementById("lightbox-counter");
    const closeButton = dialog.querySelector(".lightbox__close");
    const prevButton = dialog.querySelector(".lightbox__nav--prev");
    const nextButton = dialog.querySelector(".lightbox__nav--next");
    let currentIndex = 0;
    let lastFocusedCard = null;

    const renderSlide = (index) => {
      if (!visibleCards.length) return;
      currentIndex = (index + visibleCards.length) % visibleCards.length;
      const card = visibleCards[currentIndex];
      const preview = card.querySelector("img");
      dialogImage.src = card.dataset.full || "";
      dialogImage.alt = preview ? preview.alt : card.dataset.title || "";
      dialogTitle.textContent = card.dataset.title || "";
      dialogSubtitle.textContent = card.dataset.subtitle || "";
      dialogCounter.textContent = `${currentIndex + 1} / ${visibleCards.length}`;
    };

    const openLightbox = (card) => {
      visibleCards = workCards.filter((item) => !item.hidden);
      const index = visibleCards.indexOf(card);
      if (index === -1) return;
      lastFocusedCard = card;
      renderSlide(index);
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      body.classList.add("no-scroll");
    };

    const closeLightbox = () => {
      if (typeof dialog.close === "function" && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      body.classList.remove("no-scroll");
      if (lastFocusedCard) lastFocusedCard.focus();
    };

    workCards.forEach((card) => {
      card.addEventListener("click", () => openLightbox(card));
    });

    closeButton.addEventListener("click", closeLightbox);
    prevButton.addEventListener("click", () => renderSlide(currentIndex - 1));
    nextButton.addEventListener("click", () => renderSlide(currentIndex + 1));

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeLightbox();
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        renderSlide(currentIndex - 1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        renderSlide(currentIndex + 1);
      }
    });
  }

  /* ------------------------------ Год в подвале ------------------------- */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
