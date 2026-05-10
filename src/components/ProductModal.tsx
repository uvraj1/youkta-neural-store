import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ArrowRight, Globe, MessageSquare, Cpu, Tag, ExternalLink, Download, Brain, Mic, Smartphone, Monitor, ShoppingCart, Loader2, CheckCircle2, CreditCard, Wallet, Copy, Check, QrCode } from "lucide-react";
import { Product } from "../services/youbarajCore";
import { useCurrency } from "../context/CurrencyContext";
import { doc, getDoc, collection, query, where, onSnapshot, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { QRCodeSVG } from "qrcode.react";
import { EventOffer } from "./AdminPanel";

const ICONS = {
  Brain: Brain,
  Mic: Mic,
  Globe: Globe,
  Smartphone: Smartphone,
  Monitor: Monitor,
  Cpu: Cpu,
};

interface ProductModalProps {
  product: Product;
  onClose: () => void;
  contactWhatsApp?: string;
  contactEmail?: string;
  onPurchaseComplete?: () => void;
}

export default function ProductModal({ product, onClose, contactWhatsApp, contactEmail, onPurchaseComplete }: ProductModalProps) {
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({ upiId: '', paypalEmail: '' });
  const [sellerConfig, setSellerConfig] = useState<{ upiId?: string, paypalEmail?: string } | null>(null);
  const [activeDiscount, setActiveDiscount] = useState(0);
  const { formatPrice, currency } = useCurrency();
  const Icon = ICONS[product.icon as keyof typeof ICONS] || Cpu;

  useEffect(() => {
    const fetchConfig = async () => {
      const snap = await getDoc(doc(db, "configs", "main"));
      if (snap.exists()) {
        const data = snap.data();
        setPaymentConfig({ 
          upiId: data.upiId || '', 
          paypalEmail: data.paypalEmail || '' 
        });
      }
    };
    fetchConfig();

    const fetchSeller = async () => {
      if (product.sellerId && product.sellerId !== 'admin') {
        const snap = await getDoc(doc(db, "sellers", product.sellerId));
        if (snap.exists()) {
          const data = snap.data();
          setSellerConfig({
            upiId: data.upiId || '',
            paypalEmail: data.paypalEmail || ''
          });
        }
      }
    };
    fetchSeller();

    const q = query(collection(db, "events"), where("isActive", "==", true));
    const unsub = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventOffer));
      if (items.length > 0) {
        setActiveDiscount(items[0].discountPercentage);
      } else {
        setActiveDiscount(0);
      }
    });
    return () => unsub();
  }, []);

  const getDiscountedPriceValue = (priceStr: string) => {
    const num = parseFloat(priceStr.replace(/[^0-9.]/g, '')) || 0;
    if (activeDiscount === 0) return num;
    return num * (1 - activeDiscount / 100);
  };

  const getFormattedPrice = (priceStr: string) => {
    const discounted = getDiscountedPriceValue(priceStr);
    const suffix = priceStr.replace(/[0-9.]/g, '').trim();
    return `${discounted.toFixed(2)} ${suffix}`;
  };

  const handleContact = () => {
    const displayPrice = formatPrice(getFormattedPrice(product.price));
    if (contactWhatsApp) {
      window.open(`https://wa.me/${contactWhatsApp.replace(/[^0-9]/g, '')}?text=HI: I am interested in "${product.title}" (${displayPrice}).`, '_blank');
    } else if (contactEmail) {
      window.location.href = `mailto:${contactEmail}?subject=HI: ${product.title}&body=I am interested in this product: ${product.title} for ${displayPrice}`;
    }
  };

  const handlePurchaseClick = () => {
    setShowPayment(true);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const confirmPayment = async () => {
    setIsPurchasing(true);
    // Simulate transaction verification
    try {
      // In a real app, you'd verify the transaction here.
      // For now, we simulate success and update the salesCount.
      const productRef = doc(db, "products", product.id);
      await updateDoc(productRef, {
        salesCount: (product.salesCount || 0) + 1,
        lastSaleAt: serverTimestamp()
      });

      // Also create a sale record for monitoring
      await addDoc(collection(db, "sales"), {
        productId: product.id,
        productTitle: product.title,
        sellerId: product.sellerId || "admin",
        price: getDiscountedPriceValue(product.price),
        currency: currency,
        status: 'PENDING VERIFICATION', // Added status for admin to manage
        timestamp: serverTimestamp(),
        discountApplied: activeDiscount
      });

      setTimeout(() => {
        setIsPurchasing(false);
        setHasPurchased(true);
        setShowPayment(false);
        if (onPurchaseComplete) onPurchaseComplete();
      }, 1000);
    } catch (error) {
      console.error("Payment Confirmation Error:", error);
      setIsPurchasing(false);
      alert("PAYMENT VERIFICATION FAILED. PLEASE TRY AGAIN.");
    }
  };

  const getDirectDownloadUrl = (url: string) => {
    if (url.includes('drive.google.com')) {
      const fileIdMatch = url.match(/\/d\/([^/]+)/);
      if (fileIdMatch && fileIdMatch[1]) {
        return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
      }
    }
    return url;
  };

  const handleDownload = () => {
    if (product.downloadUrl) {
      const directUrl = getDirectDownloadUrl(product.downloadUrl);
      const link = document.createElement('a');
      link.href = directUrl;
      link.setAttribute('download', product.title);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      alert("FILE NOT FOUND: Contact support for help.");
    }
  };

  const isFree = () => {
    const discounted = getDiscountedPriceValue(product.price);
    return discounted === 0 || product.price.toLowerCase().includes('free');
  };

  const displayPrice = formatPrice(product.price);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-dark-bg/80 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className={`relative w-full ${showPayment ? 'max-w-2xl' : 'max-w-5xl'} mx-auto max-h-[95vh] md:max-h-[90vh] bg-dark-bg border border-white/10 rounded-2xl md:rounded-[2.5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col md:flex-row transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 md:top-8 md:right-8 z-50 p-2.5 bg-black/60 hover:bg-white/10 border border-white/10 rounded-full text-white/60 hover:text-neon-cyan transition-all backdrop-blur-2xl group"
        >
          <X size={20} className="group-hover:rotate-90 transition-transform duration-300" />
        </button>

        {/* Image Section */}
        <div className={`${showPayment ? 'hidden lg:flex' : 'flex'} w-full md:w-1/2 h-56 sm:h-72 md:h-auto relative overflow-hidden bg-white/5 border-b md:border-b-0 md:border-r border-white/5 shrink-0 ${showPayment ? 'lg:w-[35%]' : 'md:w-1/2'}`}>
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.title}
              className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-1000"
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/10">
              <Cpu size={80} className="mb-4" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em]">No Preview Image</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-dark-bg via-dark-bg/40 to-transparent"></div>
          
          <div className="absolute bottom-6 left-6 right-6 md:bottom-12 md:left-12 md:right-12">
            <div className="flex items-center gap-3 mb-4">
              <span className="px-4 py-1.5 rounded-full bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan font-mono text-[10px] uppercase tracking-[0.2em]">
                {product.category.replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-white tracking-tight leading-[1.1] glow-cyan">
              {product.title}
            </h2>
          </div>
        </div>

        {/* Content Section */}
        <div className={`${showPayment ? 'w-full lg:w-[65%]' : 'w-full md:w-1/2'} flex-grow overflow-hidden h-[70vh] md:h-auto flex flex-col bg-black/40`}>
          <AnimatePresence mode="wait">
            {!showPayment ? (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="h-full flex flex-col p-6 md:p-12 lg:p-16 font-sans overflow-y-auto custom-scrollbar"
              >
                <div className="flex-grow">
                  <div className="flex items-start justify-between mb-10 md:mb-14">
                  <div>
                      <div className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.3em] mb-2">CURRENT VALUATION</div>
                      <div className="flex flex-col">
                        {activeDiscount > 0 && (
                          <div className="text-xs font-mono text-white/20 line-through mb-1">
                            {formatPrice(product.price)}
                          </div>
                        )}
                        <div className="text-3xl md:text-5xl font-display font-bold text-neon-cyan tracking-tighter">
                          {formatPrice(getFormattedPrice(product.price))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8 mb-10">
                    <div>
                      <div className="text-[10px] font-mono text-neon-cyan/50 uppercase tracking-[0.3em] mb-4 flex items-center gap-3">
                        <span className="w-8 h-[1px] bg-neon-cyan/30"></span>
                        Decoded Specification
                      </div>
                      <p className="text-gray-400 text-base md:text-xl leading-relaxed font-light">
                        {product.desc}
                      </p>
                      {product.tags && product.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2.5 mt-6">
                            {product.tags.map(tag => (
                              <span key={tag} className="px-2 py-0.5 md:py-1 bg-white/5 border border-white/10 rounded font-mono text-[8px] md:text-[10px] text-white/40">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-neon-cyan/20 transition-all">
                        <div className="text-[9px] font-mono text-gray-500 uppercase mb-1">Architecture</div>
                        <div className="text-xs text-white/80 font-mono tracking-wider">Neural build</div>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-neon-cyan/20 transition-all">
                        <div className="text-[9px] font-mono text-gray-500 uppercase mb-1">Neural Node</div>
                        <div className="text-xs text-white/80 font-mono tracking-wider">Stable Feed</div>
                      </div>
                      <div className="p-4 bg-neon-cyan/5 rounded-2xl border border-neon-cyan/10 col-span-2 flex items-center justify-between group hover:bg-neon-cyan/10 transition-all">
                        <div>
                          <div className="text-[9px] font-mono text-neon-cyan/60 uppercase mb-1 tracking-widest">Active Instances</div>
                          <div className="text-xl text-neon-cyan font-mono font-bold tracking-widest">{product.salesCount?.toLocaleString() || 0}</div>
                        </div>
                        <Brain className="text-neon-cyan/20 group-hover:text-neon-cyan/40 transition-colors" size={32} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5 flex flex-col gap-4">
                      {hasPurchased && (
                        <div className="flex items-center justify-center gap-2 md:gap-3 p-3 md:p-4 bg-neon-green/10 border border-neon-green/20 rounded-xl text-neon-green font-mono text-[8px] md:text-[10px] uppercase tracking-widest mb-2 text-center">
                           <CheckCircle2 size={14} md:size={16} /> Item Purchased
                        </div>
                      )}

                  {product.downloadable && (isFree() || hasPurchased) ? (
                    <button
                      onClick={handleDownload}
                      className="w-full flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 py-4 md:py-5 bg-neon-green text-dark-bg font-display font-bold text-xs md:text-sm hover:bg-white transition-all tracking-[0.2em] group active:scale-95 rounded-xl shadow-[0_10px_30px_rgba(0,255,100,0.2)]"
                    >
                      DOWNLOAD <Download size={16} md:size={18} className="animate-bounce" />
                    </button>
                  ) : (
                    <button
                      onClick={handlePurchaseClick}
                      className="w-full flex items-center justify-center gap-2 md:gap-4 px-4 md:px-8 py-4 md:py-5 bg-white text-dark-bg font-display font-bold text-xs md:text-sm hover:bg-neon-cyan transition-all tracking-[0.2em] group active:scale-95 rounded-xl shadow-[0_10px_30px_rgba(255,255,255,0.1)]"
                    >
                      PURCHASE <ShoppingCart size={16} md:size={18} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  )}
                  
                  {product.demoUrl && (
                    <button
                      onClick={() => window.open(product.demoUrl, '_blank')}
                      className="w-full flex items-center justify-center gap-2 md:gap-3 px-4 md:px-6 py-3 md:py-4 bg-transparent border border-white/10 text-white/60 font-display font-bold text-[10px] md:text-xs hover:border-neon-cyan hover:text-neon-cyan transition-all tracking-[0.2em] rounded-xl"
                    >
                      <Globe size={14} md:size={16} /> SEE DEMO
                    </button>
                  )}

                  <button
                    onClick={handleContact}
                    className="w-full flex items-center justify-center gap-2 md:gap-3 px-4 md:px-6 py-3 md:py-4 bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan font-display font-bold text-[10px] md:text-xs hover:bg-neon-cyan hover:text-dark-bg transition-all tracking-[0.2em] rounded-xl"
                  >
                    <MessageSquare size={14} md:size={16} /> CONTACT US
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="payment"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col p-5 md:p-10 lg:p-12"
              >
                <div className="flex-grow flex flex-col overflow-hidden">
                  <button 
                    onClick={() => setShowPayment(false)}
                    className="w-fit mb-6 md:mb-8 font-mono text-[10px] text-gray-400 hover:text-neon-cyan flex items-center gap-3 uppercase tracking-[0.3em] transition-colors group"
                  >
                    <ArrowRight size={14} className="rotate-180 group-hover:-translate-x-1 transition-transform" /> 
                    <span className="hidden sm:inline">Return to Product Specification</span>
                    <span className="sm:hidden">Go Back</span>
                  </button>

                  <div className="mb-6 md:mb-10">
                    <h3 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold mb-2 tracking-tight">SECURE SETTLEMENT</h3>
                    <p className="text-gray-500 text-xs md:text-sm font-light leading-relaxed max-w-sm lg:max-w-md">Initialize secure transaction to authorization hub. Scan QR or utilize the gateway address below.</p>
                  </div>

                  <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 -mr-2 space-y-6 md:space-y-8 py-2">
                    {currency === 'INR' ? (
                      <div className="p-5 md:p-8 bg-white/5 border border-[#FFB800]/20 rounded-[1.5rem] md:rounded-[2rem] relative group hover:border-[#FFB800]/40 transition-all">
                        <div className="flex items-center justify-between mb-6 md:mb-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#FFB800]/10 rounded-lg text-[#FFB800]">
                              <Wallet size={18} md:size={20} />
                            </div>
                            <span className="font-mono text-[10px] md:text-xs text-[#FFB800] uppercase tracking-[0.2em] font-bold">UPI GATEWAY</span>
                          </div>
                          <div className="px-2 py-0.5 md:px-3 md:py-1 bg-[#FFB800]/10 rounded-full text-[#FFB800] font-mono text-[8px] md:text-[9px] uppercase tracking-widest border border-[#FFB800]/20">ACTIVE</div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-6 md:gap-10">
                          {paymentConfig.upiId && (
                            <div className="shrink-0 bg-white p-3 md:p-4 rounded-2xl md:rounded-3xl shadow-[0_15px_40px_rgba(255,184,0,0.2)] hover:scale-105 transition-transform duration-500">
                              <QRCodeSVG 
                                value={`upi://pay?pa=${paymentConfig.upiId}&pn=NeuralStore&am=${(getDiscountedPriceValue(product.price) * 83).toFixed(2)}&cu=INR`}
                                size={140}
                                md:size={180}
                                includeMargin={true}
                                className="w-32 h-32 md:w-44 md:h-44"
                              />
                            </div>
                          )}

                          <div className="flex-grow text-center sm:text-left w-full sm:w-auto">
                            <div className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-white mb-1 md:mb-2 tracking-tighter">
                              {formatPrice(getFormattedPrice(product.price))}
                            </div>
                            <div className="font-mono text-[8px] md:text-[10px] text-gray-500 uppercase tracking-[0.4em] mb-4 md:mb-8">VALUATION AMOUNT</div>
                            
                            {paymentConfig.upiId && (
                              <div className="p-3 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/5 flex items-center justify-between group/id overflow-hidden">
                                <div className="text-left overflow-hidden">
                                  <div className="text-[8px] font-mono text-gray-600 uppercase mb-0.5 tracking-widest">GATEWAY ADDRESS</div>
                                  <div className="text-[10px] md:text-sm font-mono text-white tracking-widest truncate max-w-[150px] md:max-w-none">{paymentConfig.upiId}</div>
                                </div>
                                <button 
                                  onClick={() => handleCopy(paymentConfig.upiId)}
                                  className="p-2 md:p-3 bg-white/5 hover:bg-neon-cyan/20 rounded-lg md:rounded-xl transition-all text-gray-400 hover:text-neon-cyan shrink-0 ml-2"
                                >
                                  {copied ? <Check size={16} md:size={18} /> : <Copy size={16} md:size={18} />}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-5 md:p-8 bg-white/5 border border-[#0070BA]/20 rounded-[1.5rem] md:rounded-[2rem] relative group hover:border-[#0070BA]/40 transition-all">
                        <div className="flex items-center justify-between mb-6 md:mb-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#0070BA]/10 rounded-lg text-[#0070BA]">
                              <CreditCard size={18} md:size={20} />
                            </div>
                            <span className="font-mono text-[10px] md:text-xs text-[#0070BA] uppercase tracking-[0.2em] font-bold">PAYPAL NETWORK</span>
                          </div>
                          <div className="px-2 py-0.5 md:px-3 md:py-1 bg-[#0070BA]/10 rounded-full text-[#0070BA] font-mono text-[8px] md:text-[9px] uppercase tracking-widest border border-[#0070BA]/20">SECURE</div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-6 md:gap-10">
                          {paymentConfig.paypalEmail && (
                            <div className="shrink-0 bg-white p-3 md:p-4 rounded-2xl md:rounded-3xl shadow-[0_15px_40px_rgba(0,112,186,0.2)] hover:scale-105 transition-transform duration-500">
                              <QRCodeSVG 
                                value={`https://www.paypal.com/paypalme/${paymentConfig.paypalEmail.split('@')[0]}/${getDiscountedPriceValue(product.price).toFixed(2)}`}
                                size={140}
                                md:size={180}
                                includeMargin={true}
                                className="w-32 h-32 md:w-44 md:h-44"
                              />
                            </div>
                          )}

                          <div className="flex-grow text-center sm:text-left w-full sm:w-auto">
                            <div className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-white mb-1 md:mb-2 tracking-tighter">
                              {formatPrice(getFormattedPrice(product.price))}
                            </div>
                            <div className="font-mono text-[8px] md:text-[10px] text-gray-500 uppercase tracking-[0.4em] mb-4 md:mb-8">SETTLEMENT VALUE</div>
                            
                            {paymentConfig.paypalEmail && (
                              <div className="p-3 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/5 flex items-center justify-between group/id overflow-hidden">
                                <div className="text-left overflow-hidden">
                                  <div className="text-[8px] font-mono text-gray-600 uppercase mb-0.5 tracking-widest">NETWORK ID</div>
                                  <div className="text-[10px] md:text-sm font-mono text-white tracking-widest truncate max-w-[150px] md:max-w-none">{paymentConfig.paypalEmail}</div>
                                </div>
                                <button 
                                  onClick={() => handleCopy(paymentConfig.paypalEmail)}
                                  className="p-2 md:p-3 bg-white/5 hover:bg-neon-cyan/20 rounded-lg md:rounded-xl transition-all text-gray-400 hover:text-neon-cyan shrink-0 ml-2"
                                >
                                  {copied ? <Check size={16} md:size={18} /> : <Copy size={16} md:size={18} />}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="p-4 md:p-5 bg-neon-cyan/5 border border-neon-cyan/10 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] text-gray-400 flex items-start gap-4">
                      <div className="w-2 h-2 rounded-full bg-neon-cyan mt-1 shrink-0 animate-pulse shadow-[0_0_10px_rgba(0,255,255,0.5)]" />
                      <div className="leading-relaxed">
                        <span className="text-neon-cyan font-bold uppercase tracking-widest text-[10px] block mb-1">Authorization Protocol:</span>
                        Signal delivery requires manual verification by network admins. After finalizing the transaction, execute <span className="text-white font-mono">FINALIZE VERIFICATION</span> to notify the support bridge.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 md:pt-8 mt-4 border-t border-white/5">
                  <button
                    onClick={confirmPayment}
                    disabled={isPurchasing}
                    className="w-full flex items-center justify-center gap-3 md:gap-4 px-6 md:px-10 py-4 md:py-6 bg-neon-green text-dark-bg font-display font-bold text-xs md:text-sm hover:translate-y-[-2px] hover:shadow-[0_15px_40px_rgba(0,255,100,0.2)] transition-all tracking-[0.3em] active:scale-95 rounded-xl md:rounded-2xl disabled:opacity-50 disabled:translate-y-0"
                  >
                    {isPurchasing ? (
                      <>
                        <Loader2 size={20} md:size={24} className="animate-spin" /> SYNCHRONIZING...
                      </>
                    ) : (
                      <>
                        FINALIZE VERIFICATION <Check size={20} md:size={24} />
                      </>
                    )}
                  </button>
                </div>
              </motion.div>

            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
