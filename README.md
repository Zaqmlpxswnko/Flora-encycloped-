

# 🌿 Flora Arcana

### ✨ 3D Rare & Endangered Plant Encyclopedia

An interactive **3D botanical encyclopedia** showcasing **5,000 rare, endangered, and critically endangered plant species** — rendered procedurally in real time with scientific taxonomic dossiers and cultivation guides.

[**🚀 Explore Live App**](https://zaqmlpxswnko.github.io/Flora-encycloped-/) · [**🐛 Report Issue**](https://github.com/zaqmlpxswnko/Flora-encycloped-/issues) · [**📂 Source Code**](https://github.com/zaqmlpxswnko/Flora-encycloped-)
<img width="1440" height="900" alt="09-top-angle-water-lily" src="https://github.com/user-attachments/assets/f20d5f66-4729-428c-ae7b-9130446bcfcb" /><img width="1440" height="900" alt="01-hero-nepenthes-rajah" src="https://github.com/user-attachments/assets/01a6a581-7976-42e7-b309-95256ba3d0dc" />
<img width="1440" height="900" alt="07-encyclopedia-split-view" src="https://github.com/user-attachments/assets/a89ff0cb-7906-4ab9-8c9d-1a490b2d0b9c" />


## ✨ Features

| Feature | Description | 
| ----- | ----- | 
| 🪴 **5,000 Interactive 3D Specimens** | Explore rare flora — like *Cypripedium kinabaluensis f. rosea* — procedurally generated in realistic studio pots on a rotating pedestal. | 
| 🎥 **3D Viewport & Camera Presets** | Drag to rotate $360^\circ$, scroll to zoom, and switch between **3/4**, **Top**, **Side**, and **Detail** camera views. | 
| 🌗 **Lighting & Auto-Rotate** | Toggle **Auto-Rotate** and switch between **Day** and **Dusk** studio lighting moods. | 
| 🔎 **Botanical Index & Search** | Instant search across scientific names, common names, families, and regions (*Asia*, *Borneo*, *Orchidaceae*). | 
| 🏷️ **Conservation Filters** | Filter specimens by conservation status (`CR`, etc.), sort by rarity, and bookmark your favorites. | 
| 🧬 **Scientific Dossiers** | Dive into **Specimen**, **Care Guide**, **Taxonomy**, and **Saved** tabs for every plant. | 

## 🎮 Controls Guide

* 🖱️ **Left Click + Drag** → Rotate camera $360^\circ$ around the specimen

* 🔍 **Scroll Wheel / Pinch** → Zoom in to inspect foliage & flower details

* 📐 **Bottom Dock** → Jump straight to `3/4`, `Top`, `Side`, or `Detail` presets

* 🔖 **Save Button** → Bookmark rare species locally to your **Saved** collection

## 🛠️ Tech Stack

* ⚛️ **React & TypeScript** — Modular UI and strongly typed botanical data

* 🧊 **Three.js** — Procedural 3D plant geometry, dynamic pots, and custom canvas textures

* ⚡ **Vite** — Lightning-fast dev server and optimized production bundling

* 🎨 **Tailwind CSS** — Sleek, responsive botanical studio interface

* 🤖 **GitHub Actions** — Automated build & deployment to **GitHub Pages**

## 📁 Project Structure

```
📦 Flora-encycloped-
├── 📂 .github/workflows/
│   └── 📄 deploy.yml          # 🚀 Automated Vite build & GitHub Pages deployment
├── 📂 src/
│   ├── 📂 components/         # 🧩 TopBar, ControlDock, CatalogDrawer, SpecimenDrawer, PlantViewport
│   ├── 📂 data/               # 🗃️ 5,000-plant catalog, curated specimens, types & filters
│   ├── 📂 three/              # 🌳 Procedural 3D plant builder, pots, textures & RNG utilities
│   ├── 📄 App.tsx             # 🏠 Main application shell
│   ├── 📄 index.css           # 🎨 Global styles
│   └── 📄 main.tsx            # 🚪 Entry point
├── 📄 index.html
├── 📄 package.json
├── 📄 tsconfig.json
└── 📄 vite.config.ts          # ⚙️ Configured with base: './' for GitHub Pages

```

## 💻 Running Locally

1. **Clone the repository**

   ```
   git clone https://github.com/zaqmlpxswnko/Flora-encycloped-.git
   cd Flora-encycloped-
   
   ```

2. **Install dependencies**

   ```
   npm install
   
   ```

3. **Start the development server**

   ```
   npm run dev
   
   ```

4. **Build for production**

   ```
   npm run build
   
   ```

## 🚀 Deployment

This repository deploys automatically to **GitHub Pages** on every push to `main` via `.github/workflows/deploy.yml`:

* ⚙️ `vite.config.ts` sets `base: './'` so compiled scripts and 3D assets load cleanly under the `/Flora-encycloped-/` subpath.

* 🌐 GitHub Pages **Source** is set to **GitHub Actions** under repository **Settings → Pages**.

---

> **📝 Note:** Made with a combination of **AI and human contribution** 🤝🤖

Made with 💚 for rare & endangered flora around the world.
