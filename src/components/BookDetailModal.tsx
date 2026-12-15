import { useState } from 'react';
import { X, Plus, Minus, Check, BookOpen } from 'lucide-react';
import { Book } from '../types/bookstore';
import { formatRupiah } from '../utils/format';
import { BookCoverVisual } from './BookCoverVisual';

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  onAddToCart: (bookId: string, quantity: number) => void;
}

export function BookDetailModal({ book, onClose, onAddToCart }: BookDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  if (!book) return null;

  const handleAdd = () => {
    onAddToCart(book.id, quantity);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
    }, 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-book-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>{book.level}</span>
            <span aria-hidden="true">·</span>
            <span>{book.grade}</span>
            {book.targetGroup && (
              <>
                <span aria-hidden="true">·</span>
                <span>{book.targetGroup}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{book.curriculum}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail buku"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Left Cover Column */}
            <div className="md:col-span-5">
              <div className="rounded-lg overflow-hidden border border-slate-200">
                <BookCoverVisual book={book} />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs border-t border-slate-200 pt-4">
                <div>
                  <dt className="text-slate-500">{book.isbn ? 'ISBN' : 'Kode Katalog'}</dt>
                  <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {book.isbn ?? book.catalogCode ?? book.id.toUpperCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">
                    {book.pages ? 'Jumlah Halaman' : 'Kelompok Siswa'}
                  </dt>
                  <dd className="text-slate-900 font-medium mt-0.5 tabular-nums">
                    {book.pages ? `${book.pages} halaman` : book.targetGroup ?? 'Banin-Banat'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Penerbit / Sumber</dt>
                  <dd className="text-slate-900 font-medium mt-0.5">{book.publisher}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Edisi / Katalog</dt>
                  <dd className="text-slate-900 font-medium mt-0.5 tabular-nums">
                    {book.editionYear
                      ? `Tahun ${book.editionYear}`
                      : book.catalogYear ?? 'TA 2027/2028'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="md:col-span-7 flex flex-col">
              <p className="text-xs font-medium text-emerald-800">
                {book.subject}
                {book.targetGroup ? ` · ${book.targetGroup}` : ''}
              </p>
              <h2
                id="pdp-book-title"
                className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1 leading-tight"
              >
                {book.title}
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">Penyusun: {book.author}</p>

              {/* Price & Availability */}
              {book.price === null ? (
                <div className="mt-5 pb-5 border-b border-slate-200 space-y-2">
                  <p className="text-xl font-semibold text-amber-800">
                    Harga Konfirmasi Koperasi
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Harga buku/modul ini mengikuti ketentuan cetak atau fotokopi terbaru di loket
                    KOPKAR AL-FALAH (Gedung Perguruan Islam Matholi&apos;ul Falah) atau hubungi{' '}
                    <span className="font-medium text-slate-900">koperasi.2022@gmail.com</span>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-5 pb-5 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="text-2xl font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(book.price)}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Harga resmi KOPKAR AL-FALAH · Diskon kolektif 1 kelas (12%) &amp; 1 pondok (18%)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <Check className="w-4 h-4 shrink-0" />
                      <span className="tabular-nums">Tersedia ({book.stock} eks)</span>
                    </div>
                  </div>

                  {/* Quick Collective Presets */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500 mr-1">Pilihan jumlah:</span>
                    {[
                      { label: 'Satuan (1)', qty: 1 },
                      { label: '1 Kelas (20)', qty: Math.min(20, book.stock) },
                      { label: '1 Pondok (45)', qty: Math.min(45, book.stock) },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setQuantity(preset.qty)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          quantity === preset.qty
                            ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Quantity & Add to Cart */}
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Kurangi jumlah"
                        className="w-10 h-11 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-l-lg transition-colors cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-11 text-center text-sm font-semibold text-slate-900 tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))}
                        aria-label="Tambah jumlah"
                        className="w-10 h-11 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-r-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleAdd}
                      className="flex-1 min-w-[200px] h-11 px-6 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Masuk ke Keranjang</span>
                        </>
                      ) : (
                        <span>
                          Tambah ke Keranjang · {formatRupiah(book.price * quantity)}
                        </span>
                      )}
                    </button>
                  </div>
                </>
              )}

              {/* Description */}
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-slate-900">Ringkasan Materi</h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">{book.summary}</p>
              </div>

              {/* Table of Contents */}
              <div className="mt-6 pt-5 border-t border-slate-200">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BookOpen className="w-4 h-4 text-emerald-800 shrink-0" />
                  <span>Pratinjau Daftar Isi</span>
                </div>
                <ul className="mt-3 space-y-2">
                  {book.tableOfContents.map((chapter) => (
                    <li
                      key={chapter}
                      className="text-sm text-slate-600 py-1.5 border-b border-slate-100 last:border-b-0"
                    >
                      {chapter}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
