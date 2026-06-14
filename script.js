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

const datalabStatus = document.querySelector("[data-datalab-status]");
const ipRows = Array.from(document.querySelectorAll("[data-ip-row]"));

const setDatalabStatus = (message, state = "idle") => {
  if (!datalabStatus) {
    return;
  }

  datalabStatus.textContent = message;
  datalabStatus.classList.toggle("is-live", state === "live");
  datalabStatus.classList.toggle("is-error", state === "error");
};

const formatDateTime = (value) => {
  if (!value) {
    return "";
  }

  try {
    return new Intl.DateTimeFormat("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
};

const updateTrendRows = (items = []) => {
  if (!items.length || !ipRows.length) {
    return;
  }

  const board = document.querySelector(".radar-board");
  const rowsById = new Map(ipRows.map((row) => [row.dataset.ipRow, row]));

  items.forEach((item) => {
    const row = rowsById.get(item.id);

    if (!row) {
      return;
    }

    const score = Math.max(0, Math.min(100, Math.round(item.score || 0)));
    const scoreBar = row.querySelector(".score-bar");
    const scoreText = row.querySelector("[data-ip-score]");
    const copy = row.querySelector("[data-ip-copy]");

    if (scoreBar) {
      scoreBar.style.setProperty("--score", `${score}%`);
      scoreBar.setAttribute("aria-label", `Trend score ${score}`);
    }

    if (scoreText) {
      scoreText.textContent = String(score);
    }

    if (copy && item.copy) {
      copy.textContent = item.copy;
    }

    if (board) {
      board.appendChild(row);
    }
  });
};

const loadDatalabTrends = async () => {
  if (!datalabStatus || !ipRows.length) {
    return;
  }

  const endpoint = window.location.protocol === "file:"
    ? "http://127.0.0.1:8788/api/datalab"
    : "/api/datalab";

  setDatalabStatus("네이버 데이터랩 API 연결 확인 중");

  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();

    if (!payload.items || !Array.isArray(payload.items)) {
      throw new Error("Invalid payload");
    }

    updateTrendRows(payload.items);

    const updatedAt = formatDateTime(payload.updatedAt);
    setDatalabStatus(
      updatedAt
        ? `LIVE · 네이버 데이터랩 검색 트렌드 반영 · ${updatedAt}`
        : "LIVE · 네이버 데이터랩 검색 트렌드 반영",
      "live"
    );
  } catch {
    setDatalabStatus(
      "API 미연결 · datalab-proxy.js 실행 시 실제 검색 트렌드로 갱신됩니다.",
      "error"
    );
  }
};

loadDatalabTrends();
