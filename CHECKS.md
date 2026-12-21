# Plykit release checks

The local integration run passed 172 checks across 48 tools, including mixed Hindi and English OCR. The PDF tests separately checked English, Hindi ActualText and an image-only scan. Scanned PDFs show a readable error and do not start OCR.

The browser checks used Chromium, Firefox and WebKit in a Linux test environment. They covered five viewport widths from 320 to 1360 pixels, light and dark themes, the motion preference, FAQ controls, screenshot preparation, a simulated successful submission, text extraction from PDF and mixed-language image recognition. These checks do not cover every physical device, assistive technology or browser version.

A local Cloudflare email simulation produced a JPEG matching the attachment input byte for byte. Live delivery and inbox previews were not tested. The Worker passed its local tests and Wrangler dry run. The direct package update check returned no outdated packages at test time. npm audit reported zero known vulnerabilities.

## Processing time by tool

This is one local run of synthetic examples in Node.js with a simulated browser DOM, local files, canvas and real OCR WebAssembly. Time starts when the tool form is submitted and ends when the result appears in the test harness. It excludes file selection, network transfer and saving. Tools reuse some modules in the test run. These numbers help identify heavy operations and do not predict visitor wait times.

Image to Text used an 1850 × 535 mixed-script image. In separate local browser tests, it took about 4 seconds in Chromium, 14 seconds in WebKit and 26 seconds in Firefox. Browser runs shared CPU with other work, so these timings are not a controlled browser comparison. First use on a slower connection can take longer. Crop to the relevant text or choose the known languages under Advanced to skip script detection.

Image to PDF used a PNG and WebP sample. Compatible baseline JPEGs now embed directly without converting the photo to a PNG. Images with orientation information, color profiles or other metadata still use the rendering path.

| Tool | Sample time in ms |
| --- | ---: |
| Image to Text | 2183 |
| Image to PDF | 964 |
| PDF to JPG | 389 |
| PDF Merger | 222 |
| QR Code Generator | 180 |
| HTML Formatter | 110 |
| Image Compressor | 87 |
| QR Code Reader | 77 |
| PDF to PNG | 68 |
| Word Counter | 39 |
| ZIP Extractor | 39 |
| JSON Formatter | 38 |
| PDF Splitter | 30 |
| JavaScript Formatter | 27 |
| PDF Text Extractor | 26 |
| ZIP Compressor | 21 |
| CSS Formatter | 18 |
| Image Converter | 17 |
| Email Extractor | 13 |
| Unit Converter | 13 |
| Image Resizer | 12 |
| Unicode Inspector | 11 |
| Text Encoding Converter | 11 |
| Color Converter | 10 |
| Text Compare | 10 |
| PDF Page Extractor | 10 |
| Rotate PDF | 10 |
| File Checksum | 10 |
| Remove PDF Pages | 8 |
| Color Extractor | 7 |
| Gzip Compressor | 7 |
| Password Generator | 6 |
| Image Editor | 5 |
| CSV to JSON | 5 |
| JSON to CSV | 5 |
| Find and Replace | 5 |
| Line Sorter | 5 |
| Image Cropper | 4 |
| Base64 Converter | 4 |
| Link Extractor | 4 |
| Gzip Extractor | 4 |
| Timestamp Converter | 4 |
| Case Converter | 3 |
| JSON Minifier | 3 |
| URL Encoder | 3 |
| UUID Generator | 3 |
| Text Cleaner | 3 |
| Number Base Converter | 3 |
