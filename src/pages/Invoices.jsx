import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Printer, Send, Save, FileText } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'

const genInvoiceNo = () => {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `INV-${ymd}-${rand}`
}

const Invoices = () => {
  const [products, setProducts] = useState([])
  const [saving, setSaving]     = useState(false)

  const [invoiceNo, setInvoiceNo]         = useState(genInvoiceNo)
  const [invoiceDate, setInvoiceDate]     = useState(() => new Date().toISOString().slice(0, 10))
  const [customerName, setCustomerName]   = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerAddr, setCustomerAddr]   = useState('')
  const [paymentMethod, setPaymentMethod] = useState('UPI / GPay')
  const [paymentStatus, setPaymentStatus] = useState('paid')
  const [discount, setDiscount]           = useState('')
  const [shipping, setShipping]           = useState('')
  const [notes, setNotes]                 = useState('Thank you for shopping with NOOR Menswear.')

  const [items, setItems] = useState([
    { product_id: '', name: '', size: '', color: '', quantity: 1, unit_price: '' },
  ])

  useEffect(() => {
    supabase
      .from('products')
      .select('id, name, price, sizes, colors')
      .order('name')
      .then(({ data }) => setProducts(data || []))
  }, [])

  const addItem = () =>
    setItems(prev => [...prev, { product_id: '', name: '', size: '', color: '', quantity: 1, unit_price: '' }])

  const removeItem = (idx) => {
    if (items.length === 1) return
    setItems(prev => prev.filter((_, i) => i !== idx))
  }

  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((it, i) => {
      if (i !== idx) return it
      if (field === 'product_id') {
        const found = products.find(p => p.id === value)
        if (found) {
          return {
            ...it,
            product_id: found.id,
            name:       found.name,
            size:       found.sizes?.[0] || '',
            color:      found.colors?.[0] || '',
            unit_price: found.price ? String(found.price) : it.unit_price,
          }
        }
        return { ...it, product_id: '' }
      }
      return { ...it, [field]: value }
    }))
  }

  const subtotal   = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0)
  const discAmt    = Number(discount) || 0
  const shipAmt    = Number(shipping) || 0
  const grandTotal = Math.max(0, subtotal - discAmt + shipAmt)

  const handlePrint = () => {
    if (!items.some(it => it.name.trim())) {
      toast.error('Add at least one item before printing')
      return
    }
    window.print()
  }

  const handleWhatsApp = () => {
    const validItems = items.filter(it => it.name.trim())
    if (!validItems.length) return toast.error('Add at least one item')

    let msg = `*NOOR MENS WEAR — INVOICE*\n`
    msg += `Invoice No: ${invoiceNo}\n`
    msg += `Date: ${invoiceDate}\n`
    if (customerName) msg += `Customer: ${customerName}\n`
    msg += `\n*Items:*\n`
    validItems.forEach((it, i) => {
      const qty = Number(it.quantity) || 1
      const rate = Number(it.unit_price) || 0
      const variant = [it.size, it.color].filter(Boolean).join(', ')
      msg += `${i + 1}. ${it.name}${variant ? ` (${variant})` : ''} — ${qty} × ₹${rate.toLocaleString('en-IN')} = ₹${(qty * rate).toLocaleString('en-IN')}\n`
    })
    msg += `\nSubtotal: ₹${subtotal.toLocaleString('en-IN')}`
    if (discAmt > 0) msg += `\nDiscount: -₹${discAmt.toLocaleString('en-IN')}`
    if (shipAmt > 0) msg += `\nShipping: ₹${shipAmt.toLocaleString('en-IN')}`
    msg += `\n*Grand Total: ₹${grandTotal.toLocaleString('en-IN')}*`
    msg += `\nPayment: ${paymentMethod} (${paymentStatus.toUpperCase()})`
    msg += `\n\nThank you for shopping with NOOR Menswear!`

    const cleanPhone = customerPhone.replace(/\D/g, '')
    const target = cleanPhone
      ? `https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`
    window.open(target, '_blank')
  }

  const handleSaveOrder = async () => {
    const validItems = items.filter(it => it.name.trim())
    if (!validItems.length) return toast.error('Add at least one item')
    if (!customerName.trim()) return toast.error('Enter customer name to save order')

    setSaving(true)
    try {
      const { data: order, error: ordErr } = await supabase
        .from('orders')
        .insert({
          order_number:     invoiceNo,
          status:           paymentStatus === 'paid' ? 'confirmed' : 'pending',
          subtotal,
          discount_amount:  discAmt,
          shipping_amount:  shipAmt,
          total_amount:     grandTotal,
          shipping_name:    customerName.trim(),
          shipping_phone:   customerPhone.trim() || null,
          shipping_address: customerAddr.trim() || null,
          notes:            notes.trim() || null,
        })
        .select()
        .single()

      if (ordErr) throw ordErr

      await supabase.from('order_items').insert(
        validItems.map(it => ({
          order_id:     order.id,
          product_id:   it.product_id || null,
          product_name: it.name.trim(),
          size:         it.size || null,
          color:        it.color || null,
          quantity:     Number(it.quantity) || 1,
          unit_price:   Number(it.unit_price) || 0,
          total_price:  (Number(it.quantity) || 1) * (Number(it.unit_price) || 0),
        }))
      )

      await supabase.from('payments').insert({
        order_id:       order.id,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        amount:         grandTotal,
        paid_at:        paymentStatus === 'paid' ? new Date().toISOString() : null,
      })

      toast.success(`Bill ${invoiceNo} saved to Orders!`)
      setInvoiceNo(genInvoiceNo())
    } catch (err) {
      toast.error(err.message || 'Failed to save bill')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title flex items-center gap-2"><FileText size={20} className="text-[#C6A66B]"/> Create Invoice / Bill</h2>
          <p className="page-subtitle">Generate, print PDF, or share customer bills via WhatsApp</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={Send} onClick={handleWhatsApp}>WhatsApp</Button>
          <Button variant="gold" icon={Save} loading={saving} onClick={handleSaveOrder}>Save Order</Button>
          <Button icon={Printer} onClick={handlePrint}>Print / PDF</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Left: Form */}
        <div className="no-print space-y-5">
          <div className="card space-y-4">
            <h3 className="font-display text-base font-semibold text-black border-b border-gray-100 pb-2">Customer & Invoice Info</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Invoice Number</label>
                <input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className="input-field font-mono text-xs"/>
              </div>
              <div>
                <label className="label">Date</label>
                <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} className="input-field"/>
              </div>
              <div>
                <label className="label">Customer Name *</label>
                <input value={customerName} onChange={e => setCustomerName(e.target.value)} className="input-field" placeholder="e.g. Imran Khan"/>
              </div>
              <div>
                <label className="label">Phone (for WhatsApp)</label>
                <input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="input-field" placeholder="e.g. 9876543210"/>
              </div>
            </div>
            <div>
              <label className="label">Address (Optional)</label>
              <input value={customerAddr} onChange={e => setCustomerAddr(e.target.value)} className="input-field" placeholder="City / Delivery address"/>
            </div>
          </div>

          <div className="card space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <h3 className="font-display text-base font-semibold text-black">Bill Items</h3>
              <button type="button" onClick={addItem} className="text-xs font-semibold uppercase tracking-wider text-[#A88A52] hover:text-black flex items-center gap-1">
                <Plus size={14}/> Add Item
              </button>
            </div>

            <div className="space-y-4">
              {items.map((it, idx) => (
                <div key={idx} className="p-3 bg-cream/60 border border-gray-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Item #{idx + 1}</span>
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 p-1">
                        <Trash2 size={14}/>
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="label">Pick from Catalog (Optional)</label>
                    <select value={it.product_id} onChange={e => updateItem(idx, 'product_id', e.target.value)} className="input-field">
                      <option value="">-- Custom item / Select product --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="label">Item Name *</label>
                      <input value={it.name} onChange={e => updateItem(idx, 'name', e.target.value)} className="input-field" placeholder="Product name"/>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="label">Size</label>
                        <input value={it.size} onChange={e => updateItem(idx, 'size', e.target.value)} className="input-field" placeholder="M, L, 32"/>
                      </div>
                      <div>
                        <label className="label">Color</label>
                        <input value={it.color} onChange={e => updateItem(idx, 'color', e.target.value)} className="input-field" placeholder="Black"/>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">Qty</label>
                      <input type="number" min="1" value={it.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} className="input-field"/>
                    </div>
                    <div>
                      <label className="label">Unit Price (₹)</label>
                      <input type="number" min="0" value={it.unit_price} onChange={e => updateItem(idx, 'unit_price', e.target.value)} className="input-field" placeholder="0"/>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card space-y-4">
            <h3 className="font-display text-base font-semibold text-black border-b border-gray-100 pb-2">Charges & Payment</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="label">Discount (₹)</label>
                <input type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)} className="input-field" placeholder="0"/>
              </div>
              <div>
                <label className="label">Shipping (₹)</label>
                <input type="number" min="0" value={shipping} onChange={e => setShipping(e.target.value)} className="input-field" placeholder="0"/>
              </div>
              <div>
                <label className="label">Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="input-field">
                  <option>UPI / GPay</option>
                  <option>Cash</option>
                  <option>Card</option>
                  <option>Cash on Delivery</option>
                </select>
              </div>
              <div>
                <label className="label">Status</label>
                <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)} className="input-field">
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">Footer Note</label>
              <input value={notes} onChange={e => setNotes(e.target.value)} className="input-field"/>
            </div>
          </div>
        </div>

        {/* Right: Printable Luxury Bill Preview */}
        <div id="invoice-print" className="bg-white border border-gray-200 p-6 sm:p-8 shadow-sm">
          {/* Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#111111] pb-5 mb-5">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[0.28em] text-[#111111]">NOOR</h1>
              <p className="text-[10px] tracking-[0.25em] uppercase text-[#C6A66B] font-semibold mt-0.5">Menswear</p>
              <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                R C Complex, MPS Salai, Tiruttani, TN - 631209<br/>
                +91 90802 45745 · info@noormenswear.com
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Invoice / Bill</p>
              <p className="font-mono text-sm font-semibold text-black mt-1">{invoiceNo}</p>
              <p className="text-xs text-gray-500 mt-0.5">Date: {invoiceDate}</p>
              <span className={`inline-block mt-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                paymentStatus === 'paid' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
              }`}>
                {paymentStatus} · {paymentMethod}
              </span>
            </div>
          </div>

          {/* Customer */}
          <div className="mb-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Billed To</p>
            <p className="text-sm font-semibold text-black">{customerName || 'Walk-in Customer'}</p>
            {customerPhone && <p className="text-xs text-gray-600">{customerPhone}</p>}
            {customerAddr && <p className="text-xs text-gray-500 mt-0.5">{customerAddr}</p>}
          </div>

          {/* Items Table */}
          <div className="border-t border-b border-gray-200 py-2 mb-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.filter(it => it.name.trim()).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-gray-400">Add items on the left to preview bill</td>
                  </tr>
                ) : (
                  items.filter(it => it.name.trim()).map((it, idx) => {
                    const qty = Number(it.quantity) || 1
                    const rate = Number(it.unit_price) || 0
                    const variant = [it.size, it.color].filter(Boolean).join(' · ')
                    return (
                      <tr key={idx}>
                        <td className="py-2.5 pr-2">
                          <p className="font-medium text-charcoal">{it.name}</p>
                          {variant && <p className="text-[11px] text-gray-400">{variant}</p>}
                        </td>
                        <td className="py-2.5 text-center text-gray-600">{qty}</td>
                        <td className="py-2.5 text-right text-gray-600">₹{rate.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 text-right font-semibold text-black">₹{(qty * rate).toLocaleString('en-IN')}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="space-y-1.5 text-sm max-w-xs ml-auto">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            {discAmt > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span>-₹{discAmt.toLocaleString('en-IN')}</span>
              </div>
            )}
            {shipAmt > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span>₹{shipAmt.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-black border-t border-gray-200 pt-2 mt-2">
              <span>Grand Total</span>
              <span>₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Footer */}
          {notes && (
            <p className="text-center text-xs text-gray-400 border-t border-gray-100 mt-8 pt-4 tracking-wide">
              {notes}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default Invoices
