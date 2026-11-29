import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Printer, Send, Save, Receipt } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import Modal from '../common/Modal'
import Button from '../common/Button'
import toast from 'react-hot-toast'
import { formatCurrency, formatDateTime } from '../../utils/formatters'

const STORE_INFO = {
  name: 'NOOR MENS WEAR',
  tagline: 'Luxury Menswear & Tailoring',
  address: 'R C Complex, MPS Salai, Tiruttani, Tamil Nadu - 631209',
  phone: '+91 90802 45745',
  email: 'info@noormenswear.com',
}

const emptyItem = () => ({ product_id: '', product_name: '', size: '', quantity: 1, unit_price: '' })

const InvoiceModal = ({ isOpen, onClose, initialOrder = null, onOrderSaved }) => {
  const [products, setProducts] = useState([])
  const [saving, setSaving]     = useState(false)
  const [showPreview, setShowPreview] = useState(!!initialOrder)

  const [bill, setBill] = useState({
    invoice_number: '',
    customer_name: '',
    customer_phone: '',
    customer_address: '',
    discount: 0,
    shipping: 0,
    notes: '',
    items: [emptyItem()],
  })

  useEffect(() => {
    if (!isOpen) return
    supabase
      .from('products')
      .select('id, name, sizes, price')
      .order('name')
      .then(({ data }) => setProducts(data || []))

    if (initialOrder) {
      setShowPreview(true)
      setBill({
        invoice_number: initialOrder.order_number || `INV-${initialOrder.id.slice(0, 8).toUpperCase()}`,
        customer_name: initialOrder.shipping_name || initialOrder.profiles?.full_name || 'Walk-in Customer',
        customer_phone: initialOrder.shipping_phone || initialOrder.profiles?.phone || '',
        customer_address: [
          initialOrder.shipping_address,
          initialOrder.shipping_city,
          initialOrder.shipping_state,
        ].filter(Boolean).join(', '),
        discount: Number(initialOrder.discount_amount || 0),
        shipping: Number(initialOrder.shipping_amount || 0),
        notes: initialOrder.notes || '',
        items: (initialOrder.order_items || []).map(it => ({
          product_id: it.product_id || '',
          product_name: it.product_name || it.products?.name || 'Product',
          size: it.size || '',
          quantity: Number(it.quantity || 1),
          unit_price: Number(it.unit_price || 0),
        })),
      })
    } else {
      setShowPreview(false)
      const now = new Date()
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`
      setBill({
        invoice_number: `NR-INV-${stamp}`,
        customer_name: '',
        customer_phone: '',
        customer_address: '',
        discount: 0,
        shipping: 0,
        notes: '',
        items: [emptyItem()],
      })
    }
  }, [isOpen, initialOrder])

  const subtotal = bill.items.reduce(
    (sum, it) => sum + (Number(it.quantity || 0) * Number(it.unit_price || 0)),
    0
  )
  const grandTotal = Math.max(0, subtotal - Number(bill.discount || 0) + Number(bill.shipping || 0))

  const updateItem = (idx, patch) => {
    setBill(prev => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }))
  }

  const handleSelectProduct = (idx, productId) => {
    const prod = products.find(p => p.id === productId)
    if (!prod) return updateItem(idx, { product_id: '' })
    updateItem(idx, {
      product_id: prod.id,
      product_name: prod.name,
      size: prod.sizes?.[0] || '',
      unit_price: Number(prod.price) > 0 ? Number(prod.price) : '',
    })
  }

  const validateBill = () => {
    if (!bill.customer_name.trim()) { toast.error('Customer name is required'); return false }
    const validItems = bill.items.filter(it => it.product_name.trim() && Number(it.quantity) > 0)
    if (validItems.length === 0) { toast.error('Add at least one item'); return false }
    if (validItems.some(it => it.unit_price === '' || Number(it.unit_price) < 0)) {
      toast.error('Enter price for each item')
      return false
    }
    return true
  }

  const handleSaveOrder = async () => {
    if (!validateBill()) return
    setSaving(true)
    try {
      const validItems = bill.items.filter(it => it.product_name.trim() && Number(it.quantity) > 0)
      const { data: order, error: ordErr } = await supabase
        .from('orders')
        .insert({
          order_number: bill.invoice_number,
          status: 'confirmed',
          subtotal,
          discount_amount: Number(bill.discount || 0),
          shipping_amount: Number(bill.shipping || 0),
          total_amount: grandTotal,
          shipping_name: bill.customer_name.trim(),
          shipping_phone: bill.customer_phone.trim() || null,
          shipping_address: bill.customer_address.trim() || null,
          notes: bill.notes.trim() || null,
        })
        .select()
        .single()

      if (ordErr) throw ordErr

      const itemsPayload = validItems.map(it => ({
        order_id: order.id,
        product_id: it.product_id || null,
        product_name: it.product_name.trim(),
        size: it.size.trim() || null,
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        total_price: Number(it.quantity) * Number(it.unit_price),
      }))
      const { error: itemsErr } = await supabase.from('order_items').insert(itemsPayload)
      if (itemsErr) throw itemsErr

      toast.success('Bill saved as order!')
      setShowPreview(true)
      onOrderSaved?.()
    } catch (err) {
      toast.error(err.message || 'Failed to save bill')
    } finally {
      setSaving(false)
    }
  }

  const handlePrintPDF = () => {
    if (!validateBill()) return
    const validItems = bill.items.filter(it => it.product_name.trim() && Number(it.quantity) > 0)
    const rowsHtml = validItems.map((it, idx) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #eee;">${idx + 1}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eee;">
          <strong>${it.product_name}</strong>
          ${it.size ? `<div style="font-size:11px;color:#666;">Size: ${it.size}</div>` : ''}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #eee;text-align:center;">${it.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eee;text-align:right;">₹${Number(it.unit_price).toLocaleString('en-IN')}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${(Number(it.quantity) * Number(it.unit_price)).toLocaleString('en-IN')}</td>
      </tr>
    `).join('')

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${bill.invoice_number} - ${STORE_INFO.name}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #111; margin: 0; padding: 32px; background: #fff; }
            .box { max-width: 720px; margin: 0 auto; border: 1px solid #e5e5e5; padding: 32px; }
            .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #C6A66B; padding-bottom: 20px; margin-bottom: 24px; }
            .brand { font-size: 26px; font-weight: 700; letter-spacing: 0.25em; }
            .sub { font-size: 11px; color: #C6A66B; letter-spacing: 0.2em; text-transform: uppercase; margin-top: 4px; }
            .addr { font-size: 12px; color: #555; margin-top: 8px; line-height: 1.5; }
            .inv-meta { text-align: right; font-size: 12px; line-height: 1.6; }
            .inv-title { font-size: 18px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; }
            .cust { background: #F7F5F0; padding: 14px 16px; margin-bottom: 22px; font-size: 13px; line-height: 1.6; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th { background: #111; color: #fff; padding: 10px 8px; text-align: left; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; }
            .totals { margin-top: 20px; margin-left: auto; width: 260px; font-size: 13px; }
            .totals-row { display: flex; justify-content: space-between; padding: 5px 0; }
            .grand { border-top: 2px solid #111; margin-top: 8px; padding-top: 10px; font-size: 16px; font-weight: 700; }
            .ftr { margin-top: 32px; padding-top: 16px; border-top: 1px solid #eee; text-align: center; font-size: 11px; color: #777; }
            @media print { body { padding: 0; } .box { border: none; } }
          </style>
        </head>
        <body>
          <div class="box">
            <div class="hdr">
              <div>
                <div class="brand">NOOR</div>
                <div class="sub">${STORE_INFO.tagline}</div>
                <div class="addr">
                  ${STORE_INFO.address}<br/>
                  Phone: ${STORE_INFO.phone} · ${STORE_INFO.email}
                </div>
              </div>
              <div class="inv-meta">
                <div class="inv-title">Invoice / Bill</div>
                <div><strong>Bill No:</strong> ${bill.invoice_number}</div>
                <div><strong>Date:</strong> ${formatDateTime(initialOrder?.created_at || new Date())}</div>
              </div>
            </div>

            <div class="cust">
              <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.15em;color:#888;font-weight:700;">Billed To</div>
              <div><strong>${bill.customer_name}</strong></div>
              ${bill.customer_phone ? `<div>Phone: ${bill.customer_phone}</div>` : ''}
              ${bill.customer_address ? `<div>${bill.customer_address}</div>` : ''}
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width:36px;">#</th>
                  <th>Item</th>
                  <th style="text-align:center;width:60px;">Qty</th>
                  <th style="text-align:right;width:100px;">Price</th>
                  <th style="text-align:right;width:110px;">Total</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>

            <div class="totals">
              <div class="totals-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString('en-IN')}</span></div>
              ${Number(bill.discount) > 0 ? `<div class="totals-row"><span>Discount</span><span>- ₹${Number(bill.discount).toLocaleString('en-IN')}</span></div>` : ''}
              ${Number(bill.shipping) > 0 ? `<div class="totals-row"><span>Shipping</span><span>₹${Number(bill.shipping).toLocaleString('en-IN')}</span></div>` : ''}
              <div class="totals-row grand"><span>Grand Total</span><span>₹${grandTotal.toLocaleString('en-IN')}</span></div>
            </div>

            ${bill.notes ? `<div style="margin-top:18px;font-size:12px;color:#555;"><strong>Notes:</strong> ${bill.notes}</div>` : ''}
            <div class="ftr">Thank you for shopping with NOOR Menswear.</div>
          </div>
          <script>window.onload = () => { window.print(); }</script>
        </body>
      </html>
    `
    const win = window.open('', '_blank', 'width=820,height=900')
    if (!win) return toast.error('Pop-up blocked. Please allow pop-ups to print invoice.')
    win.document.open()
    win.document.write(html)
    win.document.close()
  }

  const handleSendWhatsApp = () => {
    if (!validateBill()) return
    const validItems = bill.items.filter(it => it.product_name.trim() && Number(it.quantity) > 0)
    const lines = validItems.map((it, i) =>
      `${i + 1}. ${it.product_name}${it.size ? ` (${it.size})` : ''} × ${it.quantity} = ₹${(Number(it.quantity) * Number(it.unit_price)).toLocaleString('en-IN')}`
    ).join('\n')

    const msg = `*NOOR MENS WEAR — INVOICE*\n` +
      `Bill No: ${bill.invoice_number}\n` +
      `Customer: ${bill.customer_name}\n\n` +
      `*Items:*\n${lines}\n\n` +
      `Subtotal: ₹${subtotal.toLocaleString('en-IN')}\n` +
      (Number(bill.discount) > 0 ? `Discount: -₹${Number(bill.discount).toLocaleString('en-IN')}\n` : '') +
      (Number(bill.shipping) > 0 ? `Shipping: ₹${Number(bill.shipping).toLocaleString('en-IN')}\n` : '') +
      `*Grand Total: ₹${grandTotal.toLocaleString('en-IN')}*\n\nThank you for choosing NOOR!`

    const phone = bill.customer_phone.replace(/\D/g, '')
    const url = phone
      ? `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialOrder ? `Invoice · ${bill.invoice_number}` : 'Create Bill / Invoice'} size="lg">
      <div className="space-y-5">
        {/* Toggle Edit / Preview */}
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded ${!showPreview ? 'bg-black text-white' : 'bg-cream text-charcoal'}`}
            >
              Edit Bill
            </button>
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded ${showPreview ? 'bg-black text-white' : 'bg-cream text-charcoal'}`}
            >
              Preview Bill
            </button>
          </div>
          <span className="font-mono text-xs text-gray-500">{bill.invoice_number}</span>
        </div>

        {!showPreview ? (
          <div className="space-y-4">
            {/* Customer details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Customer Name *</label>
                <input
                  value={bill.customer_name}
                  onChange={e => setBill({ ...bill, customer_name: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Mohammed Ali"
                />
              </div>
              <div>
                <label className="label">Phone / WhatsApp</label>
                <input
                  value={bill.customer_phone}
                  onChange={e => setBill({ ...bill, customer_phone: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 9876543210"
                />
              </div>
            </div>

            <div>
              <label className="label">Address (Optional)</label>
              <input
                value={bill.customer_address}
                onChange={e => setBill({ ...bill, customer_address: e.target.value })}
                className="input-field"
                placeholder="Delivery or billing address"
              />
            </div>

            {/* Line items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="label mb-0">Bill Items *</label>
                <button
                  type="button"
                  onClick={() => setBill(prev => ({ ...prev, items: [...prev.items, emptyItem()] }))}
                  className="text-xs font-semibold text-[#A88A52] hover:text-black flex items-center gap-1"
                >
                  <Plus size={13}/> Add Item
                </button>
              </div>

              {bill.items.map((item, idx) => (
                <div key={idx} className="bg-cream p-3 border border-gray-100 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={item.product_id}
                      onChange={e => handleSelectProduct(idx, e.target.value)}
                      className="input-field text-xs"
                    >
                      <option value="">-- Pick Product (or type below) --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <input
                      value={item.product_name}
                      onChange={e => updateItem(idx, { product_name: e.target.value })}
                      className="input-field text-xs"
                      placeholder="Item name *"
                    />
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 items-center">
                    <input
                      value={item.size}
                      onChange={e => updateItem(idx, { size: e.target.value })}
                      className="input-field text-xs"
                      placeholder="Size (M, L...)"
                    />
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => updateItem(idx, { quantity: e.target.value })}
                      className="input-field text-xs"
                      placeholder="Qty"
                    />
                    <input
                      type="number"
                      min="0"
                      value={item.unit_price}
                      onChange={e => updateItem(idx, { unit_price: e.target.value })}
                      className="input-field text-xs"
                      placeholder="Price ₹ *"
                    />
                    <div className="flex items-center justify-between sm:justify-end gap-2 col-span-3 sm:col-span-1">
                      <span className="text-xs font-semibold text-black">
                        {formatCurrency(Number(item.quantity || 0) * Number(item.unit_price || 0))}
                      </span>
                      {bill.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setBill(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }))}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={14}/>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount / Shipping / Notes */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="label">Discount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={bill.discount}
                  onChange={e => setBill({ ...bill, discount: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Shipping (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={bill.shipping}
                  onChange={e => setBill({ ...bill, shipping: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="col-span-2 sm:col-span-1 bg-cream p-3 border border-gray-100 flex flex-col justify-center">
                <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Grand Total</span>
                <span className="text-lg font-bold text-black">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <div>
              <label className="label">Notes (Optional)</label>
              <input
                value={bill.notes}
                onChange={e => setBill({ ...bill, notes: e.target.value })}
                className="input-field"
                placeholder="e.g. Paid via UPI / Cash on Delivery"
              />
            </div>
          </div>
        ) : (
          /* Luxury Bill Preview */
          <div className="border border-gray-200 p-4 sm:p-6 bg-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-[#C6A66B] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold tracking-[0.25em] text-black">NOOR</h3>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A66B] font-semibold">{STORE_INFO.tagline}</p>
                <p className="text-xs text-gray-500 mt-1">{STORE_INFO.address}</p>
                <p className="text-xs text-gray-500">{STORE_INFO.phone}</p>
              </div>
              <div className="sm:text-right text-xs text-gray-600">
                <p className="font-bold text-sm uppercase tracking-wider text-black flex items-center sm:justify-end gap-1">
                  <Receipt size={14} className="text-[#C6A66B]"/> Invoice
                </p>
                <p className="font-mono mt-1">{bill.invoice_number}</p>
                <p>{formatDateTime(initialOrder?.created_at || new Date())}</p>
              </div>
            </div>

            <div className="bg-cream p-3 text-xs space-y-0.5">
              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Billed To</p>
              <p className="font-semibold text-sm text-black">{bill.customer_name || 'Customer'}</p>
              {bill.customer_phone && <p className="text-gray-600">{bill.customer_phone}</p>}
              {bill.customer_address && <p className="text-gray-600">{bill.customer_address}</p>}
            </div>

            <div className="divide-y divide-gray-100 border border-gray-100">
              {bill.items.filter(it => it.product_name.trim()).map((it, i) => (
                <div key={i} className="flex items-center justify-between p-3 text-sm">
                  <div>
                    <p className="font-medium text-charcoal">{it.product_name}</p>
                    <p className="text-xs text-gray-400">
                      {it.size ? `Size: ${it.size} · ` : ''}Qty: {it.quantity} × {formatCurrency(it.unit_price)}
                    </p>
                  </div>
                  <p className="font-semibold text-black">
                    {formatCurrency(Number(it.quantity || 0) * Number(it.unit_price || 0))}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-sm pt-2 border-t border-gray-100">
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              {Number(bill.discount) > 0 && <div className="flex justify-between text-gray-600"><span>Discount</span><span>- {formatCurrency(bill.discount)}</span></div>}
              {Number(bill.shipping) > 0 && <div className="flex justify-between text-gray-600"><span>Shipping</span><span>{formatCurrency(bill.shipping)}</span></div>}
              <div className="flex justify-between text-base font-bold text-black pt-2 border-t border-gray-200">
                <span>Grand Total</span><span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-gray-100">
          {!initialOrder && (
            <Button icon={Save} variant="secondary" onClick={handleSaveOrder} loading={saving} className="flex-1 justify-center">
              Save Order
            </Button>
          )}
          <Button icon={Send} variant="gold" onClick={handleSendWhatsApp} className="flex-1 justify-center">
            Send WhatsApp
          </Button>
          <Button icon={Printer} onClick={handlePrintPDF} className="flex-1 justify-center">
            Print / PDF Bill
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default InvoiceModal
