# SRCP Quick Start Guide

Get up and running in 60 seconds.

---

## Step 1: Start the Server

```bash
./serve.sh
```

Or manually:
```bash
python3 -m http.server 8000
```

---

## Step 2: Open Browser

Navigate to:
```
http://localhost:8000/apps/index.html
```

---

## Step 3: Explore Apps

Click any app tile:
- 🛒 **Marketplace** → Decentralized marketplace
- 💰 **DecentralBank** → Token banking
- 💼 **SkillSwap** → Skill exchange
- 🏛️ **GovChain** → Governance
- 📚 **KnowledgeChain** → Knowledge sharing
- 🧠 **TruthRank** → Content verification
- 📊 **Dashboard** → System overview
- 💬 **Messenger** → P2P messaging

---

## Step 4: Check Console

You should see:
```
✅ SRCP System auto-loaded
✅ Navigation ready
```

**No errors = everything works! 🎉**

---

## Creating Your Own App

### Method 1: Copy Template

```bash
cp apps/demo.html apps/my-app.html
```

Edit the imports:
```html
<script type="module">
  import { SRCPApp, quickSetup } from '../src/srcp.js';
  
  await quickSetup({ includeNavigation: true });
  
  class MyApp extends SRCPApp {
    constructor() {
      super({
        appId: 'my-app',
        appTitle: 'My Awesome App',
        version: '1.0.0'
      });
    }
    
    async onInit() {
      // Your initialization code
      console.log('My app is ready!');
    }
  }
  
  const app = new MyApp();
  await app.init();
  window.app = app;
</script>
```

### Method 2: Import Modules Directly

```html
<script type="module">
  // Import specific modules
  import { Identity } from '../src/identity.js';
  import { Ledger } from '../src/ledger.js';
  import { KarmaSystem } from '../src/karma.js';
  
  // Use them
  const identity = await Identity.create('alice');
  const ledger = new Ledger(identity);
  const karma = new KarmaSystem();
  
  console.log('Identity:', identity.did);
</script>
```

---

## Common Patterns

### Full SRCP System
```javascript
import SRCP from '../src/srcp.js';
await SRCP.initialize();
```

### App with Navigation
```javascript
import { SRCPApp, quickSetup } from '../src/srcp.js';
await quickSetup({ includeNavigation: true });
```

### Specific Components
```javascript
import { SovereignEngine } from '../src/engine.js';
const engine = await SovereignEngine.create('alice');
```

---

## Troubleshooting

### ❌ Import errors
**Fix:** Ensure all imports have `.js` extensions
```javascript
// ✅ Correct
import { X } from './file.js';

// ❌ Wrong
import { X } from './file';
```

### ❌ 404 on /src/
**Fix:** Check your relative path
```
apps/my-app.html → ../src/module.js ✅
apps/my-app.html → ./src/module.js  ❌
```

### ❌ CORS errors
**Fix:** Use a server, not `file://`
```bash
# Use this
python3 -m http.server 8000

# Not this
file:///path/to/apps/index.html
```

---

## Deployment

### GitHub Pages
```bash
# Push to GitHub
git add .
git commit -m "Deploy SRCP"
git push origin main

# Enable Pages in repo settings
# Point to /apps directory
```

### Netlify
```bash
netlify deploy --dir=.
```

### Vercel
```bash
vercel --prod
```

---

## Next Steps

1. ✅ **Read** → [README.md](README.md) for full docs
2. ✅ **Explore** → [CLEANUP_REPORT.md](CLEANUP_REPORT.md) to see what was fixed
3. ✅ **Build** → Create your own app using the patterns above
4. ✅ **Deploy** → Ship to production

---

**Questions?** Check the README.md or open an issue.

**Everything working?** You're ready to build! 🚀
