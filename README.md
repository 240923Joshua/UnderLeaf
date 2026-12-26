# UnderLeaf

An offline-first desktop LaTeX editor and Overleaf alternative built with **Electron**, **React**, **Vite**, and **Monaco Editor**.

## Features
- **Monaco Code Editor** for `.tex` editing with syntax highlighting
- **Live PDF Preview** powered by `react-pdf` and `pdfjs-dist`
- **Local LaTeX Compilation** with automatic `pdflatex` / MiKTeX detection, installation, and configuration
- **Project Management** stored locally in app user data with an embedded Express static server
- **Windows Desktop Packaging** via `electron-builder` (NSIS installer)

## Tech Stack
- **Desktop**: Electron, Node.js, Express
- **Frontend**: React 19, Vite, Monaco Editor, React-PDF / PDF.js
- **Build**: `electron-builder`

## Getting Started
```bash
# Install root & frontend dependencies
npm install
npm --prefix frontend install

# Run in development mode
npm run dev

# Build Windows installer
npm run dist
```