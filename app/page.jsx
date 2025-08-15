"use client"

import { useEffect, useMemo, useRef, useState } from "react"

/**
 * Enhanced Dark Neon File Selling Website – Single-File React App
 * -------------------------------------------------------------
 * Features:
 * - Stunning dark gaming neon UI with improved animations
 * - Public product grid with enhanced visual effects
 * - WhatsApp integration for customer contact
 * - Fixed admin credentials (ID: 11223344, Password: 44332211)
 * - Advanced image handling and preview
 * - Enhanced search & filtering with better UX
 * - Improved responsive design
 * - Backup/Restore functionality
 * - Smooth animations and transitions
 */

export default function App() {
  // ==== Fixed Admin Config ====
  const ADMIN_CREDENTIALS = {
    id: "11223344",
    password: "44332211",
  }
  const WHATSAPP_NUMBER = "9779807057036"
  const STORAGE_KEY = "neon_file_shop_items_v2"

  // ==== State ====
  const [items, setItems] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  })
  const [isAuthed, setIsAuthed] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [showEditor, setShowEditor] = useState(false)
  const [query, setQuery] = useState("")
  const [sortKey, setSortKey] = useState("newest")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [draft, setDraft] = useState(emptyDraft())
  const [loginError, setLoginError] = useState("")
  const fileRef = useRef(null)

  function emptyDraft() {
    return {
      id: null,
      title: "",
      description: "",
      price: "",
      category: "software",
      image: "",
      tags: "",
      createdAt: Date.now(),
    }
  }

  // ==== Effects ====
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  // ==== Derived Data ====
  const categories = ["all", "software", "games", "tools", "templates", "assets", "other"]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const arr = items.filter((it) => {
      const matchesSearch = [it.title, it.description, it.tags, it.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
      const matchesCategory = categoryFilter === "all" || it.category === categoryFilter
      return matchesSearch && matchesCategory
    })

    switch (sortKey) {
      case "price-asc":
        arr.sort((a, b) => toNum(a.price) - toNum(b.price))
        break
      case "price-desc":
        arr.sort((a, b) => toNum(b.price) - toNum(a.price))
        break
      case "title":
        arr.sort((a, b) => a.title.localeCompare(b.title))
        break
      case "oldest":
        arr.sort((a, b) => a.createdAt - b.createdAt)
        break
      case "newest":
      default:
        arr.sort((a, b) => b.createdAt - a.createdAt)
    }
    return arr
  }, [items, query, sortKey, categoryFilter])

  function toNum(x) {
    if (typeof x === "number") return x
    if (!x) return 0
    const n = Number.parseFloat(String(x).replace(/[^\d.-]/g, ""))
    return isNaN(n) ? 0 : n
  }

  // ==== Admin Auth ====
  function handleLogin(ev) {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    const id = String(form.get("id")).trim()
    const password = String(form.get("password")).trim()

    if (id === ADMIN_CREDENTIALS.id && password === ADMIN_CREDENTIALS.password) {
      setIsAuthed(true)
      setLoginOpen(false)
      setLoginError("")
    } else {
      setLoginError("Invalid credentials. Please try again.")
      setTimeout(() => setLoginError(""), 3000)
    }
  }

  // ==== CRUD Operations ====
  function startNew() {
    setDraft({ ...emptyDraft(), id: null })
    setShowEditor(true)
    setTimeout(() => fileRef.current?.value && (fileRef.current.value = ""), 0)
  }

  function startEdit(it) {
    setDraft({ ...it })
    setShowEditor(true)
    setTimeout(() => fileRef.current?.value && (fileRef.current.value = ""), 0)
  }

  function removeItem(id) {
    if (!confirm("Are you sure you want to delete this item? This action cannot be undone.")) return
    setItems((prev) => prev.filter((x) => x.id !== id))
  }

  async function onPickFile(ev) {
    const f = ev.target.files?.[0]
    if (!f) return

    if (f.size > 5 * 1024 * 1024) {
      alert("Image size should be less than 5MB")
      return
    }

    const dataUrl = await readAsDataURL(f)
    setDraft((d) => ({ ...d, image: dataUrl }))
  }

  function readAsDataURL(file) {
    return new Promise((res, rej) => {
      const reader = new FileReader()
      reader.onload = () => res(reader.result)
      reader.onerror = rej
      reader.readAsDataURL(file)
    })
  }

  function saveDraft(ev) {
    ev.preventDefault()
    if (!draft.title || !draft.price) {
      alert("Title and price are required fields.")
      return
    }

    if (draft.id == null) {
      const newItem = {
        ...draft,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        tags: draft.tags || "",
      }
      setItems((prev) => [newItem, ...prev])
    } else {
      setItems((prev) => prev.map((x) => (x.id === draft.id ? { ...draft } : x)))
    }
    setShowEditor(false)
    setDraft(emptyDraft())
  }

  // ==== Backup / Restore ====
  function exportJSON() {
    const blob = new Blob([JSON.stringify({ items }, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `neon-shop-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function importJSON(ev) {
    const f = ev.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (data.items && Array.isArray(data.items)) {
          setItems(data.items)
          alert("Data imported successfully!")
        } else {
          alert("Invalid backup file format.")
        }
      } catch (e) {
        alert("Error reading backup file. Please check the file format.")
      }
    }
    reader.readAsText(f)
    ev.target.value = ""
  }

  // ==== UI Helpers ====
  function WALink(it) {
    const msg = encodeURIComponent(
      `Hello! I'm interested in: "${it.title}" (Price: ${it.price}). Can you provide more details about this ${it.category}?`,
    )
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`
  }

  function getCategoryIcon(category) {
    const icons = {
      software: "💻",
      games: "🎮",
      tools: "🛠️",
      templates: "📄",
      assets: "🎨",
      other: "📦",
    }
    return icons[category] || "📦"
  }

  // ==== Main UI ====
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#070712] via-[#0a0a1a] to-[#050508] text-white overflow-x-hidden">
      {/* Enhanced Animated Background */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,255,213,0.15),transparent_50%),radial-gradient(circle_at_80%_30%,rgba(0,161,255,0.18),transparent_55%),radial-gradient(circle_at_50%_80%,rgba(255,0,199,0.12),transparent_45%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_48%,rgba(0,255,213,0.03)_49%,rgba(0,255,213,0.03)_51%,transparent_52%)] bg-[length:20px_20px] animate-pulse" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-black/40 border-b border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Logo & Title */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-emerald-400 shadow-[0_0_30px_#22d3ee] animate-pulse" />
                <div className="absolute inset-0 h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-emerald-400 blur-md opacity-50" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-emerald-400 bg-clip-text text-transparent">
                  RENJO XIT
                </h1>
                <p className="text-sm text-white/60 font-medium">Premium Digital Store</p>
              </div>
            </div>

            {/* Search & Controls */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search files, tools, games..."
                    className="w-full sm:w-72 bg-zinc-900/80 border border-white/20 rounded-2xl px-4 py-3 pl-10 outline-none focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all"
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">🔍</div>
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-zinc-900/80 border border-white/20 rounded-2xl px-4 py-3 outline-none focus:border-fuchsia-400/60 transition-all"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === "all"
                        ? "All Categories"
                        : `${getCategoryIcon(cat)} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`}
                    </option>
                  ))}
                </select>

                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value)}
                  className="bg-zinc-900/80 border border-white/20 rounded-2xl px-4 py-3 outline-none focus:border-emerald-400/60 transition-all"
                >
                  <option value="newest">🆕 Newest First</option>
                  <option value="oldest">📅 Oldest First</option>
                  <option value="title">🔤 A-Z</option>
                  <option value="price-asc">💰 Price: Low to High</option>
                  <option value="price-desc">💎 Price: High to Low</option>
                </select>
              </div>

              {/* Admin Controls */}
              <div className="flex items-center gap-2">
                {!isAuthed ? (
                  <button
                    onClick={() => setLoginOpen(true)}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-fuchsia-600 hover:from-cyan-500 hover:to-fuchsia-500 transition-all shadow-[0_0_25px_rgba(34,211,238,0.4)] hover:shadow-[0_0_35px_rgba(217,70,239,0.5)] font-semibold"
                  >
                    🔐 Admin Login
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={startNew}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] font-semibold"
                    >
                      ✨ Add Item
                    </button>
                    <button
                      onClick={() => setIsAuthed(false)}
                      className="px-4 py-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/20 transition-all"
                    >
                      🚪 Logout
                    </button>
                  </div>
                )}

                <div className="flex gap-1">
                  <button
                    onClick={exportJSON}
                    className="px-4 py-3 rounded-2xl bg-zinc-900/80 border border-white/20 hover:bg-zinc-800 transition-all"
                    title="Export Backup"
                  >
                    📤
                  </button>
                  <label
                    className="px-4 py-3 rounded-2xl bg-zinc-900/80 border border-white/20 hover:bg-zinc-800 cursor-pointer transition-all"
                    title="Import Backup"
                  >
                    📥
                    <input type="file" accept="application/json" className="hidden" onChange={importJSON} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Stats Bar */}
        {items.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-4 justify-center">
            <div className="px-4 py-2 rounded-xl bg-zinc-900/60 border border-white/10">
              <span className="text-white/60">Total Items:</span>{" "}
              <span className="font-bold text-cyan-400">{items.length}</span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-zinc-900/60 border border-white/10">
              <span className="text-white/60">Showing:</span>{" "}
              <span className="font-bold text-emerald-400">{filtered.length}</span>
            </div>
            {categoryFilter !== "all" && (
              <div className="px-4 py-2 rounded-xl bg-zinc-900/60 border border-white/10">
                <span className="text-white/60">Category:</span>{" "}
                <span className="font-bold text-fuchsia-400">
                  {getCategoryIcon(categoryFilter)} {categoryFilter}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Content Grid */}
        {items.length === 0 ? (
          <EmptyState isAuthed={isAuthed} onCreate={startNew} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-2xl font-bold mb-2">No items found</h3>
            <p className="text-white/60">Try adjusting your search or filter criteria</p>
            <button
              onClick={() => {
                setQuery("")
                setCategoryFilter("all")
              }}
              className="mt-4 px-6 py-3 rounded-2xl bg-cyan-600/80 hover:bg-cyan-600 transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((it) => (
              <ItemCard
                key={it.id}
                item={it}
                isAuthed={isAuthed}
                onEdit={startEdit}
                onDelete={removeItem}
                WALink={WALink}
                getCategoryIcon={getCategoryIcon}
              />
            ))}
          </div>
        )}
      </main>

      {/* Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-gradient-to-b from-zinc-900/90 to-black/90 p-8 shadow-[0_0_60px_rgba(34,211,238,0.3)]">
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-emerald-400 shadow-[0_0_30px_#22d3ee] animate-pulse" />
              <h2 className="text-3xl font-black tracking-tight bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
                Admin Access
              </h2>
              <p className="mt-2 text-white/60">Enter your credentials to manage the store</p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-sm text-center animate-pulse">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Admin ID</label>
                <input
                  name="id"
                  className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all"
                  placeholder="Enter admin ID"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">Password</label>
                <input
                  name="password"
                  type="password"
                  className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-fuchsia-400/60 focus:shadow-[0_0_20px_rgba(217,70,239,0.2)] transition-all"
                  placeholder="Enter password"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setLoginOpen(false)
                    setLoginError("")
                  }}
                  className="flex-1 px-4 py-3 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-fuchsia-600 hover:from-cyan-500 hover:to-fuchsia-500 transition-all shadow-[0_0_25px_rgba(34,211,238,0.4)] font-semibold"
                >
                  Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
        <EditorModal
          draft={draft}
          setDraft={setDraft}
          onSave={saveDraft}
          onClose={() => setShowEditor(false)}
          onPickFile={onPickFile}
          fileRef={fileRef}
          categories={categories}
          getCategoryIcon={getCategoryIcon}
        />
      )}

      {/* Footer */}
      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-16">
        <div className="text-center">
          <div className="mb-4 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-white/60">
            <div>
              Contact:{" "}
              <a
                className="text-emerald-400 hover:text-emerald-300 transition-colors underline decoration-dotted"
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
            </div>
            <div className="hidden sm:block">•</div>
            <div>© {new Date().getFullYear()} RENJO XIT. All rights reserved.</div>
          </div>
        </div>
      </footer>
    </div>
  )
}

// ==== Item Card Component ====
function ItemCard({ item, isAuthed, onEdit, onDelete, WALink, getCategoryIcon }) {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900/80 to-black/70 p-6 shadow-[0_0_40px_rgba(0,0,0,0.3)] hover:shadow-[0_0_60px_rgba(34,211,238,0.15)] hover:border-white/20 transition-all duration-500 hover:-translate-y-2">
      {/* Category Badge */}
      <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/60 border border-white/20 text-xs font-medium backdrop-blur-sm">
        {getCategoryIcon(item.category)} {item.category}
      </div>

      {/* Image */}
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-zinc-950/80 border border-white/10 mb-4 group-hover:border-white/20 transition-all">
        {item.image ? (
          <img
            src={item.image || "/placeholder.svg"}
            alt={item.title}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full grid place-content-center text-white/40 text-sm">
            <div className="text-4xl mb-2">{getCategoryIcon(item.category)}</div>
            No preview
          </div>
        )}
      </div>

      {/* Content */}
      <div className="space-y-3">
        <div>
          <h3 className="text-xl font-bold tracking-tight line-clamp-2 group-hover:text-cyan-300 transition-colors">
            {item.title}
          </h3>
          {item.description && <p className="mt-2 text-sm text-white/70 line-clamp-3">{item.description}</p>}
        </div>

        {/* Tags */}
        {item.tags && (
          <div className="flex flex-wrap gap-1">
            {item.tags
              .split(",")
              .slice(0, 3)
              .map((tag, i) => (
                <span key={i} className="px-2 py-1 text-xs rounded-lg bg-white/10 text-white/60">
                  #{tag.trim()}
                </span>
              ))}
          </div>
        )}

        {/* Price */}
        <div className="text-right">
          <div className="text-sm text-white/50">Price</div>
          <div className="text-2xl font-black bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(16,185,129,0.6)]">
            {String(item.price)}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <a
            href={WALink(item)}
            target="_blank"
            rel="noreferrer"
            className="flex-1 text-center px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] font-semibold"
          >
            💬 Contact
          </a>

          {isAuthed && (
            <>
              <button
                onClick={() => onEdit(item)}
                className="px-4 py-3 rounded-xl bg-cyan-600/80 hover:bg-cyan-600 transition-all shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                title="Edit item"
              >
                ✏️
              </button>
              <button
                onClick={() => onDelete(item.id)}
                className="px-4 py-3 rounded-xl bg-red-600/80 hover:bg-red-600 transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                title="Delete item"
              >
                🗑️
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

// ==== Empty State Component ====
function EmptyState({ isAuthed, onCreate }) {
  return (
    <div className="text-center py-20">
      <div className="mx-auto mb-8 h-24 w-24 rounded-3xl bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-emerald-400 shadow-[0_0_50px_#22d3ee] animate-pulse" />
      <h2 className="text-4xl font-black mb-4 bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
        Welcome to RENJO XIT
      </h2>
      <p className="text-xl text-white/70 mb-8 max-w-md mx-auto">
        {isAuthed
          ? "Your digital store is ready! Create your first item to get started."
          : "Discover premium digital products, tools, and resources."}
      </p>
      {isAuthed && (
        <button
          onClick={onCreate}
          className="px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 transition-all shadow-[0_0_30px_rgba(16,185,129,0.4)] hover:shadow-[0_0_40px_rgba(16,185,129,0.6)] font-bold text-lg"
        >
          ✨ Create First Item
        </button>
      )}
    </div>
  )
}

// ==== Editor Modal Component ====
function EditorModal({ draft, setDraft, onSave, onClose, onPickFile, fileRef, categories, getCategoryIcon }) {
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl my-8 rounded-3xl border border-white/20 bg-gradient-to-b from-zinc-900/95 to-black/95 p-8 shadow-[0_0_60px_rgba(217,70,239,0.3)]">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-black tracking-tight bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            {draft.id ? "✏️ Edit Item" : "✨ Create Item"}
          </h2>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/20 transition-all"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Title *</label>
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all"
              placeholder="Enter product title..."
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Description</label>
            <textarea
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              rows={4}
              className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-fuchsia-400/60 focus:shadow-[0_0_20px_rgba(217,70,239,0.2)] transition-all resize-none"
              placeholder="Describe your product, features, what's included..."
            />
          </div>

          {/* Price, Category, Tags */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Price *</label>
              <input
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-emerald-400/60 focus:shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-all"
                placeholder="e.g., $29.99"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Category</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-fuchsia-400/60 transition-all"
              >
                {categories.slice(1).map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryIcon(cat)} {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Tags</label>
              <input
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 outline-none focus:border-cyan-400/60 transition-all"
                placeholder="tag1, tag2, tag3"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">Product Image</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={onPickFile}
              className="w-full bg-zinc-900/80 border border-white/20 rounded-xl px-4 py-3 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cyan-600/80 file:text-white file:font-medium hover:file:bg-cyan-600 transition-all"
            />
            <p className="text-xs text-white/50 mt-1">Max size: 5MB. Recommended: 16:9 aspect ratio</p>
          </div>

          {/* Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
              <div className="text-sm mb-3 text-white/70 font-medium">Image Preview</div>
              <div className="aspect-video w-full overflow-hidden rounded-lg bg-black/60 border border-white/10">
                {draft.image ? (
                  <img src={draft.image || "/placeholder.svg"} alt="preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full grid place-content-center text-white/40 text-sm">
                    <div className="text-3xl mb-2">{getCategoryIcon(draft.category)}</div>
                    No image selected
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
              <div className="text-sm mb-3 text-white/70 font-medium">Item Summary</div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-white/50">Title:</span>{" "}
                  <span className="text-white/90">{draft.title || "—"}</span>
                </div>
                <div>
                  <span className="text-white/50">Price:</span>{" "}
                  <span className="text-emerald-400 font-semibold">{draft.price || "—"}</span>
                </div>
                <div>
                  <span className="text-white/50">Category:</span>{" "}
                  <span className="text-white/90">
                    {getCategoryIcon(draft.category)} {draft.category}
                  </span>
                </div>
                {draft.tags && (
                  <div>
                    <span className="text-white/50">Tags:</span> <span className="text-cyan-400">{draft.tags}</span>
                  </div>
                )}
                <div className="line-clamp-3">
                  <span className="text-white/50">Description:</span>{" "}
                  <span className="text-white/80">{draft.description || "—"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={() => {
                setDraft({
                  id: null,
                  title: "",
                  description: "",
                  price: "",
                  category: "software",
                  image: "",
                  tags: "",
                  createdAt: Date.now(),
                })
                if (fileRef.current) fileRef.current.value = ""
              }}
              className="px-6 py-3 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 border border-white/20 transition-all"
            >
              🔄 Reset
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:shadow-[0_0_35px_rgba(16,185,129,0.6)] font-bold"
            >
              💾 Save Item
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
