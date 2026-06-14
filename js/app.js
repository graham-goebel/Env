/* ============================================================
   app.js
   Wires up the UI: tabs, forms, issue list, evidence gallery,
   reference library / violation checklist, and draft generation.
   ============================================================ */

let state = loadState();
let saveTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initContactAndListingForm();
  renderIssues();
  initAddIssue();
  initImageUpload();
  renderImageGallery();
  renderViolationChecklist();
  renderReferenceLibrary();
  initDraftButtons();
  initFooter();
});

/* ---------------- Persistence helper ---------------- */

function persist() {
  saveState(state);
  const statusEl = document.getElementById("save-status");
  statusEl.textContent = "Saved ✓";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    statusEl.textContent = "All changes save automatically in this browser.";
  }, 1500);
}

/* ---------------- Tabs ---------------- */

function initTabs() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  document.querySelectorAll(".subtab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".subtab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".subtab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.subtab).classList.add("active");
    });
  });
}

/* ---------------- Tab 1: Contact + Listing ---------------- */

function initContactAndListingForm() {
  const contactFields = ["name", "email", "phone", "address"];
  contactFields.forEach(field => {
    const el = document.getElementById("c-" + field);
    el.value = state.contact[field] || "";
    el.addEventListener("input", () => {
      state.contact[field] = el.value;
      persist();
    });
  });

  const listingFields = [
    "propertyName", "listingUrl", "registrationNumber", "address", "jurisdiction",
    "hostName", "platform", "checkIn", "checkOut", "bookingDate",
    "confirmationNumber", "amountPaid", "guests"
  ];
  listingFields.forEach(field => {
    const el = document.getElementById("l-" + field);
    if (!el) return;
    if (state.listing[field]) el.value = state.listing[field];
    el.addEventListener("input", () => {
      state.listing[field] = el.value;
      persist();
    });
    el.addEventListener("change", () => {
      state.listing[field] = el.value;
      persist();
    });
  });
}

/* ---------------- Tab 2: Issues ---------------- */

function uid() {
  return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function initAddIssue() {
  document.getElementById("add-issue").addEventListener("click", () => {
    state.issues.push({
      id: uid(),
      category: ISSUE_CATEGORIES[0],
      title: "",
      description: "",
      dateOccurred: "",
      severity: "Moderate"
    });
    persist();
    renderIssues();
  });
}

function renderIssues() {
  const container = document.getElementById("issues-list");
  container.innerHTML = "";

  if (!state.issues.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "No issues added yet. Click “+ Add an issue” below for each problem you experienced.";
    container.appendChild(empty);
    return;
  }

  state.issues.forEach((issue, index) => {
    const card = document.createElement("div");
    card.className = "issue-card";

    const header = document.createElement("div");
    header.className = "issue-card-header";
    const h3 = document.createElement("h3");
    h3.textContent = `Issue #${index + 1}`;
    const removeBtn = document.createElement("button");
    removeBtn.className = "btn btn-danger btn-small";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      state.issues.splice(index, 1);
      persist();
      renderIssues();
    });
    header.appendChild(h3);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "grid two-col";

    // Category
    const catLabel = document.createElement("label");
    catLabel.textContent = "Category";
    const catSelect = document.createElement("select");
    ISSUE_CATEGORIES.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      if (cat === issue.category) opt.selected = true;
      catSelect.appendChild(opt);
    });
    catSelect.addEventListener("change", () => {
      issue.category = catSelect.value;
      persist();
    });
    catLabel.appendChild(catSelect);
    grid.appendChild(catLabel);

    // Date occurred
    const dateLabel = document.createElement("label");
    dateLabel.textContent = "Date it occurred";
    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = issue.dateOccurred || "";
    dateInput.addEventListener("input", () => {
      issue.dateOccurred = dateInput.value;
      persist();
    });
    dateLabel.appendChild(dateInput);
    grid.appendChild(dateLabel);

    // Severity
    const sevLabel = document.createElement("label");
    sevLabel.textContent = "Severity";
    const sevSelect = document.createElement("select");
    ["Minor", "Moderate", "Severe"].forEach(sev => {
      const opt = document.createElement("option");
      opt.value = sev;
      opt.textContent = sev;
      if (sev === issue.severity) opt.selected = true;
      sevSelect.appendChild(opt);
    });
    sevSelect.addEventListener("change", () => {
      issue.severity = sevSelect.value;
      persist();
    });
    sevLabel.appendChild(sevSelect);
    grid.appendChild(sevLabel);

    // Title
    const titleLabel = document.createElement("label");
    titleLabel.textContent = "Short title";
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.placeholder = "e.g., No working smoke detectors";
    titleInput.value = issue.title || "";
    titleInput.addEventListener("input", () => {
      issue.title = titleInput.value;
      persist();
    });
    titleLabel.appendChild(titleInput);
    grid.appendChild(titleLabel);

    card.appendChild(grid);

    // Description
    const descLabel = document.createElement("label");
    descLabel.textContent = "Description (be specific: dates, times, what happened, who you spoke to)";
    const descArea = document.createElement("textarea");
    descArea.placeholder = "Describe what happened in detail...";
    descArea.value = issue.description || "";
    descArea.addEventListener("input", () => {
      issue.description = descArea.value;
      persist();
    });
    descLabel.appendChild(descArea);
    card.appendChild(descLabel);

    container.appendChild(card);
  });
}

/* ---------------- Tab 3: Evidence / Images ---------------- */

function initImageUpload() {
  document.getElementById("image-input").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      await addImage({
        id: uid(),
        name: file.name,
        caption: "",
        type: file.type,
        blob: file
      });
    }
    e.target.value = "";
    renderImageGallery();
  });
}

async function renderImageGallery() {
  const gallery = document.getElementById("image-gallery");
  gallery.innerHTML = "";
  const images = await getAllImages();

  if (!images.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "No photos added yet.";
    gallery.appendChild(empty);
    return;
  }

  images.forEach(img => {
    const card = document.createElement("div");
    card.className = "image-card";

    const image = document.createElement("img");
    image.src = URL.createObjectURL(img.blob);
    image.alt = img.name;
    card.appendChild(image);

    const body = document.createElement("div");
    body.className = "image-card-body";

    const nameDiv = document.createElement("div");
    nameDiv.className = "image-name";
    nameDiv.textContent = img.name;
    body.appendChild(nameDiv);

    const captionInput = document.createElement("input");
    captionInput.type = "text";
    captionInput.placeholder = "Caption (e.g., broken smoke detector)";
    captionInput.value = img.caption || "";
    captionInput.addEventListener("input", async () => {
      await updateImageCaption(img.id, captionInput.value);
    });
    body.appendChild(captionInput);

    const removeBtn = document.createElement("button");
    removeBtn.className = "btn btn-danger btn-small";
    removeBtn.textContent = "Delete photo";
    removeBtn.addEventListener("click", async () => {
      await deleteImage(img.id);
      renderImageGallery();
    });
    body.appendChild(removeBtn);

    card.appendChild(body);
    gallery.appendChild(card);
  });
}

/* ---------------- Tab 4: Violation checklist + Reference library ---------------- */

function renderViolationChecklist() {
  const container = document.getElementById("violation-checklist");
  container.innerHTML = "";

  VIOLATION_CHECKLIST.forEach(item => {
    const wrap = document.createElement("div");
    wrap.className = "violation-item";

    const label = document.createElement("label");
    label.className = "check-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !!state.violations[item.id];
    checkbox.addEventListener("change", () => {
      state.violations[item.id] = checkbox.checked;
      persist();
    });

    const span = document.createElement("span");
    span.textContent = item.title;

    label.appendChild(checkbox);
    label.appendChild(span);
    wrap.appendChild(label);

    const desc = document.createElement("p");
    desc.className = "desc";
    desc.textContent = item.description;
    wrap.appendChild(desc);

    const refs = document.createElement("div");
    refs.className = "refs";
    item.refs.forEach(refId => {
      const ref = REFERENCE_BY_ID[refId];
      if (!ref) return;
      const a = document.createElement("a");
      a.href = ref.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = `→ ${ref.title}`;
      refs.appendChild(a);
    });
    wrap.appendChild(refs);

    container.appendChild(wrap);
  });
}

const LIBRARY_GROUPS = [
  { key: "vrbo", label: "Vrbo / Expedia Group Policies" },
  { key: "florida", label: "Florida State Law & Agencies" },
  { key: "waltonCounty", label: "Walton County, FL Ordinances & Contacts" },
  { key: "bbb", label: "Better Business Bureau" }
];

function renderReferenceLibrary() {
  const container = document.getElementById("reference-library");
  container.innerHTML = "";

  LIBRARY_GROUPS.forEach(group => {
    const groupDiv = document.createElement("div");
    groupDiv.className = "library-group";

    const h3 = document.createElement("h3");
    h3.textContent = group.label;
    groupDiv.appendChild(h3);

    REFERENCE_LIBRARY[group.key].forEach(item => {
      const wrap = document.createElement("div");
      wrap.className = "reference-item";

      const label = document.createElement("label");
      label.className = "check-label";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = !!state.selectedRefs[item.id];
      checkbox.addEventListener("change", () => {
        state.selectedRefs[item.id] = checkbox.checked;
        persist();
      });

      const span = document.createElement("span");
      span.textContent = item.title;
      const orgSpan = document.createElement("span");
      orgSpan.className = "org";
      orgSpan.textContent = item.org;

      label.appendChild(checkbox);
      label.appendChild(span);
      label.appendChild(orgSpan);
      wrap.appendChild(label);

      const summary = document.createElement("p");
      summary.className = "desc";
      summary.textContent = item.summary;
      wrap.appendChild(summary);

      const useFor = document.createElement("p");
      useFor.className = "use-for";
      useFor.textContent = "When to cite: " + item.useFor;
      wrap.appendChild(useFor);

      const refs = document.createElement("div");
      refs.className = "refs";
      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = `→ ${item.url}`;
      refs.appendChild(a);
      if (item.contact) {
        const contactP = document.createElement("div");
        contactP.style.marginTop = "0.25rem";
        const bits = [];
        if (item.contact.phone) bits.push("Phone: " + item.contact.phone);
        if (item.contact.email) bits.push("Email: " + item.contact.email);
        contactP.textContent = bits.join(" · ");
        refs.appendChild(contactP);
      }
      wrap.appendChild(refs);

      groupDiv.appendChild(wrap);
    });

    container.appendChild(groupDiv);
  });
}

/* ---------------- Tab 5: Drafts ---------------- */

function initDraftButtons() {
  document.querySelectorAll("[data-generate]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const images = await getAllImages();
      const kind = btn.dataset.generate;
      let text = "";
      if (kind === "vrbo") text = generateVrboDraft(state, images);
      if (kind === "bbb") text = generateBBBDraft(state, images);
      if (kind === "walton") text = generateWaltonDraft(state, images);
      document.getElementById(kind + "-text").value = text;
    });
  });

  document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const textarea = document.getElementById(btn.dataset.copy);
      try {
        await navigator.clipboard.writeText(textarea.value);
        flashButton(btn, "Copied!");
      } catch (e) {
        textarea.select();
        document.execCommand("copy");
        flashButton(btn, "Copied!");
      }
    });
  });

  document.querySelectorAll("[data-download]").forEach(btn => {
    btn.addEventListener("click", () => {
      const textarea = document.getElementById(btn.dataset.download);
      const blob = new Blob([textarea.value], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = btn.dataset.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  });

  document.getElementById("print-report").addEventListener("click", openPrintableReport);

  // Pre-fill drafts on first load
  document.querySelector('[data-generate="vrbo"]').click();
  document.querySelector('[data-generate="bbb"]').click();
  document.querySelector('[data-generate="walton"]').click();
}

function flashButton(btn, msg) {
  const original = btn.textContent;
  btn.textContent = msg;
  setTimeout(() => { btn.textContent = original; }, 1200);
}

/* ---------------- Printable report ---------------- */

async function openPrintableReport() {
  const images = await getAllImages();
  const imagesWithData = await Promise.all(images.map(async img => ({
    name: img.name,
    caption: img.caption,
    dataUrl: await blobToDataURL(img.blob)
  })));

  const vrboText = document.getElementById("vrbo-text").value || generateVrboDraft(state, images);
  const bbbText = document.getElementById("bbb-text").value || generateBBBDraft(state, images);
  const waltonText = document.getElementById("walton-text").value || generateWaltonDraft(state, images);

  const win = window.open("", "_blank");
  const esc = (s) => (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  let html = `<!DOCTYPE html><html><head><title>Vrbo Complaint Report</title>`;
  html += `<style>
    body { font-family: Georgia, serif; max-width: 800px; margin: 2rem auto; color: #222; }
    h1, h2 { border-bottom: 2px solid #ccc; padding-bottom: 0.25rem; }
    pre { white-space: pre-wrap; font-family: "Courier New", monospace; font-size: 0.85rem; background: #f7f7f7; padding: 1rem; border: 1px solid #ddd; }
    .photo { margin: 1rem 0; }
    .photo img { max-width: 100%; border: 1px solid #ccc; }
    .photo .cap { font-size: 0.85rem; color: #555; font-style: italic; }
    @media print { .pagebreak { page-break-before: always; } }
  </style></head><body>`;

  html += `<h1>Vrbo Stay Complaint Report</h1>`;
  html += `<p><strong>Prepared by:</strong> ${esc(state.contact.name)}</p>`;
  html += `<p><strong>Property:</strong> ${esc(state.listing.propertyName)} &mdash; ${esc(state.listing.address)}</p>`;
  html += `<p><strong>Stay dates:</strong> ${esc(state.listing.checkIn)} to ${esc(state.listing.checkOut)}</p>`;

  html += `<h2>Photo Evidence</h2>`;
  if (imagesWithData.length) {
    imagesWithData.forEach((img, i) => {
      html += `<div class="photo"><img src="${img.dataUrl}" alt="${esc(img.name)}">`;
      html += `<div class="cap">Photo ${i + 1}: ${esc(img.caption || img.name)}</div></div>`;
    });
  } else {
    html += `<p>No photos attached.</p>`;
  }

  html += `<div class="pagebreak"></div><h2>Draft: Vrbo Resolution Center</h2><pre>${esc(vrboText)}</pre>`;
  html += `<div class="pagebreak"></div><h2>Draft: Better Business Bureau</h2><pre>${esc(bbbText)}</pre>`;
  html += `<div class="pagebreak"></div><h2>Draft: Walton County Code Compliance</h2><pre>${esc(waltonText)}</pre>`;

  html += `</body></html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

/* ---------------- Footer ---------------- */

function initFooter() {
  document.getElementById("clear-all").addEventListener("click", async () => {
    if (!confirm("This will permanently delete all saved text and photos from this browser. Continue?")) return;
    clearState();
    await clearImages();
    state = loadState();
    location.reload();
  });
}
