/* ============================================================
   drafts.js
   Builds the three editable draft letters from the current
   state: Vrbo Resolution Center, BBB complaint, and Walton
   County Code Compliance / STVR Program.
   ============================================================ */

function fmtDate(d) {
  if (!d) return "[date not provided]";
  try {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  } catch (e) {
    return d;
  }
}

function fmtMoney(v) {
  if (!v) return "[amount not provided]";
  const n = Number(v);
  return isNaN(n) ? v : `$${n.toFixed(2)}`;
}

function val(v, fallback) {
  const t = (v || "").toString().trim();
  return t.length ? t : (fallback || "[not provided]");
}

/* Build a numbered list of the issues the user documented */
function issuesBlock(state, opts = {}) {
  if (!state.issues.length) return "  (No specific incidents have been documented yet — add them in the \"Document the Issues\" tab.)";
  return state.issues.map((issue, i) => {
    const lines = [];
    lines.push(`${i + 1}. [${issue.category}]${issue.dateOccurred ? " — " + fmtDate(issue.dateOccurred) : ""}`);
    if (issue.title) lines.push(`   ${issue.title}`);
    if (issue.description) lines.push(`   ${issue.description.split("\n").join("\n   ")}`);
    if (opts.includeSeverity && issue.severity) lines.push(`   Severity: ${issue.severity}`);
    return lines.join("\n");
  }).join("\n\n");
}

/* Build the citation list for selected reference items */
function citationsBlock(selectedIds, opts = {}) {
  const items = selectedIds
    .map(id => REFERENCE_BY_ID[id])
    .filter(Boolean);
  if (!items.length) return null;
  return items.map(item => {
    return `  - ${item.title} (${item.org})\n    ${item.url}`;
  }).join("\n");
}

/* Build the violations checklist block, grouped with citations */
function violationsBlock(violationIds) {
  const items = VIOLATION_CHECKLIST.filter(v => violationIds.includes(v.id));
  if (!items.length) return null;
  return items.map((v, i) => {
    const refs = v.refs.map(id => REFERENCE_BY_ID[id]).filter(Boolean);
    const refLines = refs.map(r => `       * ${r.title} — ${r.url}`).join("\n");
    return `  ${i + 1}. ${v.title}\n     ${v.description}\n     Relevant authority:\n${refLines}`;
  }).join("\n\n");
}

/* Build a simple list of attached evidence filenames + captions */
function evidenceBlock(images) {
  if (!images || !images.length) return "  (No photos attached yet — add them in the \"Evidence\" tab.)";
  return images.map((img, i) => {
    const caption = img.caption ? ` — ${img.caption}` : "";
    return `  ${i + 1}. ${img.name}${caption}`;
  }).join("\n");
}

function selectedRefIds(state, groupFilter) {
  return Object.entries(state.selectedRefs)
    .filter(([id, on]) => on && (!groupFilter || groupFilter.includes(id)))
    .map(([id]) => id);
}

const JURISDICTION_LABELS = {
  "unincorporated-walton": "unincorporated Walton County, Florida (e.g., Santa Rosa Beach, Miramar Beach, Inlet Beach, Dune Allen, Blue Mountain Beach)",
  "freeport": "the City of Freeport, Florida",
  "defuniak-springs": "the City of DeFuniak Springs, Florida",
  "paxton": "the Town of Paxton, Florida",
  "other": "[your city/jurisdiction]"
};

/* ============================================================
   1. Vrbo Resolution Center draft
   ============================================================ */
function generateVrboDraft(state, images) {
  const c = state.contact, l = state.listing;
  const vrboCitations = citationsBlock(selectedRefIds(state, ["vrbo-tos", "vrbo-bwc", "vrbo-ecp", "vrbo-help"]));
  const violations = violationsBlock(Object.keys(state.violations).filter(id => state.violations[id]));

  let out = "";
  out += `SUBJECT: Formal Complaint & Resolution Request — Reservation ${val(l.confirmationNumber, "[confirmation #]")} at "${val(l.propertyName, "[listing name]")}"\n\n`;
  out += `To: Vrbo Resolution Center / Trust & Safety Team\n`;
  out += `(Submit via Help Center case at help.vrbo.com, or in-app "Get Support")\n\n`;
  out += `From: ${val(c.name)}\n`;
  if (c.email) out += `Email: ${c.email}\n`;
  if (c.phone) out += `Phone: ${c.phone}\n`;
  out += `\nDear Vrbo Resolution Team,\n\n`;
  out += `I am writing to formally document serious issues with my stay and to request a resolution. Details of my reservation are below:\n\n`;
  out += `  Listing: ${val(l.propertyName)}\n`;
  out += `  Listing URL: ${val(l.listingUrl)}\n`;
  out += `  Property address: ${val(l.address)}\n`;
  out += `  Host: ${val(l.hostName)}\n`;
  out += `  Confirmation #: ${val(l.confirmationNumber)}\n`;
  out += `  Booking date: ${fmtDate(l.bookingDate)}\n`;
  out += `  Check-in: ${fmtDate(l.checkIn)}    Check-out: ${fmtDate(l.checkOut)}\n`;
  out += `  Guests: ${val(l.guests)}\n`;
  out += `  Amount paid: ${fmtMoney(l.amountPaid)}\n\n`;

  out += `SUMMARY OF ISSUES\n`;
  out += `-----------------\n`;
  out += issuesBlock(state, { includeSeverity: true }) + "\n\n";

  if (violations) {
    out += `POSSIBLE LOCAL CODE / REGISTRATION ISSUES OBSERVED\n`;
    out += `---------------------------------------------------\n`;
    out += `In addition to the issues above, I observed conditions that may indicate the property is out of compliance with ${JURISDICTION_LABELS[l.jurisdiction] || JURISDICTION_LABELS.other} short-term rental rules. I am also reporting these separately to the county, but I believe Vrbo's host standards and Terms of Service require hosts to comply with applicable law:\n\n`;
    out += violations + "\n\n";
  }

  if (vrboCitations) {
    out += `RELEVANT VRBO POLICIES\n`;
    out += `----------------------\n`;
    out += `I believe the following Vrbo policies entitle me to a resolution (refund, partial refund, and/or compensation):\n\n`;
    out += vrboCitations + "\n\n";
  }

  out += `EVIDENCE ATTACHED\n`;
  out += `-----------------\n`;
  out += evidenceBlock(images) + "\n\n";

  out += `REQUESTED RESOLUTION\n`;
  out += `---------------------\n`;
  out += `[Describe what you want: full/partial refund of $${val(l.amountPaid, "____")}, refund of the Vrbo service fee, compensation for alternative lodging, etc.]\n\n`;

  out += `Please treat this message as a formal complaint and provide a written response with a case/reference number. I am also reporting the registration and code-compliance issues described above to Walton County and, if needed, to the Better Business Bureau and the Florida DBPR.\n\n`;
  out += `Thank you for your prompt attention to this matter.\n\n`;
  out += `Sincerely,\n${val(c.name)}\n`;
  if (c.address) out += `${c.address}\n`;

  return out;
}

/* ============================================================
   2. Better Business Bureau complaint draft
   ============================================================ */
function generateBBBDraft(state, images) {
  const c = state.contact, l = state.listing;
  const violations = violationsBlock(Object.keys(state.violations).filter(id => state.violations[id]));
  const vrboCitations = citationsBlock(selectedRefIds(state, ["vrbo-tos", "vrbo-bwc", "vrbo-ecp"]));

  let out = "";
  out += `BBB COMPLAINT — Vrbo / Expedia Group\n`;
  out += `File at: https://www.bbb.org/us/tx/austin/profile/vacation-rentals/vrbo-0825-61260\n`;
  out += `(or, as the parent company: https://www.bbb.org/us/wa/bellevue/profile/online-travel-agency/expediacom-0654-90004878)\n\n`;

  out += `Business name: Vrbo (Expedia Group)\n`;
  out += `Your name: ${val(c.name)}\n`;
  if (c.email) out += `Your email: ${c.email}\n`;
  if (c.phone) out += `Your phone: ${c.phone}\n`;
  out += `\nWhat is the nature of your dispute?\n`;
  out += `Booking dispute / unresolved customer service issue regarding a Vrbo reservation.\n\n`;

  out += `Desired resolution: Refund / Other (specify below)\n\n`;

  out += `COMPLAINT NARRATIVE\n`;
  out += `-------------------\n`;
  out += `On ${fmtDate(l.bookingDate)}, I booked "${val(l.propertyName)}" (${val(l.listingUrl)}) through Vrbo, `;
  out += `located at ${val(l.address)}, for a stay from ${fmtDate(l.checkIn)} to ${fmtDate(l.checkOut)} `;
  out += `(Confirmation #${val(l.confirmationNumber)}, ${fmtMoney(l.amountPaid)} paid).\n\n`;

  out += `During my stay, I encountered the following problems:\n\n`;
  out += issuesBlock(state) + "\n\n";

  out += `I contacted Vrbo's Resolution Center about these issues `;
  out += `[add date(s) and case/reference number(s) once you have submitted the Vrbo draft], `;
  out += `but the matter has not been resolved to my satisfaction.\n\n`;

  if (violations) {
    out += `I also have reason to believe the property may not be in compliance with local short-term rental registration and safety requirements (see attached county complaint), which Vrbo's host standards require listings to meet.\n\n`;
  }

  if (vrboCitations) {
    out += `Under Vrbo's own policies, I believe I am entitled to a remedy:\n\n`;
    out += vrboCitations + "\n\n";
  }

  out += `EVIDENCE\n`;
  out += `--------\n`;
  out += evidenceBlock(images) + "\n\n";

  out += `RESOLUTION REQUESTED\n`;
  out += `---------------------\n`;
  out += `[State clearly what you want: e.g., "A full refund of ${fmtMoney(l.amountPaid)} including the Vrbo service fee, and written confirmation that this host's listing accuracy will be reviewed."]\n`;

  return out;
}

/* ============================================================
   3. Walton County Code Compliance / STVR Program draft
   ============================================================ */
function generateWaltonDraft(state, images) {
  const c = state.contact, l = state.listing;
  const checkedViolations = Object.keys(state.violations).filter(id => state.violations[id]);
  const violations = violationsBlock(checkedViolations);
  const legalCitations = citationsBlock(selectedRefIds(state, ["wc-2023-03", "wc-noise", "wc-code-compliance", "wc-stvr-program", "fl-509", "fl-162", "fl-dbpr"]));

  let out = "";
  out += `TO: Walton County Code Compliance Department\n`;
  out += `    (online complaint portal / 850-892-8157)\n`;
  out += `CC: Walton County Short-Term Vacation Rental Registration Program\n`;
  out += `    stvr@mywaltonfl.gov / 850-924-7887 / https://mywcfl.rentals\n\n`;

  out += `FROM: ${val(c.name)}\n`;
  if (c.email) out += `Email: ${c.email}\n`;
  if (c.phone) out += `Phone: ${c.phone}\n`;
  if (c.address) out += `Address: ${c.address}\n`;
  out += `\nSUBJECT: Short-Term Vacation Rental Complaint — ${val(l.address)}\n\n`;

  out += `To Whom It May Concern,\n\n`;
  out += `I am writing to report possible violations of Walton County's Short-Term Vacation Rental ordinance `;
  out += `(Ordinance 2023-03) and related county codes at the following property, located in ${JURISDICTION_LABELS[l.jurisdiction] || JURISDICTION_LABELS.other}:\n\n`;

  out += `  Property/listing name: ${val(l.propertyName)}\n`;
  out += `  Property address: ${val(l.address)}\n`;
  out += `  Vrbo listing URL: ${val(l.listingUrl)}\n`;
  out += `  STR registration/certificate # (if known): ${val(l.registrationNumber, "[unknown — please verify]")}\n`;
  out += `  Host/responsible party: ${val(l.hostName)}\n`;
  out += `  Dates of stay during which issues occurred: ${fmtDate(l.checkIn)} – ${fmtDate(l.checkOut)}\n\n`;

  out += `OBSERVED ISSUES / SUSPECTED VIOLATIONS\n`;
  out += `----------------------------------------\n`;
  if (violations) {
    out += violations + "\n\n";
  } else {
    out += `  (No specific violations selected yet — check items in the "Code & Policy Library" tab.)\n\n`;
  }

  out += `SUPPORTING INCIDENT DETAILS\n`;
  out += `-----------------------------\n`;
  out += issuesBlock(state) + "\n\n";

  if (legalCitations) {
    out += `APPLICABLE AUTHORITY\n`;
    out += `--------------------\n`;
    out += legalCitations + "\n\n";
  }

  out += `EVIDENCE ATTACHED\n`;
  out += `-----------------\n`;
  out += evidenceBlock(images) + "\n\n";

  out += `REQUESTED ACTION\n`;
  out += `-----------------\n`;
  out += `I respectfully request that Code Compliance:\n`;
  out += `  1. Verify whether this property holds a current Short-Term Vacation Rental registration/certificate and a valid Florida DBPR vacation rental license;\n`;
  out += `  2. Conduct an inspection of the property for the conditions described above; and\n`;
  out += `  3. Take appropriate enforcement action under Walton County Code 2023-03 / the Noise Ordinance and Florida Statutes Chapter 162 if violations are confirmed, beginning with the standard warning/citation process.\n\n`;

  out += `Please let me know if you need any additional information or evidence. Thank you for your attention to this matter.\n\n`;
  out += `Sincerely,\n${val(c.name)}\n`;

  return out;
}
