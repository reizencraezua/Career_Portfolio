# Career Portfolio — React + Vite

A responsive professional career portfolio converted into a clean React + Vite + JavaScript application with standard CSS. No Tailwind CSS or TypeScript is used.

## Requirements
- Node.js 18+
- npm
- VS Code (recommended)

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Production build

```bash
npm run build
npm run preview
```

## Add your own documents and images

The portfolio includes in-browser upload slots for previewing PDFs and images. These previews are temporary and are not persisted after refreshing the page. For files that should appear automatically on the public website, copy them into the matching folders under `public/` and update the relevant component to reference their public paths.

Suggested locations:
- `public/documents/` — resume, cover letter, recommendation letters, assessment report
- `public/images/` — profile photo and certificate images
- `public/projects/` — project screenshots

Only publish files you are comfortable making publicly accessible. Remove or redact private contact details, signatures, and identification numbers where appropriate.

## Personalization checklist
- Confirm academic year and graduation status.
- Add a professional email address.
- Add actual GitHub and LinkedIn links if desired.
- Add genuine recommendation letters, certificates, and assessment results.
- Add verified project contributions and repository/live links.
- Replace the profile photo placeholder with your chosen image.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository in Vercel.
3. Vercel should detect Vite automatically.
4. Build command: `npm run build`
5. Output directory: `dist`
