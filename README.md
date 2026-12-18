# Plykit — Your everyday toolkit

Plykit includes 48 browser tools for images, PDFs, text, data and archives. This package contains the finished static website. It is ready for GitHub and Cloudflare Pages.

## Publish from GitHub

1. Extract the ZIP. In the root of a new GitHub repository, upload the **dist folder**, this README and **OCR-LANGUAGES.md**. The repository should contain `dist/index.html`, `dist/assets/`, `dist/licenses.txt`, and `dist/_headers`. Keep the folder structure intact. A private repository keeps the repository history and files limited to authorized accounts.
2. In Cloudflare, open **Workers & Pages**, create a Pages project and choose the Git integration. Connect the GitHub account and grant access to the repository. Select its production branch, usually `main`.
3. Use the settings below, then choose **Save and Deploy**.

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Root directory | Repository root (leave blank) |
| Build command | `exit 0` |
| Build output directory | `dist` |
| Environment variables | None |

Cloudflare serves the files already in `dist`. A push to the production branch triggers a new deployment when automatic builds are enabled. No Node.js server, API keys, package installation, database, or paid widget is required.

For a local check, run `python3 -m http.server 3000 --directory dist` in the extracted folder and visit `http://localhost:3000`. Use HTTPS in production. Browser security restrictions can block modules and workers if you double-click the HTML file.

## Files and privacy

- The app processes inputs in the browser. It does not send file contents or pasted text to a server. Fonts, icons, and processing libraries are served from the same origin. The host may record ordinary requests for static assets. Extra OCR models are requested from jsDelivr with a GitHub fallback. Those services see the requested pack and your IP address. They receive no images, document contents or extracted text.
- Favorites, recent tool IDs, color theme, view, OCR languages, and sort order use the browser's local storage. Open **Privacy** in the footer to clear them.
- Public JavaScript is minified and source maps are omitted. Anyone who can access the website can still inspect what the browser downloads. Keep secrets out of the site.
- The original folded P logo is in `dist/assets/logo.svg`. You may use, modify and redistribute the mark without attribution. No trademark search or guarantee of exclusivity is included. Third-party components have separate license notices in `dist/licenses.txt`.

## Multilingual PDF and image extraction

Use **PDF Text Extractor** for documents or **Image to Text** for photos and screenshots.

1. Select the file. For a PDF, set a page range or leave the field empty to read every page.
2. For scans, select **Choose languages**. Search by name or script. Pick the main language first, followed by other languages present. You can use up to five packs together. The browser remembers your selection. Every extra model costs memory and time.
3. Start with **Fast**. Choose **Detailed** for tiny print. Check words, numbers, and punctuation before using OCR results.

### Text sources

- **Automatic** reads each PDF page’s embedded Unicode text first, including text replacements supplied by the PDF. It uses the selected OCR packs on empty pages and where it detects certain damaged character mappings. Manually select all languages in your scans. Automatic chooses the text source and cannot identify every language or broken font. When English is the only selection, signs of damaged Devanagari text also enable the included Hindi model. Choose a specific language such as Marathi or Nepali when appropriate. If OCR loses a recognized non-Latin script from the text layer, automatic mode keeps the original text and flags the page for review.
- **Embedded only** is fastest and skips OCR. It preserves mixed writing systems where the PDF supplies readable text.
- **OCR on all pages** reads the appearance of the page. Use it for legacy fonts, incomplete text layers, scans with only a selectable header, and incorrect extractions. Results can vary with layout, handwriting, image quality and typeface. In OCR results, synthetic joiners between Hindi consonants are removed to support exact searches.

Extraction runs on the device. OCR needs WebAssembly and background workers. Plykit uses SIMD acceleration when available and a standard WebAssembly engine otherwise. The standard engine may take longer. Repeating a successful extraction on the same open file with identical settings reuses its result in memory. Pages with a failed OCR fallback can be retried. Reset the tool or navigate away to clear it.

### Language coverage and first use

The package includes English, Hindi, and compact Latin, Cyrillic, and Devanagari script models. When needed, additional OCR packs from Tesseract fast 4.1.0 load over HTTPS. Each pack is checked against its known size and SHA-256 digest. Supported browsers cache public model files for repeat use. **Privacy** in the footer can clear the cache. When updating Cloudflare Pages, include the new `_headers` file so the browser can load the additional language packs.

See [OCR coverage](OCR-LANGUAGES.md) for all 123 language and variant packs and 37 script packs. Some official languages have no dedicated model. Where available, choose the appropriate shared script as a fallback. The script option can recognize characters across languages with differing accuracy. Display of uncommon glyphs may depend on fonts installed on the device.

## New export tools

- **PDF to PNG** exports rasterized pages at 72, 144 or 216 DPI. The default is 144 DPI. PNG compression is lossless for the rendered pixels. Text and vectors become part of the image. Select up to 60 pages per export, with a 24-megapixel limit per rendered page and 96 MiB per batch of output images. Multiple pages download as a ZIP.
- **Text Encoding Converter** reads plain text files up to 4 MiB and saves UTF-8. The first option reads UTF-8 and detects byte order marks on UTF-8 and UTF-16 files. Select an original encoding for older files. Supported choices include Shift JIS, Big5, EUC-KR, GB18030 and Windows code pages. Compare the preview with the original because several encodings can be valid for the same bytes. You can add a UTF-8 byte order mark for spreadsheet applications.

## Other tools

QR Code Reader reads a code from an image without opening a link. Remove PDF Pages creates a new document. Text Cleaner tidies spacing. Text Compare shows line changes. Unicode Inspector lists characters, code points and UTF-8 bytes, including invisible marks.

## Browsers and devices

Use HTTPS and a current full browser on Windows, macOS, Linux, ChromeOS, iPhone, iPad, or Android. Plykit targets current Chrome, Edge, Firefox, Safari and Samsung Internet. It requires JavaScript. Embedded app browsers can restrict workers, WebAssembly or downloads. Open the site in the device’s full browser if that happens.

- Use **Choose a file** with a touchscreen or keyboard. In Image Cropper, drag on the image or type pixel coordinates. Use the Categories icon on a narrow screen to reach any category.
- **Download** remains available for file results. On devices supporting file sharing, **Share** opens the device’s share sheet. You decide where to save or send the file. Plykit never sends your files automatically. If clipboard access is blocked, use the selected result to copy manually.
- The browser uses local fallbacks for WebP encoding, image adjustments, and ZIP and Gzip processing when native features are missing. For older browsers, use single-member Gzip archives. File checksums require Web Crypto. The page keeps working when preferences cannot be saved, but those preferences will be temporary.
- Device memory can limit large files before the listed limits. If an export fails, select fewer pages, reduce resolution or close other tabs. For faster text extraction, start with **Embedded only** for selectable PDFs. For scans choose only the OCR languages needed.
- If a phone saves an unexpected format, check the filename and extension in Files or Downloads. If the host serves stale scripts after an update, reload the page and make sure the complete new dist folder was deployed together.

## Formats and limits

| Input | Supported use |
| --- | --- |
| Images | Still JPEG, PNG and WebP. Up to 24 MiB per batch, 24 megapixels per image and 12,000 pixels on either side. Canvas exports remove metadata. JPEG and WebP exports are lossy. JPEG replaces transparent areas with white. |
| PDF | Up to 40 MiB per input batch. Use unlocked files. Text extraction can use embedded text or on-device multilingual OCR. Verify page order, fonts, forms, annotations and signatures after editing. |
| ZIP and Gzip | Up to 64 MiB of input and 96 MiB of unpacked content. ZIP extraction accepts single-volume Store or Deflate entries with UTF-8 or ASCII names. Encrypted or ZIP64 archives are unsupported. Only open files you trust. |
| Text and tables | Open text files up to 1.5 MB in UTF-8 or UTF-16 with a byte order mark. PDF text and CSV downloads use UTF-8 with a byte order mark. JavaScript, HTML and CSS formatters accept 250,000 characters. CSV requires unique headers and preserves header spacing. CSV export accepts flat JSON objects with unique field names. It preserves numeric tokens and prefixes formula-like strings with an apostrophe. Null and missing values become empty fields. Spreadsheet software may still round large numbers. Import those columns as text. |
| Numeric tools | Integer base conversion uses BigInt. Unit conversion uses floating-point arithmetic rounded to 13 significant digits. Color palettes are sampled approximations. |

Keep your originals. A browser may reject large or damaged documents and some decoders can recover incomplete files without warning. Review output before using it. The site includes helpful errors and limits, but cannot certify every file or guarantee lossless compression.

## Release checks

This release uses PDF.js 6.5.438, Tesseract.js Core 7.0.0, Prettier 3.10.3 and Lucide 1.94.0. The PDF.js worker includes a small change to expose PDF replacement text for multilingual extraction.

Automated checks exercise all 48 tools in a simulated browser interface with real file processing, including downloads, multilingual OCR samples and invalid inputs. Independent checks open generated PDFs, PNGs, JPGs, ZIPs and Gzip files. Additional checks simulate missing native browser features, evaluate responsive CSS rules, and compare required APIs against MDN browser compatibility data. These checks do not certify physical devices or individual browser releases. Loading a language pack checks that the engine can use it. Recognition quality still depends on the language, typeface and original document.

## Quick check after deploying

Search for “JSON”, open JSON Formatter and try its example. Replace it with invalid JSON to see the error. Try an image conversion and download the result. Check that a saved favorite is still present after reloading. If a script fails to start, confirm that the output directory is `dist`, that every asset was uploaded, and that the host serves JavaScript modules with a JavaScript MIME type.

