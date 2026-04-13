const revealElements = document.querySelectorAll("[data-reveal]");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (prefersReducedMotion) {
  revealElements.forEach((element) => element.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  revealElements.forEach((element) => revealObserver.observe(element));
}

document.querySelectorAll(".site-nav a, .button, .case-shortcuts a").forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    if (!href || !href.startsWith("#")) {
      return;
    }

    const target = document.querySelector(href);

    if (!target) {
      return;
    }

    event.preventDefault();
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  });
});

const imageModal = document.getElementById("imageModal");
const imageModalImage = document.getElementById("imageModalImage");
const imageModalClose = document.getElementById("imageModalClose");
const imageTriggers = document.querySelectorAll(".case-visual[data-modal-image]");

const openImageModal = (imageSrc, imageAlt) => {
  if (!imageModal || !imageModalImage) {
    return;
  }

  imageModalImage.src = imageSrc;
  imageModalImage.alt = imageAlt;
  imageModal.hidden = false;
  imageModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
};

const closeImageModal = () => {
  if (!imageModal || !imageModalImage) {
    return;
  }

  imageModal.hidden = true;
  imageModal.setAttribute("aria-hidden", "true");
  imageModalImage.src = "";
  imageModalImage.alt = "";
  document.body.style.overflow = "";
};

imageTriggers.forEach((trigger) => {
  const imageSrc = trigger.dataset.modalImage;
  const imageAlt = trigger.dataset.modalAlt || "프로젝트 이미지";

  trigger.addEventListener("click", () => openImageModal(imageSrc, imageAlt));

  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    openImageModal(imageSrc, imageAlt);
  });
});

document.querySelectorAll("[data-close-modal='true']").forEach((element) => {
  element.addEventListener("click", closeImageModal);
});

if (imageModalClose) {
  imageModalClose.addEventListener("click", closeImageModal);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && imageModal && !imageModal.hidden) {
    closeImageModal();
  }
});
