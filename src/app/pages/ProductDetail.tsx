import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from '../components/GlassCard';
import { Button } from '../components/ui/button';
import { useParams, Link, useNavigate } from 'react-router';
import { products, KINDERHOROSKOP_ID, kinderhoroskopPrice, formatEuro } from '../data/products';
import { useCart } from '../context/CartContext';
import { Star, CheckCircle, ArrowLeft, ShoppingCart, Clock, ChevronRight, FileText, Minus, Plus, Sparkles } from 'lucide-react';

export default function AngebotDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, updateQuantity } = useCart();
  const product = products.find(p => p.id === Number(id));
  const isKinder = product?.id === KINDERHOROSKOP_ID;
  const [childCount, setChildCount] = useState(1);

  if (!product) return (
    <div className="min-h-screen bg-[#1B1040] flex items-center justify-center pt-24">
      <GlassCard className="rounded-xl p-12 text-center">
        <p className="text-[#F0E6C8] mb-4">Angebot nicht gefunden</p>
        <Link to="/angebote"><Button variant="gold">Zurück</Button></Link>
      </GlassCard>
    </div>
  );

  const bookNow = () => {
    addToCart(product);
    if (isKinder) updateQuantity(product.id, childCount);
    navigate('/checkout');
  };

  return (
    <div className="min-h-screen bg-[#1B1040] pt-24 pb-20 px-6">
      <div className="max-w-5xl mx-auto">

        <Link to="/angebote">
          <Button variant="ghost" className="mb-8 text-[#F0E6C8]/50 hover:text-[#F0E6C8]">
            <ArrowLeft className="w-4 h-4" /> Zurück zum Shop
          </Button>
        </Link>

        {/* Hero grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

          {/* Image */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
            <img
              src={product.image}
              alt={product.name}
              className="w-full rounded-2xl object-cover aspect-square opacity-90"
            />
            {product.previewImages && product.previewImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {product.previewImages.map((src, i) => (
                  <img key={i} src={src} alt={`${product.name} Vorschau ${i + 1}`}
                    className="w-full rounded-xl object-cover opacity-80 hover:opacity-100 transition-opacity cursor-pointer" />
                ))}
              </div>
            )}
          </motion.div>

          {/* Info card */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <GlassCard className="rounded-2xl p-7 h-full border-white/8 flex flex-col">

              {/* Badges */}
              <div className="flex gap-2 mb-4 flex-wrap">
                {product.badge && (
                  <span className="px-2 py-0.5 rounded text-xs border border-[#C9A84C]/40 text-[#C9A84C]">{product.badge}</span>
                )}
                <span className="px-2 py-0.5 rounded text-xs border border-[#7B5FD4]/30 text-[#7B5FD4]/80">{product.category}</span>
                {product.bestseller && (
                  <span className="px-2 py-0.5 rounded text-xs border border-[#C9A84C]/30 text-[#C9A84C]/80">Bestseller</span>
                )}
              </div>

              <h1 className="text-2xl text-[#F0E6C8] mb-3" style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>{product.name}</h1>
              <p className="text-[#F0E6C8]/60 text-sm mb-5 leading-relaxed flex-1">{product.description}</p>

              {/* Price */}
              {isKinder ? (
                <>
                  <div className="flex items-end gap-3 mb-1">
                    <span className="text-4xl font-bold text-[#C9A84C]">{formatEuro(kinderhoroskopPrice(childCount))}</span>
                    <span className="text-lg text-[#F0E6C8]/30 line-through mb-1">{formatEuro(119 * childCount)}</span>
                  </div>
                  <p className="text-[#F0E6C8]/40 text-xs mb-5">
                    Einführungspreis · regulär 119 € pro Kind. Gilt für {childCount}&nbsp;{childCount === 1 ? 'Kind' : 'Kinder'}.
                  </p>

                  {/* Anzahl Kinder */}
                  <div className="mb-4">
                    <label className="block text-[#F0E6C8]/60 text-xs mb-2 tracking-wide uppercase">Anzahl Kinder</label>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => setChildCount(c => Math.max(1, c - 1))}
                        className="w-10 h-10 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#F0E6C8] transition-colors disabled:opacity-30"
                        disabled={childCount <= 1}
                        aria-label="Weniger Kinder"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-2xl font-bold text-[#F0E6C8] w-10 text-center">{childCount}</span>
                      <button
                        onClick={() => setChildCount(c => Math.min(10, c + 1))}
                        className="w-10 h-10 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#F0E6C8] transition-colors disabled:opacity-30"
                        disabled={childCount >= 10}
                        aria-label="Mehr Kinder"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Staffelpreise */}
                  <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden text-sm">
                    {[
                      { label: '1 Kind', price: '99,99 €' },
                      { label: '2 Kinder', price: '179,99 €' },
                      { label: '3 Kinder', price: '239,99 €' },
                      { label: '4 Kinder', price: '275,99 €' },
                      { label: 'jedes weitere Kind', price: '+ 69 €' },
                    ].map((row, i) => (
                      <div key={row.label}
                        className={`flex items-center justify-between px-4 py-2 ${i > 0 ? 'border-t border-white/8' : ''} ${
                          (childCount === i + 1) || (childCount >= 5 && i === 4) ? 'bg-[#C9A84C]/10' : ''
                        }`}>
                        <span className="text-[#F0E6C8]/70">{row.label}</span>
                        <span className="text-[#C9A84C] font-semibold">{row.price}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex items-end gap-3 mb-6">
                  <span className="text-4xl font-bold text-[#C9A84C]">{product.priceFormatted}</span>
                  {product.originalPriceFormatted && (
                    <span className="text-lg text-[#F0E6C8]/30 line-through mb-1">{product.originalPriceFormatted}</span>
                  )}
                </div>
              )}

              {/* Delivery time */}
              {product.deliveryTime && (
                <div className="flex items-center gap-2 text-xs text-[#F0E6C8]/40 mb-5">
                  <Clock className="w-3.5 h-3.5 text-[#7B5FD4]/60" />
                  Lieferung: {product.deliveryTime}
                </div>
              )}

              {product.skoolMembership ? (
                <a href="https://www.skool.com/astroversity-academy" target="_blank" rel="noopener noreferrer" className="block mb-4">
                  <Button variant="gold" size="lg" className="w-full">
                    Zur Academy auf Skool <ChevronRight className="w-4 h-4" />
                  </Button>
                </a>
              ) : (
                <Button variant="gold" size="lg" className="w-full mb-3" onClick={bookNow}>
                  <ShoppingCart className="w-4 h-4" />
                  {isKinder ? `Jetzt buchen – ${formatEuro(kinderhoroskopPrice(childCount))}` : 'Jetzt buchen'}
                </Button>
              )}

              {product.samplePdf && (
                <a href={product.samplePdf} target="_blank" rel="noopener noreferrer" className="block mb-4">
                  <Button variant="ghost" size="lg" className="w-full border border-white/10 text-[#F0E6C8]/70 hover:text-[#F0E6C8] hover:bg-white/5">
                    <FileText className="w-4 h-4" /> Beispiel-Kinderhoroskop ansehen (PDF)
                  </Button>
                </a>
              )}

              <div className="flex items-center gap-2 text-xs text-[#F0E6C8]/30">
                <Star className="w-3.5 h-3.5 fill-[#C9A84C] text-[#C9A84C]" />
                5/5 Sterne · 100% Zufriedenheitsrate
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* Details + benefits */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

          <GlassCard className="rounded-2xl p-7 border-white/8">
            <h2 className="text-lg text-[#F0E6C8] mb-4" style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>Details</h2>
            <p className="text-[#F0E6C8]/60 text-sm leading-relaxed">{product.details}</p>
          </GlassCard>

          {product.benefits && (
            <GlassCard className="rounded-2xl p-7 border-white/8">
              <h2 className="text-lg text-[#F0E6C8] mb-4" style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>Was dich erwartet</h2>
              <ul className="space-y-2.5">
                {product.benefits.map(b => (
                  <li key={b} className="flex items-start gap-3 text-sm">
                    <CheckCircle className="w-4 h-4 text-[#7B5FD4] mt-0.5 shrink-0" />
                    <span className="text-[#F0E6C8]/70">{b}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          )}
        </motion.div>

        {/* KI-Transparenzhinweis */}
        {product.aiDisclaimer && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <GlassCard className="rounded-2xl p-6 border border-[#7B5FD4]/25 bg-[#7B5FD4]/[0.06] mb-6">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[#C9A84C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm text-[#C9A84C] mb-1.5 font-semibold tracking-wide uppercase"
                    style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>Hinweis zur Erstellung</h3>
                  <p className="text-[#F0E6C8]/70 text-sm leading-relaxed">{product.aiDisclaimer}</p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Process steps */}
        {product.process && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <GlassCard className="rounded-2xl p-7 border-white/8 mb-6">
              <h2 className="text-lg text-[#F0E6C8] mb-5" style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>So funktioniert es</h2>
              <ol className="flex flex-col sm:flex-row gap-4">
                {product.process.map((step, i) => (
                  <li key={i} className="flex-1 flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#7B5FD4]/20 border border-[#7B5FD4]/30 flex items-center justify-center text-xs font-bold text-[#7B5FD4] shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-[#F0E6C8]/65 text-sm leading-relaxed">{step}</span>
                    {i < product.process!.length - 1 && (
                      <ChevronRight className="w-4 h-4 text-[#F0E6C8]/20 shrink-0 mt-1 hidden sm:block" />
                    )}
                  </li>
                ))}
              </ol>
            </GlassCard>
          </motion.div>
        )}

        {/* Disclaimer */}
        <p className="text-center text-[#F0E6C8]/25 text-xs">
          Die Analyse ersetzt keine medizinische, psychologische oder psychotherapeutische Behandlung und dient ausschließlich der persönlichen und spirituellen Entwicklung.
        </p>

      </div>
    </div>
  );
}
