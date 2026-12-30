(() => {
  const STORAGE_KEYS = {
    owner: "shoptech_gh_owner",
    repo: "shoptech_gh_repo",
    branch: "shoptech_gh_branch",
    token: "shoptech_gh_token"
  };

  const PROVIDER_LABELS = {
    shopee: { label: "Shopee", cls: "pill-shopee" },
    tiktok: { label: "TikTok Shop", cls: "pill-tiktok" },
    lazada: { label: "Lazada", cls: "pill-lazada" },
    accesstrade: { label: "AccessTrade", cls: "pill-accesstrade" },
    direct: { label: "Chính hãng", cls: "pill-direct" },
    other: { label: "Liên kết", cls: "pill-subtle" }
  };

  const state = {
    gh: {
      owner: "phatminh14495",
      repo: "ShopTech",
      branch: "main",
      token: "",
      connected: false,
      userLogin: ""
    },
    data: {
      site: {
        name: "ShopTech",
        tagline: "Tuyển chọn thiết bị & phụ kiện công nghệ đáng mua nhất",
        ctaLabel: "Mua ngay",
        categories: ["Điện thoại", "Laptop", "Phụ kiện", "Âm thanh", "Gaming"]
      },
      products: []
    },
    dataSha: null,
    editingId: null,
    pendingImage: null, // { base64, filename, previewUrl, originalSize, compressedSize }
    search: ""
  };

  const els = {
    // Connection
    connectForm: document.getElementById("connectForm"),
    ghOwner: document.getElementById("ghOwner"),
    ghRepo: document.getElementById("ghRepo"),
    ghBranch: document.getElementById("ghBranch"),
    ghToken: document.getElementById("ghToken"),
    rememberToken: document.getElementById("rememberToken"),
    connectBtn: document.getElementById("connectBtn"),
    disconnectBtn: document.getElementById("disconnectBtn"),
    connectionPill: document.getElementById("connectionPill"),
    connectionBanner: document.getElementById("connectionBanner"),

    // Tabs
    tabButtons: document.querySelectorAll(".tab-btn"),
    tabProducts: document.getElementById("tab-products"),
    tabSettings: document.getElementById("tab-settings"),
    tabAffiliate: document.getElementById("tab-affiliate"),
    adminProductCount: document.getElementById("adminProductCount"),

    // Product Form
    productForm: document.getElementById("productForm"),
    formTitle: document.getElementById("formTitle"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    dropzone: document.getElementById("dropzone"),
    imageFileInput: document.getElementById("imageFileInput"),
    dropzoneEmpty: document.getElementById("dropzoneEmpty"),
    dropzonePreview: document.getElementById("dropzonePreview"),
    previewImg: document.getElementById("previewImg"),
    previewName: document.getElementById("previewName"),
    previewInfo: document.getElementById("previewInfo"),
    clearImageBtn: document.getElementById("clearImageBtn"),
    imageUrlInput: document.getElementById("imageUrlInput"),
    prodTitle: document.getElementById("prodTitle"),
    prodUrl: document.getElementById("prodUrl"),
    detectedProviderHint: document.getElementById("detectedProviderHint"),
    prodCategory: document.getElementById("prodCategory"),
    prodBadge: document.getElementById("prodBadge"),
    prodPrice: document.getElementById("prodPrice"),
    prodOriginalPrice: document.getElementById("prodOriginalPrice"),
    prodCtaText: document.getElementById("prodCtaText"),
    prodPriceNote: document.getElementById("prodPriceNote"),
    affProvider: document.getElementById("affProvider"),
    affProductId: document.getElementById("affProductId"),
    affShopId: document.getElementById("affShopId"),
    affSourceUrl: document.getElementById("affSourceUrl"),
    affAutoUpdate: document.getElementById("affAutoUpdate"),
    saveProductBtn: document.getElementById("saveProductBtn"),
    saveProgress: document.getElementById("saveProgress"),

    // List
    adminSearchInput: document.getElementById("adminSearchInput"),
    adminProductList: document.getElementById("adminProductList"),
    reloadBtn: document.getElementById("reloadBtn"),

    // Settings
    settingsForm: document.getElementById("settingsForm"),
    setSiteName: document.getElementById("setSiteName"),
    setCtaLabel: document.getElementById("setCtaLabel"),
    setTagline: document.getElementById("setTagline"),
    newCategoryInput: document.getElementById("newCategoryInput"),
    addCategoryBtn: document.getElementById("addCategoryBtn"),
    categoryTagList: document.getElementById("categoryTagList"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),

    adminAuthGate: document.getElementById("adminAuthGate"),
    adminAuthSetupNotice: document.getElementById("adminAuthSetupNotice"),
    adminWorkspace: document.getElementById("adminWorkspace"),
    adminAccountPill: document.getElementById("adminAccountPill"),
    adminAccountEmail: document.getElementById("adminAccountEmail"),
    adminLogoutBtn: document.getElementById("adminLogoutBtn"),

    toastContainer: document.getElementById("toastContainer")
  };

  function toast(message, type = "default") {
    const el = document.createElement("div");
    el.className = `toast ${type === "success" ? "is-success" : type === "error" ? "is-error" : ""}`;
    el.textContent = message;
    els.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 4200);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();
  }

  function slugify(value) {
    return normalizeText(value)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "product";
  }

  function formatVnd(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return "Xem giá";
    return new Intl.NumberFormat("vi-VN").format(Math.round(num)) + "₫";
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function detectProvider(url) {
    const lower = String(url || "").toLowerCase();
    if (lower.includes("shopee")) return "shopee";
    if (lower.includes("tiktok")) return "tiktok";
    if (lower.includes("lazada")) return "lazada";
    if (lower.includes("accesstrade") || lower.includes("shorten.asia") || lower.includes("go.isclix")) return "accesstrade";
    return "direct";
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || "").replace(/\s/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function getPagesUrl() {
    const owner = state.gh.owner;
    const repo = state.gh.repo;
    if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      return `https://${owner}.github.io/`;
    }
    return `https://${owner}.github.io/${repo}/`;
  }

  // GitHub API helper
  async function ghRequest(path, options = {}) {
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    };
    if (state.gh.token) {
      headers.Authorization = `Bearer ${state.gh.token}`;
    }
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg = json?.message || `HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function loadProductsFromLocal() {
    const res = await fetch(`data/products.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Không tải được data/products.json (HTTP ${res.status})`);
    const parsed = await res.json();
    state.data = normalizeData(parsed);
    renderAll();
  }

  async function loadProductsFromGitHub() {
    const { owner, repo, branch } = state.gh;
    const meta = await ghRequest(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/products.json?ref=${encodeURIComponent(branch)}`
    );
    state.dataSha = meta.sha;
    const parsed = JSON.parse(base64ToUtf8(meta.content));
    state.data = normalizeData(parsed);
    renderAll();
  }

  function normalizeData(raw) {
    const site = raw?.site || {};
    return {
      site: {
        name: site.name || "ShopTech",
        tagline: site.tagline || "",
        ctaLabel: site.ctaLabel || "Mua ngay",
        categories: Array.isArray(site.categories) && site.categories.length
          ? site.categories
          : ["Điện thoại", "Laptop", "Phụ kiện", "Âm thanh", "Gaming"]
      },
      products: Array.isArray(raw?.products) ? raw.products : []
    };
  }

  async function saveDataToGitHub(commitMessage) {
    if (!state.gh.connected || !state.gh.token) {
      throw new Error("Bạn chưa kết nối GitHub Token.");
    }
    const { owner, repo, branch } = state.gh;
    const endpoint = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/products.json`;

    // Always fetch latest SHA before PUT to avoid stale conflicts
    let sha = state.dataSha;
    try {
      const latest = await ghRequest(`${endpoint}?ref=${encodeURIComponent(branch)}`);
      sha = latest.sha;
    } catch (err) {
      if (err.status !== 404) throw err;
      sha = undefined;
    }

    const contentStr = JSON.stringify(state.data, null, 2) + "\n";
    const body = {
      message: commitMessage,
      content: utf8ToBase64(contentStr),
      branch
    };
    if (sha) body.sha = sha;

    const result = await ghRequest(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    state.dataSha = result?.content?.sha || sha;
    return result;
  }

  async function uploadImageToGitHub(pending, titleHint) {
    const { owner, repo, branch } = state.gh;
    const filePath = `images/${pending.filename}`;
    const endpoint = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;

    let existingSha;
    try {
      const existing = await ghRequest(`${endpoint}?ref=${encodeURIComponent(branch)}`);
      existingSha = existing.sha;
    } catch (err) {
      if (err.status !== 404) throw err;
    }

    const body = {
      message: `Upload image for ${titleHint}`,
      content: pending.base64,
      branch
    };
    if (existingSha) body.sha = existingSha;

    await ghRequest(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    return filePath;
  }

  // Image compression helper
  async function compressImageFile(file, titleHint) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("File không phải định dạng ảnh hợp lệ."));
      el.src = dataUrl;
    });

    const MAX_DIM = 1000;
    let { width, height } = img;
    if (width > MAX_DIM || height > MAX_DIM) {
      const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);

    let mime = "image/webp";
    let ext = "webp";
    let outputDataUrl = canvas.toDataURL(mime, 0.85);
    if (!outputDataUrl.startsWith("data:image/webp")) {
      mime = "image/jpeg";
      ext = "jpg";
      outputDataUrl = canvas.toDataURL(mime, 0.86);
    }

    const base64 = outputDataUrl.split(",")[1];
    const compressedSize = Math.round((base64.length * 3) / 4);
    const stamp = Date.now().toString(36);
    const baseName = slugify(titleHint || file.name.replace(/\.[^.]+$/, ""));
    const filename = `${baseName}-${stamp}.${ext}`;

    return {
      base64,
      filename,
      previewUrl: outputDataUrl,
      originalSize: file.size,
      compressedSize,
      width,
      height
    };
  }

  function updateConnectionUI() {
    if (state.gh.connected) {
      els.connectionPill.className = "pill pill-accesstrade";
      els.connectionPill.textContent = `Đã kết nối (${state.gh.userLogin || state.gh.owner})`;
      els.connectionBanner.className = "status-banner is-success";
      els.connectionBanner.innerHTML = `
        <div>
          Đã kết nối thành công tới <strong>${escapeHtml(state.gh.owner)}/${escapeHtml(state.gh.repo)}</strong> (nhánh <code>${escapeHtml(state.gh.branch)}</code>).
          Mọi thay đổi sẽ tự xuất hiện tại <a href="${escapeHtml(getPagesUrl())}" target="_blank" rel="noopener noreferrer">${escapeHtml(getPagesUrl())}</a> sau ~30–60 giây.
        </div>
      `;
      els.disconnectBtn.classList.remove("is-hidden");
    } else {
      els.connectionPill.className = "pill pill-subtle";
      els.connectionPill.textContent = "Chưa kết nối Token";
      els.connectionBanner.className = "status-banner is-warning";
      els.connectionBanner.innerHTML = `
        <div>
          Bạn đang xem ở chế độ <strong>chỉ đọc</strong>. Hãy dán <strong>GitHub Personal Access Token</strong> (quyền <code>Contents: Read and write</code> cho repo <code>${escapeHtml(state.gh.repo)}</code>) rồi bấm <strong>Kết nối &amp; Kiểm tra</strong> để thêm/sửa/xóa và upload ảnh.
        </div>
      `;
      els.disconnectBtn.classList.add("is-hidden");
    }
  }

  function renderCategoryOptions() {
    const current = els.prodCategory.value;
    const cats = state.data.site.categories || [];
    els.prodCategory.innerHTML = cats
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join("");
    if (current && cats.includes(current)) {
      els.prodCategory.value = current;
    }
  }

  function renderSettingsForm() {
    els.setSiteName.value = state.data.site.name || "ShopTech";
    els.setCtaLabel.value = state.data.site.ctaLabel || "Mua ngay";
    els.setTagline.value = state.data.site.tagline || "";

    const cats = state.data.site.categories || [];
    els.categoryTagList.innerHTML = cats
      .map(
        (cat, idx) => `
          <span class="category-tag">
            ${escapeHtml(cat)}
            <button type="button" data-remove-cat="${idx}" title="Xoá danh mục">×</button>
          </span>
        `
      )
      .join("");
  }

  function renderProductList() {
    const products = [...state.data.products].sort((a, b) => {
      const ao = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
      const bo = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
      if (ao !== bo) return ao - bo;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    els.adminProductCount.textContent = String(products.length);

    const q = normalizeText(state.search);
    const filtered = q
      ? products.filter((p) =>
          normalizeText(`${p.title} ${p.category} ${p.badge} ${p.affiliate?.provider || ""}`).includes(q)
        )
      : products;

    if (filtered.length === 0) {
      els.adminProductList.innerHTML = `
        <div class="state-box" style="margin:0;padding:32px 16px;">
          <h3>${products.length === 0 ? "Chưa có sản phẩm nào" : "Không tìm thấy sản phẩm"}</h3>
          <p>${products.length === 0 ? "Dùng form bên trái để thêm sản phẩm đầu tiên." : "Thử từ khoá khác."}</p>
        </div>
      `;
      return;
    }

    els.adminProductList.innerHTML = filtered
      .map((item) => {
        const providerKey = item.affiliate?.provider || detectProvider(item.url);
        const provider = PROVIDER_LABELS[providerKey] || PROVIDER_LABELS.other;
        const idxInAll = products.findIndex((p) => p.id === item.id);
        const isEditing = state.editingId === item.id;
        return `
          <div class="admin-item ${isEditing ? "is-editing" : ""}">
            <img src="${escapeHtml(item.image || "images/placeholder.svg")}" alt="${escapeHtml(item.title)}" onerror="this.onerror=null;this.src='images/placeholder.svg';" />
            <div class="admin-item-info">
              <div class="admin-item-title">${escapeHtml(item.title)}</div>
              <div class="admin-item-sub">
                <span class="pill ${provider.cls}">${escapeHtml(provider.label)}</span>
                <span>${escapeHtml(item.category || "—")}</span>
                <span>•</span>
                <strong style="color:var(--text);">${formatVnd(item.price)}</strong>
                ${item.badge ? `<span class="pill pill-subtle">${escapeHtml(item.badge)}</span>` : ""}
                ${item.affiliate?.autoUpdate ? `<span class="pill pill-accesstrade">Auto API</span>` : ""}
              </div>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="btn btn-outline btn-icon btn-sm" data-move-up="${escapeHtml(item.id)}" ${idxInAll <= 0 ? "disabled" : ""} title="Đưa lên">↑</button>
              <button type="button" class="btn btn-outline btn-icon btn-sm" data-move-down="${escapeHtml(item.id)}" ${idxInAll >= products.length - 1 ? "disabled" : ""} title="Đưa xuống">↓</button>
              <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="Mở link sản phẩm">Link</a>
              <button type="button" class="btn btn-outline btn-sm" data-edit="${escapeHtml(item.id)}">Sửa</button>
              <button type="button" class="btn btn-danger btn-sm" data-delete="${escapeHtml(item.id)}">Xoá</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderCategoryOptions();
    renderSettingsForm();
    renderProductList();
  }

  function setPreview(src, name, info) {
    els.dropzoneEmpty.classList.add("is-hidden");
    els.dropzonePreview.classList.remove("is-hidden");
    els.previewImg.src = src;
    els.previewName.textContent = name;
    els.previewInfo.textContent = info;
  }

  function clearImageSelection() {
    state.pendingImage = null;
    els.imageFileInput.value = "";
    els.dropzoneEmpty.classList.remove("is-hidden");
    els.dropzonePreview.classList.add("is-hidden");
    els.previewImg.src = "";
  }

  function resetProductForm() {
    state.editingId = null;
    els.productForm.reset();
    clearImageSelection();
    els.formTitle.textContent = "Thêm sản phẩm mới";
    els.saveProductBtn.textContent = "Lưu & Đăng lên GitHub";
    els.cancelEditBtn.classList.add("is-hidden");
    els.saveProgress.textContent = "";
    els.detectedProviderHint.textContent = "Hệ thống sẽ tự nhận diện Shopee / TikTok / Lazada / AccessTrade.";
    renderCategoryOptions();
    renderProductList();
  }

  function startEditProduct(id) {
    const item = state.data.products.find((p) => p.id === id);
    if (!item) return;
    state.editingId = id;
    state.pendingImage = null;
    els.imageFileInput.value = "";

    els.formTitle.textContent = "Chỉnh sửa sản phẩm";
    els.saveProductBtn.textContent = "Cập nhật lên GitHub";
    els.cancelEditBtn.classList.remove("is-hidden");

    els.prodTitle.value = item.title || "";
    els.prodUrl.value = item.url || "";
    els.imageUrlInput.value = /^https?:\/\//i.test(item.image || "") ? item.image : "";
    if (item.image) {
      setPreview(item.image, "Ảnh hiện tại", item.image);
    } else {
      clearImageSelection();
    }

    if (item.category && !(state.data.site.categories || []).includes(item.category)) {
      state.data.site.categories.push(item.category);
      renderCategoryOptions();
    }
    els.prodCategory.value = item.category || (state.data.site.categories[0] || "");
    els.prodBadge.value = item.badge || "";
    els.prodPrice.value = item.price || "";
    els.prodOriginalPrice.value = item.originalPrice || "";
    els.prodCtaText.value = item.ctaText || "";
    els.prodPriceNote.value = item.priceNote || "";
    els.affProvider.value = item.affiliate?.provider || "auto";
    els.affProductId.value = item.affiliate?.productId || "";
    els.affShopId.value = item.affiliate?.shopId || "";
    els.affSourceUrl.value = item.affiliate?.sourceUrl || "";
    els.affAutoUpdate.checked = Boolean(item.affiliate?.autoUpdate);

    const detected = detectProvider(item.url);
    els.detectedProviderHint.textContent = `Nhận diện tự động: ${(PROVIDER_LABELS[detected] || PROVIDER_LABELS.other).label}`;

    renderProductList();
    els.productForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleImageFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Vui lòng chọn đúng file ảnh (PNG, JPG, WebP...).", "error");
      return;
    }
    try {
      els.saveProgress.textContent = "Đang nén ảnh...";
      const compressed = await compressImageFile(file, els.prodTitle.value);
      state.pendingImage = compressed;
      els.imageUrlInput.value = "";
      setPreview(
        compressed.previewUrl,
        compressed.filename,
        `${compressed.width}×${compressed.height}px • ${formatBytes(compressed.originalSize)} → ${formatBytes(compressed.compressedSize)}`
      );
      els.saveProgress.textContent = "";
    } catch (err) {
      els.saveProgress.textContent = "";
      toast(err.message || "Không thể xử lý ảnh.", "error");
    }
  }

  async function handleConnect(e) {
    e.preventDefault();
    const owner = els.ghOwner.value.trim();
    const repo = els.ghRepo.value.trim();
    const branch = els.ghBranch.value.trim() || "main";
    const token = els.ghToken.value.trim();

    if (!owner || !repo || !token) {
      toast("Vui lòng nhập đầy đủ Username, Repository và GitHub Token.", "error");
      return;
    }

    state.gh = { ...state.gh, owner, repo, branch, token };
    els.connectBtn.disabled = true;
    els.connectBtn.textContent = "Đang kiểm tra...";

    try {
      const repoInfo = await ghRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
      let userLogin = owner;
      try {
        const userInfo = await ghRequest("/user");
        userLogin = userInfo.login || owner;
      } catch {
        // Fine-grained token may not have user read; repo push check is enough
      }

      if (repoInfo.permissions && repoInfo.permissions.push === false) {
        throw new Error("Token này chưa có quyền ghi (Contents: Read and write) vào repository.");
      }

      state.gh.connected = true;
      state.gh.userLogin = userLogin;

      localStorage.setItem(STORAGE_KEYS.owner, owner);
      localStorage.setItem(STORAGE_KEYS.repo, repo);
      localStorage.setItem(STORAGE_KEYS.branch, branch);
      if (els.rememberToken.checked) {
        localStorage.setItem(STORAGE_KEYS.token, token);
      } else {
        localStorage.removeItem(STORAGE_KEYS.token);
      }

      await loadProductsFromGitHub();
      updateConnectionUI();
      toast(`Đã kết nối thành công tới ${owner}/${repo}!`, "success");
    } catch (err) {
      state.gh.connected = false;
      updateConnectionUI();
      toast(`Kết nối thất bại: ${err.message}`, "error");
    } finally {
      els.connectBtn.disabled = false;
      els.connectBtn.textContent = "Kết nối & Kiểm tra";
    }
  }

  function handleDisconnect() {
    state.gh.token = "";
    state.gh.connected = false;
    state.gh.userLogin = "";
    els.ghToken.value = "";
    els.rememberToken.checked = false;
    localStorage.removeItem(STORAGE_KEYS.token);
    updateConnectionUI();
    toast("Đã ngắt kết nối và xoá token khỏi trình duyệt.");
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    if (!state.gh.connected) {
      toast("Hãy kết nối GitHub Token ở khung phía trên trước khi lưu.", "error");
      els.ghToken.focus();
      return;
    }

    const title = els.prodTitle.value.trim();
    const url = els.prodUrl.value.trim();
    if (!title || !url) {
      toast("Vui lòng nhập tên sản phẩm và link sản phẩm.", "error");
      return;
    }

    const existing = state.editingId
      ? state.data.products.find((p) => p.id === state.editingId)
      : null;

    let imagePath = els.imageUrlInput.value.trim();
    if (!state.pendingImage && !imagePath && existing?.image) {
      imagePath = existing.image;
    }
    if (!state.pendingImage && !imagePath) {
      toast("Vui lòng tải ảnh lên hoặc dán URL ảnh sản phẩm.", "error");
      return;
    }

    els.saveProductBtn.disabled = true;

    try {
      if (state.pendingImage) {
        els.saveProgress.textContent = "1/2 Đang tải ảnh lên GitHub...";
        imagePath = await uploadImageToGitHub(state.pendingImage, title);
      }

      const now = new Date().toISOString();
      const priceVal = els.prodPrice.value ? Number(els.prodPrice.value) : null;
      const origVal = els.prodOriginalPrice.value ? Number(els.prodOriginalPrice.value) : null;
      const selectedProvider = els.affProvider.value;
      const finalProvider = selectedProvider === "auto" ? detectProvider(url) : selectedProvider;

      const productRecord = {
        id: existing ? existing.id : `prod-${Date.now().toString(36)}`,
        title,
        image: imagePath,
        url,
        ctaText: els.prodCtaText.value.trim(),
        price: Number.isFinite(priceVal) && priceVal > 0 ? Math.round(priceVal) : null,
        originalPrice: Number.isFinite(origVal) && origVal > 0 ? Math.round(origVal) : null,
        priceNote: els.prodPriceNote.value.trim(),
        currency: "VND",
        category: els.prodCategory.value || (state.data.site.categories[0] || "Phụ kiện"),
        badge: els.prodBadge.value,
        affiliate: {
          provider: finalProvider,
          productId: els.affProductId.value.trim(),
          shopId: els.affShopId.value.trim(),
          sourceUrl: els.affSourceUrl.value.trim(),
          autoUpdate: els.affAutoUpdate.checked,
          lastPriceSyncAt: existing?.affiliate?.lastPriceSyncAt || null
        },
        order: existing ? existing.order : 0,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now
      };

      if (existing) {
        const idx = state.data.products.findIndex((p) => p.id === existing.id);
        state.data.products[idx] = productRecord;
      } else {
        // Put new item at the top by shifting order values
        state.data.products.forEach((p, i) => {
          p.order = (Number.isFinite(Number(p.order)) ? Number(p.order) : i) + 1;
        });
        productRecord.order = 0;
        state.data.products.unshift(productRecord);
      }

      els.saveProgress.textContent = state.pendingImage
        ? "2/2 Đang lưu data/products.json..."
        : "Đang lưu data/products.json...";

      await saveDataToGitHub(existing ? `Update product: ${title}` : `Add product: ${title}`);

      resetProductForm();
      renderProductList();
      toast(
        existing
          ? "Đã cập nhật sản phẩm lên GitHub! Trang web sẽ đổi sau ~30–60s."
          : "Đã thêm sản phẩm mới lên GitHub! Trang web sẽ đổi sau ~30–60s.",
        "success"
      );
    } catch (err) {
      console.error(err);
      els.saveProgress.textContent = "";
      toast(`Lỗi khi lưu: ${err.message}`, "error");
    } finally {
      els.saveProductBtn.disabled = false;
    }
  }

  async function moveProduct(id, direction) {
    if (!state.gh.connected) {
      toast("Hãy kết nối GitHub Token trước khi sắp xếp thứ tự.", "error");
      return;
    }
    const sorted = [...state.data.products].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    const idx = sorted.findIndex((p) => p.id === id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;

    [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
    sorted.forEach((p, i) => {
      p.order = i;
    });
    state.data.products = sorted;
    renderProductList();

    try {
      await saveDataToGitHub("Reorder products");
      toast("Đã lưu thứ tự sản phẩm lên GitHub.", "success");
    } catch (err) {
      toast(`Không lưu được thứ tự: ${err.message}`, "error");
    }
  }

  async function deleteProduct(id) {
    if (!state.gh.connected) {
      toast("Hãy kết nối GitHub Token trước khi xoá sản phẩm.", "error");
      return;
    }
    const item = state.data.products.find((p) => p.id === id);
    if (!item) return;
    if (!window.confirm(`Bạn chắc chắn muốn xoá "${item.title}"?`)) return;

    try {
      state.data.products = state.data.products.filter((p) => p.id !== id);
      state.data.products.forEach((p, i) => {
        p.order = i;
      });
      await saveDataToGitHub(`Delete product: ${item.title}`);
      if (state.editingId === id) resetProductForm();
      renderProductList();
      toast("Đã xoá sản phẩm khỏi GitHub.", "success");
    } catch (err) {
      toast(`Lỗi khi xoá: ${err.message}`, "error");
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    if (!state.gh.connected) {
      toast("Hãy kết nối GitHub Token trước khi lưu cài đặt.", "error");
      return;
    }
    els.saveSettingsBtn.disabled = true;
    try {
      state.data.site.name = els.setSiteName.value.trim() || "ShopTech";
      state.data.site.ctaLabel = els.setCtaLabel.value.trim() || "Mua ngay";
      state.data.site.tagline = els.setTagline.value.trim();
      await saveDataToGitHub("Update site settings");
      renderCategoryOptions();
      toast("Đã lưu cài đặt shop lên GitHub!", "success");
    } catch (err) {
      toast(`Lỗi khi lưu cài đặt: ${err.message}`, "error");
    } finally {
      els.saveSettingsBtn.disabled = false;
    }
  }

  function bindEvents() {
    els.connectForm.addEventListener("submit", handleConnect);
    els.disconnectBtn.addEventListener("click", handleDisconnect);

    // Tabs
    els.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        els.tabButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        els.tabProducts.classList.toggle("is-hidden", target !== "products");
        els.tabSettings.classList.toggle("is-hidden", target !== "settings");
        els.tabAffiliate.classList.toggle("is-hidden", target !== "affiliate");
      });
    });

    // Dropzone
    els.imageFileInput.addEventListener("change", (e) => handleImageFile(e.target.files?.[0]));
    els.dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.dropzone.classList.add("is-dragover");
    });
    els.dropzone.addEventListener("dragleave", () => els.dropzone.classList.remove("is-dragover"));
    els.dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.dropzone.classList.remove("is-dragover");
      const file = e.dataTransfer?.files?.[0];
      handleImageFile(file);
    });
    els.clearImageBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      clearImageSelection();
    });
    els.imageUrlInput.addEventListener("input", () => {
      const url = els.imageUrlInput.value.trim();
      if (url && !state.pendingImage) {
        setPreview(url, "Ảnh từ URL", url);
      } else if (!url && !state.pendingImage) {
        clearImageSelection();
      }
    });

    els.prodUrl.addEventListener("input", () => {
      const val = els.prodUrl.value.trim();
      if (!val) {
        els.detectedProviderHint.textContent = "Hệ thống sẽ tự nhận diện Shopee / TikTok / Lazada / AccessTrade.";
        return;
      }
      const detected = detectProvider(val);
      els.detectedProviderHint.textContent = `Nhận diện tự động: ${(PROVIDER_LABELS[detected] || PROVIDER_LABELS.other).label}`;
    });

    els.productForm.addEventListener("submit", handleSaveProduct);
    els.cancelEditBtn.addEventListener("click", resetProductForm);

    els.adminSearchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderProductList();
    });

    els.reloadBtn.addEventListener("click", async () => {
      try {
        if (state.gh.connected) {
          await loadProductsFromGitHub();
        } else {
          await loadProductsFromLocal();
        }
        toast("Đã tải lại dữ liệu mới nhất.", "success");
      } catch (err) {
        toast(`Không tải lại được: ${err.message}`, "error");
      }
    });

    els.adminProductList.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit]");
      if (editBtn) {
        startEditProduct(editBtn.dataset.edit);
        return;
      }
      const delBtn = e.target.closest("[data-delete]");
      if (delBtn) {
        deleteProduct(delBtn.dataset.delete);
        return;
      }
      const upBtn = e.target.closest("[data-move-up]");
      if (upBtn) {
        moveProduct(upBtn.dataset.moveUp, -1);
        return;
      }
      const downBtn = e.target.closest("[data-move-down]");
      if (downBtn) {
        moveProduct(downBtn.dataset.moveDown, 1);
      }
    });

    // Settings
    els.addCategoryBtn.addEventListener("click", () => {
      const val = els.newCategoryInput.value.trim();
      if (!val) return;
      if (!state.data.site.categories.includes(val)) {
        state.data.site.categories.push(val);
        renderSettingsForm();
        renderCategoryOptions();
      }
      els.newCategoryInput.value = "";
    });
    els.newCategoryInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        els.addCategoryBtn.click();
      }
    });
    els.categoryTagList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-cat]");
      if (!btn) return;
      const idx = Number(btn.dataset.removeCat);
      state.data.site.categories.splice(idx, 1);
      renderSettingsForm();
      renderCategoryOptions();
    });
    els.settingsForm.addEventListener("submit", handleSaveSettings);
  }

  async function verifyAdminAccess() {
    const auth = window.ShopTechAuth;
    if (!auth || !auth.isConfigured()) {
      els.adminAuthSetupNotice?.classList.remove("is-hidden");
      els.adminAuthGate?.classList.add("is-hidden");
      els.adminWorkspace?.classList.remove("is-hidden");
      return true;
    }

    els.adminWorkspace?.classList.add("is-hidden");
    els.adminAuthGate?.classList.remove("is-hidden");
    els.adminAuthGate.innerHTML = `<p style="margin:0;color:var(--text-muted);">Đang kiểm tra quyền truy cập Admin...</p>`;

    const user = await auth.getUser();
    if (!user) {
      els.adminAuthGate.innerHTML = `
        <h2 class="card-title" style="margin-bottom:8px;">Yêu cầu đăng nhập Admin</h2>
        <p class="card-subtitle" style="margin-bottom:18px;">Chỉ email quản trị viên đã xác thực mã OTP mới truy cập được trang này.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <a href="login.html?next=admin.html" class="btn btn-primary">Đăng nhập ngay</a>
          <a href="index.html" class="btn btn-outline">Về trang chủ</a>
        </div>
      `;
      return false;
    }

    if (!auth.isAdmin(user)) {
      els.adminAuthGate.innerHTML = `
        <h2 class="card-title" style="margin-bottom:8px;color:var(--danger);">Không có quyền truy cập</h2>
        <p class="card-subtitle" style="margin-bottom:18px;">
          Tài khoản <strong>${escapeHtml(user.email || "")}</strong> không phải tài khoản quản trị viên của ShopTech.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" id="gateSwitchBtn" class="btn btn-primary">Đổi tài khoản</button>
          <a href="index.html" class="btn btn-outline">Về trang chủ</a>
        </div>
      `;
      document.getElementById("gateSwitchBtn")?.addEventListener("click", async () => {
        await auth.signOut();
        window.location.href = "login.html?next=admin.html";
      });
      return false;
    }

    els.adminAuthGate.classList.add("is-hidden");
    els.adminWorkspace?.classList.remove("is-hidden");
    if (els.adminAccountPill && els.adminAccountEmail) {
      els.adminAccountPill.classList.remove("is-hidden");
      els.adminAccountPill.title = user.email || "";
      els.adminAccountEmail.textContent = auth.shortEmail(user.email);
    }
    els.adminLogoutBtn?.classList.remove("is-hidden");
    els.adminLogoutBtn?.addEventListener("click", async () => {
      await auth.signOut();
      window.location.href = "index.html";
    });
    return true;
  }

  async function init() {
    const allowed = await verifyAdminAccess();
    if (!allowed) return;

    const savedOwner = localStorage.getItem(STORAGE_KEYS.owner);
    const savedRepo = localStorage.getItem(STORAGE_KEYS.repo);
    const savedBranch = localStorage.getItem(STORAGE_KEYS.branch);
    const savedToken = localStorage.getItem(STORAGE_KEYS.token);

    if (savedOwner) {
      state.gh.owner = savedOwner;
      els.ghOwner.value = savedOwner;
    }
    if (savedRepo) {
      state.gh.repo = savedRepo;
      els.ghRepo.value = savedRepo;
    }
    if (savedBranch) {
      state.gh.branch = savedBranch;
      els.ghBranch.value = savedBranch;
    }

    bindEvents();

    if (savedToken) {
      els.ghToken.value = savedToken;
      els.rememberToken.checked = true;
      state.gh.token = savedToken;
      try {
        await ghRequest(`/repos/${encodeURIComponent(state.gh.owner)}/${encodeURIComponent(state.gh.repo)}`);
        state.gh.connected = true;
        await loadProductsFromGitHub();
        updateConnectionUI();
        return;
      } catch {
        state.gh.connected = false;
      }
    }

    updateConnectionUI();
    try {
      await loadProductsFromLocal();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  init();
})();
