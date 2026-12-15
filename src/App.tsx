import { useMemo, useState } from 'react';
import {
  Search,
  ShoppingBag,
  Plus,
  Check,
  X,
  FileText,
} from 'lucide-react';
import { BOOKS_CATALOG, CATALOG_PDF_PATH } from './data/books';
import { Book, CurriculumType, EducationLevel } from './types/bookstore';
import { formatRupiah } from './utils/format';
import { useBookstoreStorage } from './hooks/useBookstoreStorage';
import { BookCoverVisual } from './components/BookCoverVisual';
import { BookDetailModal } from './components/BookDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { OrdersModal } from './components/OrdersModal';

type LevelFilter = 'Semua' | EducationLevel;
type CurriculumFilter = 'Semua' | CurriculumType;
type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'title_asc';

const LEVEL_FILTERS: LevelFilter[] = ['Semua', "Ibtida'", 'Diniyah', 'Tsanawiyah', 'Aliyah'];

export default function App() {
  const {
    cart,
    orders,
    promoCode,
    setPromoCode,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    addOrder,
  } = useBookstoreStorage();

  const [selectedLevel, setSelectedLevel] = useState<LevelFilter>('Semua');
  const [selectedGrade, setSelectedGrade] = useState<string>('Semua');
  const [selectedCurriculum, setSelectedCurriculum] = useState<CurriculumFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const availableGrades = useMemo(() => {
    const source =
      selectedLevel === 'Semua'
        ? BOOKS_CATALOG
        : BOOKS_CATALOG.filter((b) => b.level === selectedLevel);
    const seen = new Set<string>();
    const grades: string[] = [];
    for (const book of source) {
      if (!seen.has(book.grade)) {
        seen.add(book.grade);
        grades.push(book.grade);
      }
    }
    return grades;
  }, [selectedLevel]);

  const effectiveGrade =
    selectedGrade !== 'Semua' && availableGrades.includes(selectedGrade)
      ? selectedGrade
      : 'Semua';

  const totalCartItems = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const book = BOOKS_CATALOG.find((b) => b.id === item.bookId);
        return book && book.price !== null ? sum + item.quantity : sum;
      }, 0),
    [cart]
  );

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = BOOKS_CATALOG.filter((book) => {
      if (selectedLevel !== 'Semua' && book.level !== selectedLevel) return false;
      if (effectiveGrade !== 'Semua' && book.grade !== effectiveGrade) return false;
      if (selectedCurriculum !== 'Semua' && book.curriculum !== selectedCurriculum) return false;
      if (query) {
        const haystack = `${book.title} ${book.subject} ${book.level} ${book.grade} ${
          book.targetGroup ?? ''
        } ${book.author} ${book.publisher} ${book.isbn ?? ''} ${
          book.catalogCode ?? ''
        }`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') {
        if (a.price === null && b.price === null) return 0;
        if (a.price === null) return 1;
        if (b.price === null) return -1;
        return a.price - b.price;
      }
      if (sortBy === 'price_desc') {
        if (a.price === null && b.price === null) return 0;
        if (a.price === null) return 1;
        if (b.price === null) return -1;
        return b.price - a.price;
      }
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title, 'id');
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [selectedLevel, effectiveGrade, selectedCurriculum, searchQuery, sortBy]);

  const handleSelectLevel = (level: LevelFilter) => {
    setSelectedLevel(level);
    setSelectedGrade('Semua');
  };

  const handleQuickAdd = (book: Book) => {
    if (book.price === null) {
      setActiveBook(book);
      return;
    }
    addToCart(book.id, 1, book.stock);
    setRecentlyAddedId(book.id);
    setTimeout(() => {
      setRecentlyAddedId((current) => (current === book.id ? null : current));
    }, 1200);
  };

  const handleResetFilters = () => {
    setSelectedLevel('Semua');
    setSelectedGrade('Semua');
    setSelectedCurriculum('Semua');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 Zones (Wordmark — Nav Links — Primary Cart CTA) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            KOPKAR AL-FALAH
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#katalog"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
            <a
              href="#jenjang"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Jenjang
            </a>
            <a
              href="#tentang"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Tentang Kami
            </a>
            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pesanan{orders.length > 0 ? ` (${orders.length})` : ''}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Keranjang</span>
              <span className="tabular-nums font-semibold">({totalCartItems})</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* SECTION 1: Storefront Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
            <div className="max-w-3xl flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-emerald-800">
                KOPKAR AL-FALAH · Toko Buku Pelajaran Sekolah Resmi
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-slate-900 leading-[1.12] mt-3">
                Buku Pelajaran Lengkap untuk Ibtida&apos;, Diniyah, Tsanawiyah &amp; Aliyah
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mt-4 max-w-2xl">
                Menyediakan buku mata pelajaran umum Kurikulum Merdeka (K-21) dan kitab pelajaran
                Diniyah. Pesan mudah secara daring, serta dapatkan voucher belanja khusus untuk
                pembelian kolektif 1 kelas atau 1 pondok.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#katalog"
                  className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Jelajahi Katalog Buku
                </a>
                <button
                  type="button"
                  onClick={() => setIsOrdersOpen(true)}
                  className="inline-flex items-center justify-center h-11 px-5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cek Riwayat Pesanan
                </button>
              </div>
            </div>

            {/* 4-Column Information Strip Below Hero Split */}
            <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-sm font-semibold text-slate-900">Kurikulum Merdeka (K-21)</p>
                <p className="text-xs text-slate-600 mt-1">
                  Seluruh buku mata pelajaran umum menggunakan edisi Kurikulum Merdeka (K-21).
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">4 Jenjang Pendidikan</p>
                <p className="text-xs text-slate-600 mt-1">
                  Tersedia lengkap untuk jenjang Ibtida&apos;, Diniyah, Tsanawiyah, dan Aliyah.
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Voucher Belanja Kolektif</p>
                <p className="text-xs text-slate-600 mt-1">
                  Pembelian kolektif minimal <span className="tabular-nums font-medium text-slate-800">Rp 100.000</span> mendapatkan voucher belanja KOPKAR AL-FALAH (1 kelas / 1 pondok).
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Pesan Mudah Secara Daring</p>
                <p className="text-xs text-slate-600 mt-1">
                  Proses cepat dari keranjang belanja dan gratis ambil langsung di loket koperasi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Katalog Buku Pelajaran & Filter Jenjang */}
        <section id="katalog" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div
            id="jenjang"
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200"
          >
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                Katalog Buku Pelajaran TA 2027/2028
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pilih jenjang Ibtida&apos;, Diniyah, Tsanawiyah, atau Aliyah untuk melihat buku
                Kurikulum Merdeka (K-21) dan kitab Diniyah resmi KOPKAR AL-FALAH.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={CATALOG_PDF_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:text-emerald-950 transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh Katalog PDF 2027/2028</span>
              </a>
              <p className="text-xs text-slate-500 tabular-nums">
                Menampilkan {filteredBooks.length} dari {BOOKS_CATALOG.length} judul buku
              </p>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="mt-6 space-y-4">
            {/* Segmented Level Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter jenjang sekolah"
              className="inline-flex max-w-full items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto"
            >
              {LEVEL_FILTERS.map((level) => {
                const isActive = selectedLevel === level;
                return (
                  <button
                    key={level}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => handleSelectLevel(level)}
                    className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>

            {/* Search + Grade + Curriculum + Sort Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="relative lg:col-span-5">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul buku, mapel, kelas, Banin/Banat..."
                  aria-label="Cari buku pelajaran"
                  className="w-full h-10 pl-9 pr-8 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter kelas"
                value={effectiveGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="lg:col-span-2 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800 cursor-pointer"
              >
                <option value="Semua">Semua Kelas</option>
                {availableGrades.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter kurikulum"
                value={selectedCurriculum}
                onChange={(e) => setSelectedCurriculum(e.target.value as CurriculumFilter)}
                className="lg:col-span-3 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800 cursor-pointer"
              >
                <option value="Semua">Semua Kurikulum</option>
                <option value="Kurikulum Merdeka (K-21)">Kurikulum Merdeka (K-21)</option>
                <option value="Kurikulum Diniyah">Kurikulum Diniyah</option>
              </select>

              <select
                aria-label="Urutkan katalog"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="lg:col-span-2 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800 cursor-pointer"
              >
                <option value="featured">Urutan Pilihan</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="title_asc">Judul A–Z</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {filteredBooks.length === 0 ? (
            <div className="mt-10 py-16 px-6 bg-white rounded-xl border border-slate-200 text-center">
              <p className="text-base font-semibold text-slate-900">
                Tidak ada buku yang sesuai dengan pencarian Anda
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Coba ubah kata kunci atau setel ulang filter jenjang, kelas, dan kurikulum.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 px-5 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Tampilkan Semua Buku
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredBooks.map((book) => {
                const isAdded = recentlyAddedId === book.id;
                const qtyInCart = cart.find((c) => c.bookId === book.id)?.quantity ?? 0;
                const isPendingPrice = book.price === null;

                return (
                  <article
                    key={book.id}
                    className="group bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* Clickable Cover Area */}
                    <button
                      type="button"
                      onClick={() => setActiveBook(book)}
                      className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 cursor-pointer"
                    >
                      <BookCoverVisual book={book} />
                    </button>

                    {/* Card Details */}
                    <div className="p-5 flex-1 flex flex-col">
                      {/* Unboxed Metadata Line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-emerald-800">{book.level}</span>
                        <span aria-hidden="true">·</span>
                        <span>{book.grade}</span>
                        {book.targetGroup && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{book.targetGroup}</span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveBook(book)}
                        className="text-left mt-2 focus:outline-none cursor-pointer"
                      >
                        <h3 className="text-base font-semibold text-slate-900 leading-snug group-hover:text-emerald-800 transition-colors">
                          {book.title}
                        </h3>
                      </button>

                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {book.curriculum}
                        {book.editionYear ? ` · Th. ${book.editionYear}` : ''}
                      </p>

                      {/* Price & Action Row */}
                      <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-slate-100">
                        <div>
                          {isPendingPrice ? (
                            <>
                              <p className="text-sm font-semibold text-amber-800">
                                Harga Konfirmasi
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Konfirmasi di loket koperasi
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-[15px] font-semibold text-slate-900 tabular-nums">
                                {formatRupiah(book.price!)}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {qtyInCart > 0
                                  ? `${qtyInCart} di keranjang`
                                  : `Stok ${book.stock} eks`}
                              </p>
                            </>
                          )}
                        </div>

                        {isPendingPrice ? (
                          <button
                            type="button"
                            onClick={() => setActiveBook(book)}
                            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Lihat Detail</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(book)}
                            className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isAdded
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>Ditambahkan</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5 shrink-0" />
                                <span>Keranjang</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION 3: Tentang KOPKAR AL-FALAH & Layanan Pengadaan Kolektif */}
        <section id="tentang" className="bg-white border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-emerald-800">Profil Koperasi</p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-2">
                  Melayani Pengadaan Buku Satuan hingga Kolektif 1 Pondok
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mt-4">
                  KOPKAR AL-FALAH hadir memudahkan wali santri, pengurus kelas, dan pengelola
                  pondok dalam memenuhi kebutuhan buku pelajaran jenjang Ibtida&apos;, Diniyah,
                  Tsanawiyah, dan Aliyah secara daring dengan harga transparan.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Kurikulum Merdeka (K-21) &amp; Diniyah
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2">
                    Seluruh buku mata pelajaran umum mengikuti Kurikulum Merdeka (K-21) resmi,
                    dilengkapi kitab dan buku pelajaran Diniyah terstandar.
                  </p>
                </div>

                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Diskon Pembelian Kolektif
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2">
                    Beli kolektif untuk 1 kelas (≥15 buku) otomatis mendapat potongan 12%, dan
                    pembelian 1 pondok (≥40 buku) mendapat potongan 18% langsung di keranjang.
                  </p>
                </div>

                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Pesan Daring, Pembayaran Fleksibel
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2">
                    Selesaikan pemesanan secara daring dengan opsi bayar tunai di loket koperasi,
                    transfer Bank Syariah Indonesia (BSI), maupun bayar di tempat (COD).
                  </p>
                </div>

                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Jam Layanan Loket KOPKAR AL-FALAH
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2 tabular-nums">
                    Senin – Jumat: 07.30 – 15.30 WIB
                    <br />
                    Sabtu: 08.00 – 12.00 WIB
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 4: Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-white">KOPKAR AL-FALAH</p>
            <p className="text-xs text-slate-400 mt-1">
              Koperasi Karyawan Al Falah Mathali&apos;ul Falah · Gedung Perguruan Islam Matholi&apos;ul
              Falah · koperasi.2022@gmail.com
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#katalog" className="hover:text-white transition-colors">
              Katalog Buku
            </a>
            <a
              href={CATALOG_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Katalog PDF TA 2027/2028
            </a>
            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Riwayat Pesanan
            </button>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Keranjang Belanja
            </button>
            <span>© 2026 KOPKAR AL-FALAH</span>
          </div>
        </div>
      </footer>

      {/* Modals & Slide-over Cart Drawer */}
      <BookDetailModal
        key={activeBook?.id ?? 'closed'}
        book={activeBook}
        onClose={() => setActiveBook(null)}
        onAddToCart={(bookId, qty) => {
          const target = BOOKS_CATALOG.find((b) => b.id === bookId);
          addToCart(bookId, qty, target?.stock ?? 99);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        books={BOOKS_CATALOG}
        promoCode={promoCode}
        onSetPromoCode={setPromoCode}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
        onOrderCreated={addOrder}
      />

      <OrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        orders={orders}
      />
    </div>
  );
}
