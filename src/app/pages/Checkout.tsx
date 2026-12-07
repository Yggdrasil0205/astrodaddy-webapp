import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { StarField } from '../components/StarField';
import { GlassCard } from '../components/GlassCard';
import { Button } from '../components/ui/button';
import { useCart } from '../context/CartContext';
import {
  ArrowRight, ArrowLeft, Calendar, Clock,
  MapPin, Globe, User, Trash2, Mail, Phone, Lock, Sparkles, Users, Baby, Heart, Minus, Plus,
} from 'lucide-react';
import { SKOOL_MEMBERSHIP_ID, KINDERHOROSKOP_ID, lineTotal, formatEuro } from '../data/products';
import { CosmicWheel } from '../components/CosmicWheel';
import { COUNTRIES, emptyBillingAddress, parseBillingAddress, type BillingAddress } from '../../lib/billing';

// ── Types ─────────────────────────────────────────────────────────────────────

interface BirthData {
  birthday: string;
  birthtime: string;
  birthplace: string;
  birthcountry: string;
}

interface ChildData extends BirthData {
  name: string;
}

const emptyBirthData = (): BirthData => ({ birthday: '', birthtime: '', birthplace: '', birthcountry: '' });
const emptyChild = (): ChildData => ({ name: '', birthday: '', birthtime: '', birthplace: '', birthcountry: '' });
const isPartnerProduct = (name: string) => name.toLowerCase().includes('partner');
const isMembership = (id: number) => id === SKOOL_MEMBERSHIP_ID;
const isKinder = (id: number) => id === KINDERHOROSKOP_ID;

const FAMILY_STATUS_OPTIONS = [
  { value: 'Alleinerziehend', label: 'Alleinerziehend', icon: User },
  { value: 'Gemeinsames Paar', label: 'Gemeinsames Paar', icon: Heart },
  { value: 'Patchwork', label: 'Patchwork', icon: Users },
];

// ── Birth data form ───────────────────────────────────────────────────────────

function BirthDataForm({ label, data, onChange }: { label: string; data: BirthData; onChange: (d: BirthData) => void }) {
  const set = (field: keyof BirthData) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...data, [field]: e.target.value });
  const fields = [
    { icon: Calendar, label: 'Geburtstag *',  key: 'birthday'    as keyof BirthData, type: 'date', placeholder: '' },
    { icon: Clock,    label: 'Geburtszeit',   key: 'birthtime'   as keyof BirthData, type: 'time', placeholder: '12:30' },
    { icon: MapPin,   label: 'Geburtsort *',  key: 'birthplace'  as keyof BirthData, type: 'text', placeholder: 'Berlin' },
    { icon: Globe,    label: 'Geburtsland *', key: 'birthcountry'as keyof BirthData, type: 'text', placeholder: 'Deutschland' },
  ];
  return (
    <div>
      {label && (
        <div className="flex items-center gap-2 mb-4">
          <User className="w-4 h-4 text-[#C9A84C]" />
          <span className="text-[#C9A84C] text-sm font-semibold tracking-wide uppercase"
            style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>{label}</span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map(f => (
          <div key={f.key}>
            <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">{f.label}</label>
            <div className="relative">
              <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B5FD4]/70 pointer-events-none" />
              <input type={f.type} value={data[f.key]} onChange={set(f.key)} placeholder={f.placeholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all [color-scheme:dark]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Child data form (Kinderhoroskop) ──────────────────────────────────────────

function ChildDataForm({ index, data, onChange }: { index: number; data: ChildData; onChange: (d: ChildData) => void }) {
  const set = (field: keyof ChildData) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...data, [field]: e.target.value });
  const fields = [
    { icon: Calendar, label: 'Geburtstag *',  key: 'birthday'     as keyof ChildData, type: 'date', placeholder: '' },
    { icon: Clock,    label: 'Geburtszeit',   key: 'birthtime'    as keyof ChildData, type: 'time', placeholder: '12:30' },
    { icon: MapPin,   label: 'Geburtsort *',  key: 'birthplace'   as keyof ChildData, type: 'text', placeholder: 'Berlin' },
    { icon: Globe,    label: 'Geburtsland *', key: 'birthcountry' as keyof ChildData, type: 'text', placeholder: 'Deutschland' },
  ];
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-6 h-6 rounded-full bg-[#7B5FD4]/20 border border-[#7B5FD4]/30 flex items-center justify-center text-xs font-bold text-[#7B5FD4] shrink-0">
          {index + 1}
        </span>
        <span className="text-[#C9A84C] text-sm font-semibold tracking-wide uppercase"
          style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>
          {index + 1}. Kind
        </span>
      </div>
      <div className="mb-4">
        <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">Vorname des Kindes *</label>
        <div className="relative">
          <Baby className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B5FD4]/70 pointer-events-none" />
          <input type="text" value={data.name} onChange={set('name')} placeholder="z. B. Anna"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map(f => (
          <div key={f.key}>
            <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">{f.label}</label>
            <div className="relative">
              <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B5FD4]/70 pointer-events-none" />
              <input type={f.type} value={data[f.key]} onChange={set(f.key)} placeholder={f.placeholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all [color-scheme:dark]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Redirect loading screen ───────────────────────────────────────────────────

function RedirectScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-[#1B1040] flex flex-col items-center justify-center px-6"
    >
      <StarField noConnect />
      <div className="relative z-10 text-center">
        {/* Pulsing orb */}
        <div className="relative w-24 h-24 mx-auto mb-8">
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-[#C9A84C]"
          />
          <div className="absolute inset-3 rounded-full bg-[#C9A84C]/20 border border-[#C9A84C]/40 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-[#C9A84C]" />
          </div>
        </div>

        <h2 className="text-2xl text-[#F0E6C8] mb-3"
          style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>
          Sie werden weitergeleitet …
        </h2>
        <p className="text-[#F0E6C8]/45 text-sm max-w-xs mx-auto leading-relaxed">
          Du wirst jetzt sicher zu unserem Zahlungsanbieter Mollie weitergeleitet, um die Zahlung abzuschließen.
        </p>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mt-8">
          {[0, 1, 2].map(i => (
            <motion.div key={i}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
              className="w-2 h-2 rounded-full bg-[#C9A84C]"
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Checkout() {
  const { items, offerCount, totalPrice, removeFromCart, updateQuantity, spinReward, applySpin } = useCart();
  const [wheelOpen, setWheelOpen] = useState(false);

  // Birth data
  const [birthData, setBirthData]     = useState<Record<number, BirthData>>({});
  const [partnerData, setPartnerData] = useState<Record<number, BirthData>>({});
  const getItem    = (id: number) => birthData[id]   ?? emptyBirthData();
  const getPartner = (id: number) => partnerData[id] ?? emptyBirthData();
  const setItem    = (id: number, d: BirthData) => setBirthData(p   => ({ ...p, [id]: d }));
  const setPartner = (id: number, d: BirthData) => setPartnerData(p => ({ ...p, [id]: d }));

  // Kinderhoroskop: one child per quantity + a family-status selection
  const [childrenData, setChildrenData] = useState<Record<number, ChildData[]>>({});
  const [familyStatus, setFamilyStatus] = useState<Record<number, string>>({});
  const getChildren = (id: number, qty: number): ChildData[] =>
    Array.from({ length: qty }, (_, i) => childrenData[id]?.[i] ?? emptyChild());
  const setChild = (id: number, index: number, qty: number, d: ChildData) =>
    setChildrenData(prev => {
      const arr = Array.from({ length: qty }, (_, i) => prev[id]?.[i] ?? emptyChild());
      arr[index] = d;
      return { ...prev, [id]: arr };
    });

  const birthComplete = items.every(item => {
    if (isMembership(item.id)) return true; // Mitgliedschaft braucht keine Geburtsdaten
    if (isKinder(item.id)) {
      if (!familyStatus[item.id]) return false;
      return getChildren(item.id, item.quantity).every(c => c.name && c.birthday && c.birthplace && c.birthcountry);
    }
    const d = getItem(item.id);
    const base = d.birthday && d.birthplace && d.birthcountry;
    if (isPartnerProduct(item.name)) {
      const p = getPartner(item.id);
      return base && p.birthday && p.birthplace && p.birthcountry;
    }
    return base;
  });

  const hasMembership = items.some(item => isMembership(item.id));
  const onlyMembership = items.length > 0 && items.every(item => isMembership(item.id));

  // Contact
  const [email, setEmail] = useState('');
  const emailValid = email.includes('@') && email.includes('.');

  // Billing address – required for every order so each invoice is complete.
  const [address, setAddress] = useState<BillingAddress>(emptyBillingAddress);
  const setAddr = (field: keyof BillingAddress) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAddress(a => ({ ...a, [field]: e.target.value }));
  const addressValid = parseBillingAddress(address) !== null;
  const [phone, setPhone] = useState('');
  const phoneValid = phone.replace(/\D/g, '').length >= 6;

  // Discount — validated server-side against the DB (never trust a client price)
  const [discountInput, setDiscountInput]   = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{ code: string; label: string; finalAmount: number } | null>(null);
  const [discountError, setDiscountError]   = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);
  const applyDiscount = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed || discountLoading) return;
    setDiscountLoading(true);
    setDiscountError('');
    try {
      const res = await fetch('/api/validate-voucher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed, items: items.map(i => ({ id: i.id, quantity: i.quantity })) }),
      });
      const data = await res.json();
      if (data.valid) {
        const label = data.type === 'percent'
          ? `${data.value}% Rabatt`
          : `${Number(data.value).toFixed(2).replace('.', ',')} € Rabatt`;
        setAppliedDiscount({ code: data.code, label, finalAmount: data.finalAmount });
      } else {
        setDiscountError(data.error ?? 'Ungültiger Rabattcode');
      }
    } catch {
      setDiscountError('Prüfung fehlgeschlagen. Bitte nochmal versuchen.');
    } finally {
      setDiscountLoading(false);
    }
  };
  const finalPrice = appliedDiscount ? appliedDiscount.finalAmount : totalPrice;

  // Auto-apply the cosmic-wheel bonus once, if the customer won one.
  const autoApplied = useRef(false);
  useEffect(() => {
    if (spinReward?.code && !appliedDiscount && !autoApplied.current && items.length > 0) {
      autoApplied.current = true;
      applyDiscount(spinReward.code);
    }
  }, [spinReward, appliedDiscount, items.length]);

  // Payment state
  const [redirecting, setRedirecting] = useState(false);
  const [payError, setPayError]       = useState('');

  const canPay = birthComplete && emailValid && phoneValid && addressValid;

  const handlePay = async () => {
    if (!canPay || redirecting) return;
    setRedirecting(true);
    setPayError('');
    try {
      // Build birth data payload per item (membership has none)
      const birthDataItems = items
        .filter(item => !isMembership(item.id))
        .map(item => {
          if (isKinder(item.id)) {
            return {
              itemId: item.id,
              itemName: item.name,
              familyStatus: familyStatus[item.id] ?? '',
              children: getChildren(item.id, item.quantity),
            };
          }
          return {
            itemId: item.id,
            itemName: item.name,
            person1: getItem(item.id),
            ...(isPartnerProduct(item.name) ? { person2: getPartner(item.id) } : {}),
          };
        });

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map(i => ({ id: i.id, quantity: i.quantity })),
          discountCode: appliedDiscount?.code ?? null,
          customerEmail: email,
          customerPhone: phone,
          billingAddress: address,
          birthDataItems,
          skoolMembership: hasMembership,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Fehler beim Erstellen der Zahlung');
      // The cart is only cleared once the success page has confirmed the
      // payment – a cancelled payment must not lose the customer's cart.
      try { localStorage.setItem('astroversity_pending_payment', data.paymentId); } catch { /* private mode */ }
      window.location.href = data.checkoutUrl;
    } catch (err: any) {
      setPayError(err.message ?? 'Verbindungsfehler. Bitte versuch es nochmal.');
      setRedirecting(false);
    }
  };

  // ── Empty cart ──
  if (items.length === 0 && !redirecting) {
    return (
      <div className="min-h-screen bg-[#1B1040] flex items-center justify-center px-6">
        <StarField noConnect />
        <div className="relative z-10 text-center">
          <div className="text-[#C9A84C]/30 text-6xl mb-6">✦</div>
          <h2 className="text-2xl text-[#F0E6C8] mb-3">Dein Warenkorb ist leer</h2>
          <p className="text-[#F0E6C8]/50 mb-8">Füge Produkte hinzu, um fortzufahren.</p>
          <Link to="/angebote"><Button variant="gold">Zum Shop <ArrowRight className="w-4 h-4" /></Button></Link>
        </div>
      </div>
    );
  }

  // ── Redirect screen ──
  if (redirecting) return <RedirectScreen />;

  // ── Checkout form ──
  return (
    <div className="min-h-screen bg-[#1B1040]">
      <StarField noConnect />

      {wheelOpen && (
        <CosmicWheel
          items={items.map(i => ({ id: i.id, quantity: i.quantity }))}
          onWin={applySpin}
          onClose={() => setWheelOpen(false)}
        />
      )}

      <div className="relative z-10 max-w-2xl mx-auto px-6 pt-28 pb-24">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-center gap-6 mb-6">
            <Link to="/angebote" className="inline-flex items-center gap-2 text-[#F0E6C8]/40 hover:text-[#F0E6C8] text-sm transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Zurück zum Shop
            </Link>
            <div className="inline-flex items-center px-3 py-1 rounded-full border border-[#C9A84C]/30 text-[#C9A84C] text-sm tracking-widest uppercase"
              style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>
              Bestellung abschließen
            </div>
          </div>
          <h1 className="text-4xl text-[#F0E6C8]"
            style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>
            Deine Angaben
          </h1>
          <p className="text-[#F0E6C8]/50 mt-2 text-sm">
            {onlyMembership
              ? 'Wir benötigen nur deine E-Mail-Adresse für die Einladung. Die Zahlung erfolgt sicher über Mollie.'
              : 'Für deine Analyse benötigen wir deine Geburtsdaten. Die Zahlung erfolgt sicher über Mollie.'}
          </p>
        </motion.div>

        <div className="space-y-5">

          {/* Birth data per item */}
          {items.map(item => (
            <motion.div key={item.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <GlassCard className="rounded-xl p-6 border-white/8">
                {/* Product row */}
                <div className="flex items-start justify-between gap-4 mb-6 pb-5 border-b border-white/8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-white/5">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h3 className="text-[#F0E6C8] font-semibold text-sm">{item.name}</h3>
                      <div className="text-[#C9A84C] font-bold text-lg mt-0.5">
                        {formatEuro(lineTotal(item.id, item.quantity))}
                        {isKinder(item.id) && (
                          <span className="text-[#F0E6C8]/40 text-xs font-normal ml-1.5">
                            · {item.quantity} {item.quantity === 1 ? 'Kind' : 'Kinder'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => removeFromCart(item.id)}
                    className="p-2 hover:bg-white/8 rounded-lg transition-colors text-[#F0E6C8]/30 hover:text-red-400 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Membership: no birth data, just an info note */}
                {isMembership(item.id) ? (
                  <div className="flex items-start gap-3 rounded-lg bg-[#C9A84C]/8 border border-[#C9A84C]/20 p-4">
                    <Users className="w-4 h-4 text-[#C9A84C] shrink-0 mt-0.5" />
                    <p className="text-[#F0E6C8]/65 text-sm leading-relaxed">
                      Direkt nach der Zahlung erhältst du eine Einladung per E-Mail und kannst der Astroversity Academy auf Skool sofort beitreten. Für die Einladung brauchen wir nur deine E-Mail-Adresse.
                    </p>
                  </div>
                ) : isKinder(item.id) ? (
                  <div className="space-y-6">
                    {/* Familienstatus */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Users className="w-4 h-4 text-[#C9A84C]" />
                        <span className="text-[#C9A84C] text-sm font-semibold tracking-wide uppercase"
                          style={{ fontFamily: '"rl-limo-1", "rl-limo-2", sans-serif', fontWeight: 400 }}>
                          Eure Familiensituation *
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {FAMILY_STATUS_OPTIONS.map(opt => {
                          const active = familyStatus[item.id] === opt.value;
                          return (
                            <button key={opt.value} type="button"
                              onClick={() => setFamilyStatus(p => ({ ...p, [item.id]: opt.value }))}
                              className={`flex items-center justify-center gap-2 py-3 px-3 rounded-lg border text-sm font-medium transition-colors ${
                                active
                                  ? 'bg-[#C9A84C]/15 border-[#C9A84C]/50 text-[#C9A84C]'
                                  : 'bg-white/5 border-white/10 text-[#F0E6C8]/60 hover:bg-white/8'
                              }`}>
                              <opt.icon className="w-4 h-4 shrink-0" />
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Anzahl Kinder */}
                    <div>
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <span className="text-[#F0E6C8]/60 text-xs tracking-wide uppercase">Anzahl Kinder</span>
                        <div className="flex items-center gap-3">
                          <button type="button"
                            onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                            disabled={item.quantity <= 1}
                            className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#F0E6C8] transition-colors disabled:opacity-30"
                            aria-label="Weniger Kinder">
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-lg font-bold text-[#F0E6C8] w-6 text-center">{item.quantity}</span>
                          <button type="button"
                            onClick={() => updateQuantity(item.id, Math.min(10, item.quantity + 1))}
                            disabled={item.quantity >= 10}
                            className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 flex items-center justify-center text-[#F0E6C8] transition-colors disabled:opacity-30"
                            aria-label="Mehr Kinder">
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[#F0E6C8]/30 text-xs mt-2">
                        Je mehr Kinder, desto günstiger pro Analyse. Pro Kind brauchen wir die Geburtsdaten.
                      </p>
                    </div>

                    {/* Ein Formular je Kind */}
                    <div className="space-y-4">
                      {getChildren(item.id, item.quantity).map((child, idx) => (
                        <ChildDataForm
                          key={idx}
                          index={idx}
                          data={child}
                          onChange={d => setChild(item.id, idx, item.quantity, d)}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <BirthDataForm
                      label={isPartnerProduct(item.name) ? 'Deine Daten' : ''}
                      data={getItem(item.id)}
                      onChange={d => setItem(item.id, d)}
                    />
                    {isPartnerProduct(item.name) && (
                      <div className="mt-6 pt-6 border-t border-white/8">
                        <BirthDataForm
                          label="Daten deines Partners / deiner Partnerin"
                          data={getPartner(item.id)}
                          onChange={d => setPartner(item.id, d)}
                        />
                      </div>
                    )}
                  </>
                )}
              </GlassCard>
            </motion.div>
          ))}

          {/* Email */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <GlassCard className="rounded-xl p-6 border-white/8">
              <h2 className="text-[#F0E6C8] font-semibold text-base mb-5 flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C9A84C]" /> Deine Kontaktdaten
              </h2>
              <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">
                E-Mail <span className="text-[#C9A84C]">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B5FD4]/70 pointer-events-none" />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="deine@email.de"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all"
                />
              </div>
              <p className="text-[#F0E6C8]/30 text-xs mt-2">
                Für deine Auftragsbestätigung und Rechnung.
              </p>

              <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 mt-5 tracking-wide">
                Handynummer <span className="text-[#C9A84C]">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B5FD4]/70 pointer-events-none" />
                <input
                  type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                  placeholder="+49 170 1234567"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all"
                />
              </div>
              <p className="text-[#F0E6C8]/30 text-xs mt-2">
                Für Rückfragen &amp; Terminabsprache.
              </p>
            </GlassCard>
          </motion.div>

          {/* Billing address */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <GlassCard className="rounded-xl p-6 border-white/8">
              <h2 className="text-[#F0E6C8] font-semibold text-base mb-1 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C9A84C]" /> Rechnungsadresse
              </h2>
              <p className="text-[#F0E6C8]/30 text-xs mb-5">Erscheint auf deiner Rechnung.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {([
                  { key: 'firstName', label: 'Vorname', auto: 'given-name', span: '' },
                  { key: 'lastName', label: 'Nachname', auto: 'family-name', span: '' },
                  { key: 'street', label: 'Straße und Hausnummer', auto: 'street-address', span: 'sm:col-span-2' },
                  { key: 'zip', label: 'PLZ', auto: 'postal-code', span: '' },
                  { key: 'city', label: 'Ort', auto: 'address-level2', span: '' },
                ] as const).map(f => (
                  <div key={f.key} className={f.span}>
                    <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">
                      {f.label} <span className="text-[#C9A84C]">*</span>
                    </label>
                    <input
                      type="text" value={address[f.key]} onChange={setAddr(f.key)} autoComplete={f.auto}
                      inputMode={f.key === 'zip' ? 'numeric' : undefined}
                      className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 focus:bg-white/8 transition-all"
                    />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="block text-[#F0E6C8]/60 text-xs mb-1.5 tracking-wide">
                    Land <span className="text-[#C9A84C]">*</span>
                  </label>
                  <select
                    value={address.countryCode} onChange={setAddr('countryCode')} autoComplete="country"
                    className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm focus:outline-none focus:border-[#C9A84C]/50 [color-scheme:dark]"
                  >
                    {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              {address.countryCode === 'DE' && address.zip && !/^\d{5}$/.test(address.zip.trim()) && (
                <p className="text-red-400/80 text-xs mt-2">Bitte gib eine gültige Postleitzahl (5 Ziffern) ein.</p>
              )}
            </GlassCard>
          </motion.div>

          {/* Total + discount */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <GlassCard className="rounded-xl p-5 border-white/8">
              {/* Kosmisches Rad */}
              {spinReward ? (
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#7B5FD4]/12 border border-[#7B5FD4]/35 px-4 py-3">
                  <span className="text-[#C9A84C]">✦</span>
                  <p className="text-sm text-[#F0E6C8]/80">
                    {spinReward.type === 'call'
                      ? <>Dein <b className="text-[#C9A84C]">20-Min-Call mit Robert</b> ist gesichert — du bekommst den Terminlink per Mail.</>
                      : <>Dein <b className="text-[#C9A84C]">kosmischer Bonus</b> ist gesichert und wird auf deine Bestellung angewendet.</>}
                  </p>
                </div>
              ) : offerCount >= 2 ? (
                <button
                  onClick={() => setWheelOpen(true)}
                  className="mb-4 w-full flex items-center gap-3 rounded-lg border border-[#C9A84C]/45 bg-[#C9A84C]/10 hover:bg-[#C9A84C]/16 transition-colors px-4 py-3 text-left"
                >
                  <span className="text-xl">✦</span>
                  <span className="flex-1 text-sm text-[#F0E6C8]">
                    <b className="text-[#C9A84C]">Dein kosmisches Rad wartet.</b> Dreh und sichere dir bis zu 15&nbsp;% oder einen Call mit Robert.
                  </span>
                  <span className="text-xs font-bold text-[#1B1040] rounded-lg px-3 py-1.5 whitespace-nowrap"
                    style={{ background: 'linear-gradient(180deg,#E7CE86,#C9A84C)' }}>Drehen</span>
                </button>
              ) : (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-dashed border-[#C9A84C]/30 bg-[#C9A84C]/[0.05] px-4 py-3">
                  <span className="text-[#C9A84C]">✦</span>
                  <p className="text-sm text-[#F0E6C8]/70">Noch <b className="text-[#C9A84C]">1 Angebot</b> und du darfst am kosmischen Rad drehen.</p>
                </div>
              )}

              {/* Discount */}
              <div className="mb-4">
                <p className="text-[#F0E6C8]/50 text-xs mb-2">Rabattcode (optional)</p>
                {appliedDiscount ? (
                  <div className="flex items-center justify-between bg-[#C9A84C]/10 border border-[#C9A84C]/30 rounded-lg px-4 py-2.5">
                    <span className="text-[#C9A84C] text-sm font-semibold">{appliedDiscount.code} – {appliedDiscount.label}</span>
                    <button onClick={() => setAppliedDiscount(null)} className="text-[#F0E6C8]/30 hover:text-[#F0E6C8] text-xs ml-3 transition-colors">✕</button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input type="text" value={discountInput}
                        onChange={e => { setDiscountInput(e.target.value); setDiscountError(''); }}
                        onKeyDown={e => e.key === 'Enter' && applyDiscount(discountInput)}
                        placeholder="Code eingeben"
                        className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-[#F0E6C8] text-sm placeholder-[#F0E6C8]/25 focus:outline-none focus:border-[#C9A84C]/50 transition-all" />
                      <button onClick={() => applyDiscount(discountInput)}
                        disabled={discountLoading}
                        className="px-4 py-2 rounded-lg bg-[#C9A84C]/15 border border-[#C9A84C]/30 text-[#C9A84C] text-sm font-medium hover:bg-[#C9A84C]/25 transition-colors disabled:opacity-50">
                        {discountLoading ? 'Prüfe…' : 'Einlösen'}
                      </button>
                    </div>
                    {discountError && <p className="text-red-400/80 text-xs mt-1.5">{discountError}</p>}
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="pt-3 border-t border-white/8 flex items-center justify-between">
                <span className="text-[#F0E6C8]/60 text-sm">Gesamtbetrag</span>
                <div className="text-right">
                  {appliedDiscount && (
                    <div className="text-[#F0E6C8]/30 text-sm line-through">{totalPrice.toFixed(2).replace('.', ',')} €</div>
                  )}
                  <span className="text-[#C9A84C] font-bold text-2xl">{finalPrice.toFixed(2).replace('.', ',')} €</span>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Pay button */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="space-y-3">
            <button
              onClick={handlePay}
              disabled={!canPay}
              className="w-full py-4 rounded-xl bg-[#C9A84C] text-[#1B1040] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#C9A84C]/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              Jetzt zahlen – {finalPrice.toFixed(2).replace('.', ',')} €
              <ArrowRight className="w-4 h-4" />
            </button>

            {!canPay && (
              <p className="text-[#F0E6C8]/30 text-xs text-center">
                {[
                  !birthComplete && 'Geburtsdaten ausfüllen',
                  !emailValid && 'E-Mail-Adresse eingeben',
                  !phoneValid && 'Handynummer eingeben',
                  !addressValid && 'Name & Rechnungsadresse ausfüllen',
                ].filter(Boolean).join(' · ')}
              </p>
            )}
            {payError && <p className="text-red-400/80 text-xs text-center">{payError}</p>}

            <div className="flex items-center justify-center gap-2">
              <Lock className="w-3 h-3 text-[#F0E6C8]/25" />
              <span className="text-[#F0E6C8]/25 text-xs">SSL-verschlüsselt · Zahlung über Mollie</span>
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
