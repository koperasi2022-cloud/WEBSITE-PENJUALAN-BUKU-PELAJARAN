import { useState, FormEvent } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import {
  Book,
  CartItem,
  CustomerOrderInfo,
  DeliveryMethod,
  OrderRecord,
  PaymentMethod,
} from '../types/bookstore';
import { formatRupiah, formatOrderDate } from '../utils/format';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  books: Book[];
  promoCode: string | null;
  onSetPromoCode: (code: string | null) => void;
  onUpdateQuantity: (bookId: string, quantity: number, maxStock: number) => void;
  onRemoveItem: (bookId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'receipt';

const PROMO_RATES: Record<string, { rate: number; label: string }> = {
  ANGGOTA10: { rate: 0.1, label: 'Diskon Anggota KOPKAR AL-FALAH 10%' },
  KOLEKTIF15: { rate: 0.15, label: 'Diskon Kolektif Pondok/Kelas 15%' },
};

const COLLECTIVE_CLASS_QTY = 15;
const COLLECTIVE_CLASS_RATE = 0.12;
const COLLECTIVE_PONDOK_QTY = 40;
const COLLECTIVE_PONDOK_RATE = 0.18;

const FREE_SHIPPING_THRESHOLD = 250000;
const COURIER_FEE = 12000;

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  books,
  promoCode,
  onSetPromoCode,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [formError, setFormError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  const [customer, setCustomer] = useState<CustomerOrderInfo>({
    customerName: '',
    studentName: '',
    studentClass: '',
    phone: '',
    deliveryMethod: 'pickup',
    address: '',
    postalCode: '',
    paymentMethod: 'tunai_koperasi',
    notes: '',
  });

  if (!isOpen) return null;

  const cartLines = cart
    .map((item) => {
      const book = books.find((b) => b.id === item.bookId);
      return book && book.price !== null ? { ...item, book, unitPrice: book.price } : null;
    })
    .filter(
      (line): line is { bookId: string; quantity: number; book: Book; unitPrice: number } =>
        line !== null
    );

  const totalBooksQty = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cartLines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  // Automatic collective tier discount vs voucher discount (apply whichever gives highest savings)
  const autoCollectiveRate =
    totalBooksQty >= COLLECTIVE_PONDOK_QTY
      ? COLLECTIVE_PONDOK_RATE
      : totalBooksQty >= COLLECTIVE_CLASS_QTY
        ? COLLECTIVE_CLASS_RATE
        : 0;

  const autoCollectiveLabel =
    totalBooksQty >= COLLECTIVE_PONDOK_QTY
      ? 'Diskon Kolektif 1 Pondok (18%)'
      : totalBooksQty >= COLLECTIVE_CLASS_QTY
        ? 'Diskon Kolektif 1 Kelas (12%)'
        : null;

  const activePromo = promoCode ? PROMO_RATES[promoCode] : undefined;
  const promoRate = activePromo ? activePromo.rate : 0;

  const useAutoCollective = autoCollectiveRate >= promoRate && autoCollectiveRate > 0;
  const effectiveRate = useAutoCollective ? autoCollectiveRate : promoRate;
  const effectiveDiscountLabel = useAutoCollective
    ? autoCollectiveLabel
    : activePromo
      ? `${promoCode} (${Math.round(activePromo.rate * 100)}%)`
      : null;

  const discountAmount = effectiveRate > 0 ? Math.round(subtotal * effectiveRate) : 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  const shippingCost =
    cartLines.length === 0 ||
    customer.deliveryMethod === 'pickup' ||
    afterDiscount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : COURIER_FEE;

  const totalAmount = afterDiscount + shippingCost;
  const qtyToClassDiscount = Math.max(0, COLLECTIVE_CLASS_QTY - totalBooksQty);
  const qtyToPondokDiscount = Math.max(0, COLLECTIVE_PONDOK_QTY - totalBooksQty);

  const handleClose = () => {
    if (step === 'receipt') {
      setStep('cart');
      setCompletedOrder(null);
    }
    onClose();
  };

  const handleApplyPromo = () => {
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      setPromoError('Masukkan kode voucher anggota atau kolektif.');
      return;
    }
    if (!PROMO_RATES[normalized]) {
      setPromoError('Kode tidak valid. Coba ANGGOTA10 atau KOLEKTIF15.');
      return;
    }
    onSetPromoCode(normalized);
    setPromoError('');
    setPromoInput('');
  };

  const handleDeliveryChange = (method: DeliveryMethod) => {
    setCustomer((prev) => ({
      ...prev,
      deliveryMethod: method,
      paymentMethod:
        method === 'pickup' && prev.paymentMethod === 'cod'
          ? 'tunai_koperasi'
          : method === 'courier' && prev.paymentMethod === 'tunai_koperasi'
            ? 'cod'
            : prev.paymentMethod,
    }));
  };

  const handleSubmitOrder = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customer.customerName.trim()) {
      setFormError('Nama lengkap pemesan wajib diisi.');
      return;
    }
    if (!customer.phone.trim() || customer.phone.trim().length < 9) {
      setFormError('Nomor HP / WhatsApp aktif wajib diisi dengan benar.');
      return;
    }
    if (customer.deliveryMethod === 'courier') {
      if (!customer.address.trim()) {
        setFormError('Alamat lengkap pengiriman wajib diisi untuk layanan kurir.');
        return;
      }
      if (!customer.postalCode.trim()) {
        setFormError('Kode pos wajib diisi untuk pengiriman kurir.');
        return;
      }
    }

    const orderNum = `ORD-AF-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderRecord = {
      orderNumber: orderNum,
      createdAt: new Date().toISOString(),
      items: cartLines.map((line) => ({
        bookId: line.book.id,
        title: line.book.title,
        level: line.book.level,
        grade: line.book.grade,
        price: line.unitPrice,
        quantity: line.quantity,
      })),
      subtotal,
      discountAmount,
      discountLabel: effectiveDiscountLabel,
      shippingCost,
      totalAmount,
      promoCode: useAutoCollective ? null : promoCode,
      customer: { ...customer },
      status: 'Dikonfirmasi — Sedang Disiapkan',
    };

    onOrderCreated(newOrder);
    onClearCart();
    setCompletedOrder(newOrder);
    setStep('receipt');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja KOPKAR AL-FALAH"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Kembali ke keranjang"
                className="p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {step === 'cart' && 'Keranjang Belanja'}
              {step === 'checkout' && 'Data Pemesan & Pengiriman'}
              {step === 'receipt' && 'Bukti Pesanan Resmi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup keranjang"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: CART ITEMS */}
        {step === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cartLines.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Keranjang belanja masih kosong
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-xs">
                    Pilih buku pelajaran jenjang Ibtida&apos;, Diniyah, Tsanawiyah, atau Aliyah
                    dari katalog KOPKAR AL-FALAH untuk memulai pemesanan.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-5 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    Lihat Katalog Buku
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Collective Discount & Voucher Tier Indicator */}
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-1.5">
                    {totalBooksQty >= COLLECTIVE_PONDOK_QTY ? (
                      <p className="font-medium text-emerald-800">
                        Diskon Kolektif 1 Pondok (18%) otomatis aktif untuk pesanan{' '}
                        <span className="tabular-nums">{totalBooksQty}</span> buku &amp; gratis
                        ongkos kirim kurir.
                      </p>
                    ) : totalBooksQty >= COLLECTIVE_CLASS_QTY ? (
                      <p className="font-medium text-emerald-800">
                        Diskon Kolektif 1 Kelas (12%) otomatis aktif! Tambah{' '}
                        <span className="tabular-nums font-semibold">{qtyToPondokDiscount}</span>{' '}
                        buku lagi untuk naik ke Diskon Kolektif 1 Pondok (18%).
                      </p>
                    ) : (
                      <p>
                        Beli kolektif lebih hemat: tambah{' '}
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {qtyToClassDiscount} buku
                        </span>{' '}
                        lagi untuk otomatis mendapat Diskon 1 Kelas (12%), atau minimal{' '}
                        <span className="tabular-nums font-semibold">40 buku</span> untuk Diskon 1
                        Pondok (18%).
                      </p>
                    )}
                    <p className="text-slate-600">
                      {subtotal >= 100000 ? (
                        <span className="font-medium text-emerald-800">
                          Pembelian mencapai minimal Rp 100.000 — berhak mendapatkan Voucher Belanja
                          Kolektif KOPKAR AL-FALAH pada bukti pesanan.
                        </span>
                      ) : (
                        <span>
                          Tambah belanja{' '}
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(100000 - subtotal)}
                          </span>{' '}
                          lagi (min. Rp 100.000) untuk mendapatkan Voucher Belanja Kolektif.
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Cart Item Rows */}
                  <ul className="divide-y divide-slate-200">
                    {cartLines.map(({ book, quantity, unitPrice }) => (
                      <li key={book.id} className="py-4 flex gap-4">
                        <div
                          className="w-16 h-22 rounded-md shrink-0 overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center text-[10px] font-medium text-center p-1"
                          style={
                            !book.coverImage
                              ? { backgroundColor: book.coverPalette.bg, color: book.coverPalette.ink }
                              : undefined
                          }
                        >
                          {book.coverImage ? (
                            <img
                              src={book.coverImage}
                              alt={book.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="leading-tight line-clamp-3">{book.subject}</span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs text-slate-500">
                                {book.level} · {book.grade}
                              </p>
                              <h4 className="text-sm font-semibold text-slate-900 leading-snug mt-0.5">
                                {book.title}
                              </h4>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(book.id)}
                              aria-label={`Hapus ${book.title}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center border border-slate-300 rounded-md bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(book.id, quantity - 1, book.stock)
                                }
                                aria-label="Kurangi jumlah buku"
                                className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-9 text-center text-xs font-semibold text-slate-900 tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(book.id, quantity + 1, book.stock)
                                }
                                aria-label="Tambah jumlah buku"
                                className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <p className="text-sm font-semibold text-slate-900 tabular-nums">
                              {formatRupiah(unitPrice * quantity)}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Cooperative Promo Code */}
                  <div className="pt-4 border-t border-slate-200">
                    <label
                      htmlFor="promo-input"
                      className="block text-xs font-medium text-slate-700 mb-2"
                    >
                      Kode Voucher Anggota KOPKAR AL-FALAH (Opsional)
                    </label>
                    {promoCode && activePromo ? (
                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
                        <div className="flex items-center gap-2 text-emerald-900 font-medium">
                          <Tag className="w-3.5 h-3.5" />
                          <span>
                            {promoCode} — {activePromo.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSetPromoCode(null)}
                          className="text-emerald-800 hover:text-emerald-950 font-medium cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          id="promo-input"
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value);
                            setPromoError('');
                          }}
                          placeholder="Contoh: ANGGOTA10 atau KOLEKTIF15"
                          className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Terapkan
                        </button>
                      </div>
                    )}
                    {promoError && (
                      <p className="text-xs text-red-600 mt-1.5" role="alert">
                        {promoError}
                      </p>
                    )}
                    {!promoCode && (
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        Gunakan kode <span className="font-mono font-medium">ANGGOTA10</span> (10%)
                        atau <span className="font-mono font-medium">KOLEKTIF15</span> (15%).
                        Jika jumlah buku ≥ 15 eks, diskon kolektif otomatis diterapkan sesuai
                        potongan tertinggi.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {cartLines.length > 0 && (
              <div className="px-6 py-5 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal ({totalBooksQty} buku)</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-800">
                      <span>{effectiveDiscountLabel}</span>
                      <span className="tabular-nums font-medium">
                        -{formatRupiah(discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Estimasi Ongkir</span>
                    <span className="tabular-nums">
                      {shippingCost === 0
                        ? 'Gratis (Ambil di Koperasi)'
                        : formatRupiah(shippingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-semibold text-slate-900">
                    <span>Total Sementara</span>
                    <span className="tabular-nums">{formatRupiah(afterDiscount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full h-11 px-5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Lanjut ke Pembayaran</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}

        {/* STEP 2: CHECKOUT FORM */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="space-y-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Identitas Pemesan &amp; Santri / Siswa
                </h3>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Pemesan / Wali / Pengurus Kelas *
                  </label>
                  <input
                    type="text"
                    required
                    value={customer.customerName}
                    onChange={(e) =>
                      setCustomer((prev) => ({ ...prev, customerName: e.target.value }))
                    }
                    placeholder="Contoh: Ust. Ahmad / Ibu Siti Aminah"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Santri / Siswa (Opsional)
                    </label>
                    <input
                      type="text"
                      value={customer.studentName}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, studentName: e.target.value }))
                      }
                      placeholder="Contoh: Muhammad Rizky"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kelas / Unit Pondok
                    </label>
                    <input
                      type="text"
                      value={customer.studentClass}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, studentClass: e.target.value }))
                      }
                      placeholder="Contoh: VIII-B Tsanawiyah / Pondok Putra"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor HP / WhatsApp Aktif *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                  />
                </div>
              </div>

              {/* Delivery Method */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Metode Pengambilan</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleDeliveryChange('pickup')}
                    className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      customer.deliveryMethod === 'pickup'
                        ? 'border-emerald-800 bg-emerald-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">Ambil di Koperasi</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      KOPKAR AL-FALAH · Gratis (Rp 0)
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeliveryChange('courier')}
                    className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      customer.deliveryMethod === 'courier'
                        ? 'border-emerald-800 bg-emerald-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">Kirim ke Alamat / Pondok</p>
                    <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                      {afterDiscount >= FREE_SHIPPING_THRESHOLD
                        ? 'Gratis ongkir (≥ Rp 250 rb)'
                        : `Ongkir ${formatRupiah(COURIER_FEE)}`}
                    </p>
                  </button>
                </div>

                {customer.deliveryMethod === 'courier' && (
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Alamat Lengkap Pengiriman / Pondok *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={customer.address}
                        onChange={(e) =>
                          setCustomer((prev) => ({ ...prev, address: e.target.value }))
                        }
                        placeholder="Jalan, nama pondok/kompleks, nomor rumah, kelurahan, kecamatan"
                        className="w-full p-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Pos *
                      </label>
                      <input
                        type="text"
                        required
                        value={customer.postalCode}
                        onChange={(e) =>
                          setCustomer((prev) => ({ ...prev, postalCode: e.target.value }))
                        }
                        placeholder="Contoh: 12190"
                        className="w-36 h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Metode Pembayaran</h3>
                <div className="space-y-2">
                  {(
                    [
                      {
                        id: 'tunai_koperasi' as PaymentMethod,
                        title: 'Bayar Tunai / QRIS di Kasir KOPKAR AL-FALAH',
                        desc: 'Lakukan pembayaran saat mengambil paket buku di loket koperasi.',
                      },
                      {
                        id: 'cod' as PaymentMethod,
                        title: 'Bayar di Tempat (COD)',
                        desc: 'Pembayaran tunai langsung kepada kurir saat buku diterima.',
                      },
                      {
                        id: 'transfer_bsi' as PaymentMethod,
                        title: 'Transfer Bank Syariah Indonesia (BSI) KOPKAR AL-FALAH',
                        desc: 'No. Rek 714-8820-119 a.n. KOPKAR AL-FALAH.',
                      },
                    ] as const
                  ).map((option) => (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        customer.paymentMethod === option.id
                          ? 'border-emerald-800 bg-emerald-50/60'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={customer.paymentMethod === option.id}
                        onChange={() =>
                          setCustomer((prev) => ({ ...prev, paymentMethod: option.id }))
                        }
                        className="mt-1 accent-emerald-800"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{option.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{option.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={customer.notes}
                  onChange={(e) => setCustomer((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Contoh: Mohon dipaketkan terpisah per kelas / kamar pondok"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800/20 focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="px-6 py-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Buku</span>
                  <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>{effectiveDiscountLabel}</span>
                    <span className="tabular-nums">-{formatRupiah(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Ongkos Kirim</span>
                  <span className="tabular-nums">
                    {shippingCost === 0 ? 'Gratis' : formatRupiah(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-semibold text-slate-900">
                  <span>Total Pembayaran</span>
                  <span className="tabular-nums">{formatRupiah(totalAmount)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 px-5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Konfirmasi Pesanan Sekarang
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: ORDER CONFIRMATION RECEIPT */}
        {step === 'receipt' && completedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-emerald-900">
                      {completedOrder.status}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
                      Pesanan #{completedOrder.orderNumber}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {formatOrderDate(completedOrder.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <h4 className="font-semibold text-slate-900">Rincian Buku Dipesan</h4>
                <ul className="divide-y divide-slate-200 border-y border-slate-200">
                  {completedOrder.items.map((item) => (
                    <li key={item.bookId} className="py-3 flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-slate-900">{item.title}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {item.level} · {item.grade} · {item.quantity} × {formatRupiah(item.price)}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="space-y-2 text-sm border-b border-slate-200 pb-4">
                <div className="flex justify-between text-slate-600">
                  <dt>Pemesan</dt>
                  <dd className="font-medium text-slate-900">
                    {completedOrder.customer.customerName}
                  </dd>
                </div>
                {completedOrder.customer.studentName && (
                  <div className="flex justify-between text-slate-600">
                    <dt>Santri / Siswa</dt>
                    <dd className="text-slate-900">
                      {completedOrder.customer.studentName}{' '}
                      {completedOrder.customer.studentClass &&
                        `(${completedOrder.customer.studentClass})`}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <dt>Pengambilan</dt>
                  <dd className="text-slate-900">
                    {completedOrder.customer.deliveryMethod === 'pickup'
                      ? 'Ambil di Loket KOPKAR AL-FALAH'
                      : 'Pengiriman Kurir'}
                  </dd>
                </div>
                {completedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <dt>{completedOrder.discountLabel ?? `Diskon (${completedOrder.promoCode})`}</dt>
                    <dd className="tabular-nums">-{formatRupiah(completedOrder.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-base text-slate-900 pt-2 border-t border-slate-200">
                  <dt>Total Tagihan</dt>
                  <dd className="tabular-nums">{formatRupiah(completedOrder.totalAmount)}</dd>
                </div>
              </dl>

              {completedOrder.subtotal >= 100000 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-emerald-800">
                    Voucher Belanja Kolektif KOPKAR AL-FALAH
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    Selamat! Karena pembelian Anda mencapai minimal Rp 100.000, Anda berhak
                    mengklaim voucher belanja di loket KOPKAR AL-FALAH dengan kode struk{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      VCR-{completedOrder.orderNumber}
                    </span>
                    .
                  </p>
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                Simpan nomor pesanan Anda. Anda dapat meninjau kembali bukti transaksi ini kapan
                saja melalui menu <span className="font-medium text-slate-800">Pesanan</span> di
                bilah navigasi atas.
              </p>
            </div>

            <div className="pt-6">
              <button
                type="button"
                onClick={handleClose}
                className="w-full h-11 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Kembali ke Beranda Toko
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
