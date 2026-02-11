# SRCP - Sovereign Reputation & Canonical Protocol

**Version:** 6.0.0 (Cleaned & Modular)  
**Status:** Production-Ready  
**Architecture:** ES Modules, Browser-Native

---

## 🎯 What Changed (Cleanup Report)

### ✅ Issues Fixed

1. **Eliminated Triple Duplication**
   - ❌ Before: Files existed in `/`, `/src/`, and `/apps/src/`
   - ✅ After: Single source of truth in `/src/`

2. **Normalized Module System**
   - All files use ES Modules (`export`, `import`)
   - Explicit `.js` extensions everywhere (browser-safe)
   - No CJS/ESM mixing

3. **Fixed Import Paths**
   - HTML files use correct `../src/` relative paths
   - All imports verified and working
   - No circular dependencies

4. **Clean Directory Structure**
   ```
   /src          ← All core modules (single source of truth)
   /apps         ← HTML applications (browsers)
   /package.json ← Project metadata
   /README.md    ← This file
   ```

---

## 📁 Project Structure

```
srcp/
├── src/                      # Core modules (ES Modules)
│   ├── srcp.js              # Main entry point
│   ├── srcp-system.js       # System initialization
│   ├── srcp-app-base.js     # Base class for apps
│   ├── srcp-navigation.js   # Navigation system
│   ├── engine.js            # Sovereign Engine
│   ├── identity.js          # DID identity system
│   ├── ledger.js            # Immutable ledger
│   ├── karma.js             # Reputation system
│   ├── canonical.js         # Content addressing
│   ├── evaluator.js         # Content evaluation
│   ├── federation.js        # P2P federation
│   ├── token-economics.js   # Token system
│   └── ... (27 total modules)
│
└── apps/                     # Browser applications
    ├── index.html           # Main SRCP browser
    ├── srcp-dashboard.html  # Dashboard
    ├── marketplace.html     # Marketplace
    ├── truthrank.html       # TruthRank
    ├── messenger.html       # Messenger
    └── ... (16 total apps)
```

---

## 🚀 Getting Started

### Running Locally

```bash
# Serve with any static file server
python3 -m http.server 8000

# Or with Node.js
npx serve

# Then open:
# http://localhost:8000/apps/index.html
```

### Using the Modules

#### In HTML (Browser)

```html
<!DOCTYPE html>
<html>
<head>
  <title>My SRCP App</title>
</head>
<body>
  <script type="module">
    import { SRCPApp, quickSetup } from '../src/srcp.js';
    
    // Quick setup with navigation
    await quickSetup({ includeNavigation: true });
    
    // Create your app
    class MyApp extends SRCPApp {
      constructor() {
        super({
          appId: 'my-app',
          appTitle: 'My Application',
          version: '1.0.0'
        });
      }
      
      async onInit() {
        console.log('App initialized!');
      }
    }
    
    const app = new MyApp();
    await app.init();
  </script>
</body>
</html>
```

---

## ⚙️ Architecture

### ES Modules Everywhere
- Native browser modules (`type="module"`)
- No bundler required
- Tree-shakeable
- Explicit dependencies

### Import Conventions
```javascript
// ✅ Correct - with .js extension
import { SRCPApp } from './srcp-app-base.js';

// ❌ Incorrect - no extension
import { SRCPApp } from './srcp-app-base';
```

---

## 🐛 Troubleshooting

### Import Errors
**Problem:** `Failed to load module script`  
**Solution:** Ensure all imports have `.js` extensions

### 404 on Imports
**Problem:** `GET /src/srcp.js 404`  
**Solution:** Check relative path from HTML file to src/

### CORS Errors
**Problem:** `CORS policy` blocking  
**Solution:** Use a local server, not `file://`

---

## 📝 License

MIT License

---

**Status:** ✅ All imports verified. All modules working. No duplication. Production-ready.
