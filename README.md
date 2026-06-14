# Vrbo Stay Complaint Builder

A free, static, browser-only tool for documenting problems with a Vrbo stay
and turning them into ready-to-send drafts for:

- **Vrbo's Resolution Center** (refund / resolution request)
- **The Better Business Bureau** (complaint against Vrbo / Expedia Group)
- **Walton County, FL Code Compliance** & the Short-Term Vacation Rental
  Registration Program (suspected ordinance / safety violations)

It also includes a curated reference library of the actual Vrbo policies,
Florida statutes, and Walton County ordinances most relevant to short-term
rental complaints, and a checklist of common STR code violations — each
linked back to its source so you can verify and cite it yourself.

## How it works

Everything runs entirely in your browser:

- Form data (your contact info, stay details, documented issues, and which
  citations/violations apply) is saved to **`localStorage`**.
- Photos you attach as evidence are saved to **`IndexedDB`**.
- **Nothing is uploaded anywhere** — this is a static site with no backend
  and no analytics. Clearing your browser data or using a different
  browser/device will start you over.

### Using the tool

1. **Your Stay & Listing** — enter your contact info and the booking/listing
   details (Vrbo URL, dates, confirmation #, amount paid, jurisdiction).
2. **Document Issues** — add one entry per problem (category, date,
   description, severity).
3. **Evidence** — upload photos and add a short caption to each.
4. **Code & Policy Library** — check off any code violations you observed
   and any policies you want cited; each links to its original source.
5. **Draft Letters** — generate, edit, copy, or download plain-text drafts
   for Vrbo, the BBB, and Walton County. The "printable report" combines
   everything (including photos) into one document you can save as a PDF.

> **Disclaimer:** This tool helps you organize facts and locate public
> sources. It is **not legal advice**. Verify every citation and review each
> draft before sending it.

## Hosting on GitHub Pages

This site is fully static (HTML/CSS/JS, no build step). To publish it:

1. Go to the repository's **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Set **Branch** to `main` and the folder to **`/ (root)`**, then **Save**.
4. GitHub will publish the site at `https://<username>.github.io/<repo>/`.

## Project structure

```
index.html        Main page / tab layout
css/style.css      Styling
js/data.js         Reference library: Vrbo policies, FL statutes, Walton
                    County ordinances, and the violation checklist
js/storage.js      localStorage + IndexedDB helpers
js/drafts.js       Draft letter generators
js/app.js          UI wiring (tabs, forms, gallery, drafts)
```
