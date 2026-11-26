import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  "id": "media.photo-editor",
  "space": "media",
  "category": "image-edit",
  "slug": "photo-editor",
  "name": "Photo Editor",
  "tagline": "Crop, adjust, add text, or fix a photo in one click.",
  "keywords": [
    "image editor",
    "photo editor",
    "online image editor",
    "picture editor",
    "free photo editor",
    "black and white photo",
    "grayscale image",
    "sharpen image",
    "blur image",
    "auto enhance photo"
  ],
  "synonyms": [
    "photo editor",
    "online image editor",
    "picture editor"
  ],
  "jobs": [
    "crop & rotate",
    "filters & effects",
    "text overlays",
    "make a photo black and white",
    "sharpen or blur an image",
    "auto-enhance a photo"
  ],
  "template": "editor",
  "input": [],
  "output": [
    {
      "type": "image",
      "accept": [
        "image/jpeg",
        "image/png",
        "image/webp"
      ]
    }
  ],
  "engine": "client",
  "seo": {
    "title": "Photo Editor – Edit Images in Your Browser",
    "description": "Edit photos with crop, filters, text and drawing, or one-click black and white, sharpen and auto-enhance. Free, private, no sign-up. Runs in your browser.",
    "h1": "Photo Editor",
    "variants": [
      {
        "slug": "black-and-white",
        "presetId": "black-and-white",
        "title": "Black and White Photo – Grayscale Converter",
        "h1": "Make a Photo Black and White",
        "tagline": "Turn any photo grayscale, sepia or high-contrast.",
        "description": "Convert a photo to black and white with grayscale, sepia or high-contrast methods and download it. Free, private, no sign-up. Runs on your device."
      },
      {
        "slug": "sharpen",
        "presetId": "sharpen",
        "title": "Sharpen or Blur an Image Online",
        "h1": "Sharpen or Blur an Image",
        "tagline": "Sharpen soft photos or blur backgrounds.",
        "description": "Sharpen a soft photo or blur an image with adjustable strength and a before/after preview. Free, private, no sign-up. Runs on your device."
      },
      {
        "slug": "auto-enhance",
        "presetId": "auto-enhance",
        "title": "Auto Enhance Photo – One-Click Fix",
        "h1": "Auto-Enhance a Photo",
        "tagline": "Fix exposure, contrast and color in one click.",
        "description": "Fix exposure, contrast and color in one click, then fine-tune and download. Free, private, no sign-up. Your photo never leaves your device."
      }
    ]
  },
  "howTo": [
    "Pick a mode: Editor, Black & white, Blur & sharpen or Auto-enhance.",
    "Add your photo and adjust it.",
    "Download the result."
  ],
  "faq": [
    {
      "q": "Are my images uploaded anywhere?",
      "a": "No. All editing happens entirely in your browser. Your images never leave your device."
    },
    {
      "q": "Is my data uploaded?",
      "a": "No. Image Editor runs in your browser, so your files and text stay on your device."
    },
    {
      "q": "Is it free?",
      "a": "Yes. There is no sign-up, no watermark and no daily limit."
    },
    {
      "q": "Does it work on my phone?",
      "a": "Yes. It works in any modern browser on phones, tablets and computers."
    }
  ],
  "related": [
    "media.compress-image",
    "media.resize-image",
    "media.crop-image",
    "media.add-text-to-image"
  ],
  "legacySlugs": [
    "image-editor"
  ],
  "status": "live",
  "offline": true
};

export default manifest;
