# Growth Capital Allocator

UA decision suite — "from data to decision: where the next dollar should go, and why."
Built for a MobilityWare interview demo.

**Status:** Phase 0 in progress — data layer not yet built.

## Setup

Requires Node 20+.

```
npm install
npm run dev    # local dev server
npm run build  # production build
npm run qa     # data-layer QA harness
```

> Note: `npm install` reports 4 transitive-dependency audit warnings (2 moderate, 2 critical) from packages we don't import directly. Deferred for now per project plan; do not run `npm audit fix --force`.
