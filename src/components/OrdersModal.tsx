import { X, Receipt, CheckCircle2 } from 'lucide-react';
import { OrderRecord } from '../types/bookstore';
import { formatRupiah, formatOrderDate } from '../utils/format';

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
}

export function OrdersModal({ isOpen, onClose, orders }: OrdersModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orders-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="orders-modal-title" className="font-display text-xl font-semibold text-slate-900">
            Riwayat Pesanan Saya
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat pesanan"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Belum ada riwayat pesanan</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Pesanan buku pelajaran yang telah Anda konfirmasi akan tersimpan di sini beserta
                nomor struk resmi KOPKAR AL-FALAH.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => (
                <article
                  key={order.orderNumber}
                  className="border border-slate-200 rounded-xl p-5 bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatOrderDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{order.status}</span>
                    </div>
                  </div>

                  <ul className="divide-y divide-slate-100 my-3 text-sm">
                    {order.items.map((item) => (
                      <li key={item.bookId} className="py-2 flex justify-between gap-4">
                        <span className="text-slate-700">
                          {item.title}{' '}
                          <span className="text-slate-400 tabular-nums">× {item.quantity}</span>
                        </span>
                        <span className="font-medium text-slate-900 tabular-nums shrink-0">
                          {formatRupiah(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-xs text-slate-500">
                      {order.customer.deliveryMethod === 'pickup'
                        ? 'Ambil di KOPKAR AL-FALAH'
                        : `Kirim ke ${order.customer.address}`}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      Total: {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
