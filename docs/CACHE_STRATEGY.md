# HTTP Cache Strategy Recommendations

## Current Build Status (Round 17)

### Bundle Sizes
| File | Raw Size | Gzip Size |
|------|----------|-----------|
| index.js | 98.64 KB | 28.27 KB |
| react.js | 140.96 KB | 45.29 KB |
| lucide.js | 6.19 KB | 1.77 KB |
| CSS | 12.51 KB | 3.13 KB |
| **Total JS** | 245.79 KB | 75.33 KB |

### Hash Configuration ✓
All asset files use content-based hashes:
- `[name]-[hash].js` for JS chunks
- `[name]-[hash].css` for CSS
- `[name]-[hash].[ext]` for other assets

This enables **immutable caching** - files with hash names can be cached forever.

---

## Nginx Configuration

```nginx
# For dist directory hosting

# 1. Hashed assets - Cache for 1 year (immutable)
location ~* \"assets/.*-[a-zA-Z0-9]+\.(js|css|webp|gif|glb)$\" {
    expires 1y;
    add_header Cache-Control \"public, immutable\";
    add_header Vary \"Accept-Encoding\";
    
    # Enable gzip
    gzip_static on;
}

# 2. index.html - No cache (must always fetch fresh version)
location = \"/index.html\" {
    expires -1;
    add_header Cache-Control \"no-store, no-cache, must-revalidate, proxy-revalidate\";
}

# 3. MediaPipe CDN resources (external)
# Already cached by cdn.jsdelivr.net with proper headers

# 4. Preconnect hints are in HTML (no server config needed)
```

---

## Vercel/Netlify Configuration

### vercel.json
```json
{
  \"headers\": [
    {
      \"source\": \"assets/(.*)-[a-zA-Z0-9]+.(js|css)\",
      \"headers\": [
        { \"key\": \"Cache-Control\", \"value\": \"public, immutable, max-age=31536000\" }
      ]
    },
    {
      \"source\": \"index.html\",
      \"headers\": [
        { \"key\": \"Cache-Control\", \"value\": \"no-store, must-revalidate\" }
      ]
    }
  ]
}
```

### netlify.toml
```toml
[[headers]]
  for = \"assets/*-[a-zA-Z0-9]*.js\"
  [headers.values]
    Cache-Control = \"public, immutable, max-age=31536000\""

[[headers]]
  for = \"assets/*-[a-zA-Z0-9]*.css\"
  [headers.values]
    Cache-Control = \"public, immutable, max-age=31536000\""

[[headers]]
  for = \"index.html\"
  [headers.values]
    Cache-Control = \"no-store, must-revalidate\""
```

---

## Key Points

1. **Hash-based filenames**: ✓ Properly configured in vite.config.ts
2. **Immutable caching**: All hashed assets should use `Cache-Control: immutable`
3. **index.html**: Must never be cached - entry point needs fresh version
4. **CDN resources**: MediaPipe/Three.js loaded from CDN with their own caching
5. **Gzip compression**: Enable `gzip_static` for pre-compressed files

---

## Verification Checklist

- [x] File names contain content hashes
- [x] Hash format: `[name]-[hash].ext`
- [x] Entry HTML excluded from long caching
- [x] Preconnect/dns-prefetch hints in HTML
- [ ] Server gzip_static enabled (deployment config)
- [ ] Cache headers configured (deployment config)

