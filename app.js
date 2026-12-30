(() => {
  const PROVIDER_LABELS = {
    shopee: { label: "Shopee", cls: "pill-shopee" },
    tiktok: { label: "TikTok Shop", cls: "pill-tiktok" },
    lazada: { label: "Lazada", cls: "pill-lazada" },
    accesstrade: { label: "AccessTrade", cls: "pill-accesstrade" },
    direct: { label: "Chính hãng", cls: "pill-direct" },
    other: { label: "Liên kết", cls: "pill-subtle" }
  };

  const state = {
    site: {
      name: "ShopTech",
      tagline: "Tuyển chọn thiết bị & phụ kiện công nghệ đáng mua nhất",
      ctaLabel: "Mua ngay",
      categories: []
    },
    products: [],
    activeCategory: "all",
    search: "",
    sort: "order"
  };

  const els = {
    headerBrandName: document.getElementById("headerBrandName"),
    footerBrandName: document.getElementById("footerBrandName"),
    heroTitle: document.getElementById("heroTitle"),
    heroTagline: document.getElementById("heroTagline"),
    productCountText: document.getElementById("productCountText"),
    categoryChips: document.getElementById("categoryChips"),
    searchInput: document.getElementById("searchInput"),
    mobileSearchInput: document.getElementById("mobileSearchInput"),
    sortSelect: document.getElementById("sortSelect"),
    productGrid: document.getElementById("productGrid"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    headerAdminBtn: document.getElementById("headerAdminBtn"),
    headerAccountPill: document.getElementById("headerAccountPill"),
    headerAccountName: document.getElementById("headerAccountName"),
    headerLogoutBtn: document.getElementById("headerLogoutBtn"),
    headerLoginBtn: document.getElementById("headerLoginBtn"),
    footerAdminLink: document.getElementById("footerAdminLink"),
    footerLoginLink: document.getElementById("footerLoginLink")
  };

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "#";
    try {
      const parsed = new URL(raw, window.location.href);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
      return "#";
    } catch {
      return "#";
    }
  }

  function detectProvider(url, explicit) {
    if (explicit && PROVIDER_LABELS[explicit]) return explicit;
    const lower = String(url || "").toLowerCase();
    if (lower.includes("shopee")) return "shopee";
    if (lower.includes("tiktok")) return "tiktok";
    if (lower.includes("lazada")) return "lazada";
    if (lower.includes("accesstrade") || lower.includes("shorten.asia") || lower.includes("go.isclix")) return "accesstrade";
    return "direct";
  }

  function formatVnd(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return "";
    return new Intl.NumberFormat("vi-VN").format(Math.round(num)) + "₫";
  }

  function formatShortDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  }

  function badgeClass(badge) {
    const b = normalizeText(badge);
    if (b.includes("hot") || b.includes("ban chay")) return "pill-hot";
    if (b.includes("moi") || b.includes("new")) return "pill-new";
    if (b.includes("sale") || b.includes("giam")) return "pill-sale";
    return "pill-dark";
  }

  function renderSiteMeta() {
    const name = state.site.name || "ShopTech";
    const tagline = state.site.tagline || "";
    document.title = `${name} — ${tagline || "Thiết bị & phụ kiện công nghệ"}`;
    els.headerBrandName.textContent = name;
    els.footerBrandName.textContent = name;
    els.heroTitle.textContent = name;
    els.heroTagline.textContent = tagline;
  }

  function renderCategories() {
    const categorySet = new Set(Array.isArray(state.site.categories) ? state.site.categories : []);
    state.products.forEach((p) => {
      if (p.category) categorySet.add(p.category);
    });
    const categories = Array.from(categorySet).filter(Boolean);

    const buttons = [
      `<button type="button" class="chip ${state.activeCategory === "all" ? "is-active" : ""}" data-category="all">Tất cả</button>`
    ];
    categories.forEach((cat) => {
      const isActive = state.activeCategory === cat;
      buttons.push(
        `<button type="button" class="chip ${isActive ? "is-active" : ""}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
      );
    });
    els.categoryChips.innerHTML = buttons.join("");
  }

  function getFilteredProducts() {
    const q = normalizeText(state.search);
    let list = state.products.filter((item) => {
      if (state.activeCategory !== "all" && item.category !== state.activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        `${item.title || ""} ${item.category || ""} ${item.badge || ""} ${item.affiliate?.provider || ""}`
      );
      return haystack.includes(q);
    });

    list = [...list];
    switch (state.sort) {
      case "newest":
        list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        break;
      case "price-asc":
        list.sort((a, b) => (Number(a.price) || Infinity) - (Number(b.price) || Infinity));
        break;
      case "price-desc":
        list.sort((a, b) => (Number(b.price) || -1) - (Number(a.price) || -1));
        break;
      case "order":
      default:
        list.sort((a, b) => {
          const ao = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
          const bo = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
          if (ao !== bo) return ao - bo;
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });
        break;
    }
    return list;
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    const total = state.products.length;

    els.productCountText.textContent =
      filtered.length === total
        ? `${total} sản phẩm`
        : `Hiển thị ${filtered.length}/${total} sản phẩm`;

    if (filtered.length === 0) {
      els.productGrid.innerHTML = "";
      els.emptyState.classList.remove("is-hidden");
      if (total === 0) {
        els.emptyTitle.textContent = "Chưa có sản phẩm nào";
        els.emptyDesc.textContent = "Vào trang Admin để thêm sản phẩm và tải ảnh đầu tiên lên ShopTech.";
        els.resetFilterBtn.classList.add("is-hidden");
      } else {
        els.emptyTitle.textContent = "Không tìm thấy sản phẩm phù hợp";
        els.emptyDesc.textContent = "Thử đổi từ khoá tìm kiếm hoặc chọn danh mục khác.";
        els.resetFilterBtn.classList.remove("is-hidden");
      }
      return;
    }

    els.emptyState.classList.add("is-hidden");

    const cards = filtered.map((item) => {
      const safeHref = sanitizeUrl(item.url);
      const safeImg = escapeHtml(item.image || "images/placeholder.svg");
      const title = escapeHtml(item.title || "Sản phẩm");
      const category = escapeHtml(item.category || "Công nghệ");
      const ctaText = escapeHtml(item.ctaText || state.site.ctaLabel || "Mua ngay");
      const providerKey = detectProvider(item.url, item.affiliate?.provider);
      const provider = PROVIDER_LABELS[providerKey] || PROVIDER_LABELS.other;

      const priceNum = Number(item.price);
      const origNum = Number(item.originalPrice);
      const hasPrice = Number.isFinite(priceNum) && priceNum > 0;
      const hasDiscount = hasPrice && Number.isFinite(origNum) && origNum > priceNum;
      const discountPct = hasDiscount ? Math.round((1 - priceNum / origNum) * 100) : 0;

      const badgeHtml = item.badge
        ? `<span class="pill ${badgeClass(item.badge)}">${escapeHtml(item.badge)}</span>`
        : "";
      const discountHtml = hasDiscount && discountPct >= 1
        ? `<span class="badge-discount">-${discountPct}%</span>`
        : "";

      const syncDate = formatShortDate(item.affiliate?.lastPriceSyncAt);
      const noteText = item.priceNote || (syncDate ? `Cập nhật giá ${syncDate}` : "");

      return `
        <article class="product-card">
          <a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer sponsored" class="product-media" aria-label="${title}">
            ${badgeHtml ? `<div class="badge-group">${badgeHtml}</div>` : ""}
            ${discountHtml}
            <img src="${safeImg}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='images/placeholder.svg';" />
          </a>

          <div class="product-body">
            <div class="product-meta">
              <span class="product-category">${category}</span>
              <span class="pill ${provider.cls}">${escapeHtml(provider.label)}</span>
            </div>

            <h2 class="product-title">
              <a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer sponsored">${title}</a>
            </h2>

            <div class="product-footer">
              <div class="price-row">
                ${
                  hasPrice
                    ? `<span class="price-current">${formatVnd(priceNum)}</span>${
                        hasDiscount ? `<span class="price-original">${formatVnd(origNum)}</span>` : ""
                      }`
                    : `<span class="price-current is-muted">Xem giá mới nhất</span>`
                }
              </div>
              ${noteText ? `<div class="price-note">${escapeHtml(noteText)}</div>` : ""}
              <a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer sponsored" class="btn btn-primary btn-block btn-card">
                ${ctaText}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </a>
            </div>
          </div>
        </article>
      `;
    });

    els.productGrid.innerHTML = cards.join("");
  }

  function bindEvents() {
    els.categoryChips.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      state.activeCategory = btn.dataset.category || "all";
      renderCategories();
      renderProducts();
    });

    const syncSearch = (value) => {
      state.search = value;
      if (els.searchInput.value !== value) els.searchInput.value = value;
      if (els.mobileSearchInput.value !== value) els.mobileSearchInput.value = value;
      renderProducts();
    };

    els.searchInput.addEventListener("input", (e) => syncSearch(e.target.value));
    els.mobileSearchInput.addEventListener("input", (e) => syncSearch(e.target.value));

    els.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    els.resetFilterBtn.addEventListener("click", () => {
      state.activeCategory = "all";
      syncSearch("");
      renderCategories();
      renderProducts();
    });
  }

  async function loadData() {
    try {
      const res = await fetch(`data/products.json?v=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.site) {
        state.site = { ...state.site, ...data.site };
      }
      state.products = Array.isArray(data.products) ? data.products : [];
      renderSiteMeta();
      renderCategories();
      renderProducts();
    } catch (err) {
      console.error("Failed to load products.json:", err);
      els.productGrid.innerHTML = "";
      els.productCountText.textContent = "Không tải được dữ liệu";
      els.emptyState.classList.remove("is-hidden");
      els.emptyTitle.textContent = "Không tải được danh sách sản phẩm";
      els.emptyDesc.textContent = "Hãy kiểm tra file data/products.json hoặc thử tải lại trang.";
      els.resetFilterBtn.classList.add("is-hidden");
    }
  }

  function renderAuthUI(user) {
    const auth = window.ShopTechAuth;
    const isAdminUser = Boolean(auth && auth.isAdmin(user));

    // Admin button & link stay hidden unless logged in with verified adminEmail
    els.headerAdminBtn?.classList.toggle("is-hidden", !isAdminUser);
    els.footerAdminLink?.classList.toggle("is-hidden", !isAdminUser);

    if (user) {
      els.headerLoginBtn?.classList.add("is-hidden");
      els.headerLogoutBtn?.classList.remove("is-hidden");
      els.footerLoginLink?.classList.add("is-hidden");
      if (els.headerAccountPill && els.headerAccountName) {
        els.headerAccountPill.classList.remove("is-hidden");
        els.headerAccountPill.classList.toggle("is-admin", isAdminUser);
        els.headerAccountPill.title = user.email || "";
        els.headerAccountName.textContent = isAdminUser
          ? "Admin"
          : (auth ? auth.shortEmail(user.email) : (user.email || "Tài khoản"));
      }
    } else {
      els.headerLoginBtn?.classList.remove("is-hidden");
      els.headerLogoutBtn?.classList.add("is-hidden");
      els.footerLoginLink?.classList.remove("is-hidden");
      els.headerAccountPill?.classList.add("is-hidden");
    }
  }

  async function initAuth() {
    const auth = window.ShopTechAuth;
    if (!auth) return;

    els.headerLogoutBtn?.addEventListener("click", async () => {
      try {
        await auth.signOut();
      } finally {
        renderAuthUI(null);
      }
    });

    if (!auth.isConfigured()) {
      renderAuthUI(null);
      return;
    }

    try {
      const user = await auth.getUser();
      renderAuthUI(user);
      auth.onAuthStateChange((nextUser) => renderAuthUI(nextUser));
    } catch {
      renderAuthUI(null);
    }
  }

  bindEvents();
  initAuth();
  loadData();
})();
