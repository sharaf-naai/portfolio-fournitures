# VESPER

A responsive furniture storefront built with Vite, HTML, CSS and vanilla JavaScript. The six products, dimensions and USD prices in `catalog.js` are samples. The bag uses browser storage when available. Demo checkout reviews the bag and clears it on explicit completion. It sends no order or personal data and takes no payment.

## Run locally

Use Node.js 22.12+ or a recent supported release with npm. Development was tested on Node 26.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` to create the static site in `dist/` and `npm run preview` to preview it. Serve at the domain root. The original brief, reference files, PNGs and screenshots stay outside the production build.

## Photography and type

All 12 generated photographs are present. The full PNGs are in `originals/`. Run `node photos.js` to rebuild the 24 local WebPs in `public/images/`. The wide and portrait hero masters use their native widths of 1729 and 992 pixels. Room masters are 1122 pixels wide. No images were upscaled. Cormorant Garamond and Manrope Latin WOFF2 files from Fontsource and both licenses are in `public/fonts/`.

## Verification

- `npm test` passed the bag checks for repeated additions, quantity changes, removal, invalid inputs and the $11,350 subtotal for two Serein sofas and one Orme chair.
- `npm run build -- --screenshots` built the site and ran Playwright against Vite preview using installed Google Chrome. All four viewport runs passed at 1440 × 900, 1024 × 768, 390 × 844 and 320 × 700. See `screenshots/` for home, full page, product and bag views.
- Exercised header, footer and mobile navigation, room scrolling, filters, product links, back navigation, live search and clearing, Escape, visible keyboard focus, bag reload and removal, invalid storage recovery, review edits and demo completion. Checked all 12 image masters decode, one hero downloads per initial viewport, no page overflow and no reported console errors or failed requests.
- Checked reduced motion, 44px page controls and sampled background pixels under hero, header and material text at a 4.5:1 threshold. Tested 200% zoom-equivalent layout using a 720 × 450 CSS viewport at 2× density with touch input. The tests use Chrome emulation. Physical devices, other browser engines and screen readers were not tested. There was no existing lint setup.

## Before launch

Replace sample inventory and verify imagery against actual pieces. Connect inventory, payment, tax, shipping and order fulfillment before accepting purchases. Set the social image URL to the absolute production URL once the domain is known. No deployment was performed.
