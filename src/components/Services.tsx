/**
 * @project Neural Store IT
 * @creator Youbaraj
 * @developer Youbaraj
 */
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Brain, Mic, Globe, Smartphone, Monitor, Download, ArrowRight, ShoppingCart, Tag, Search, Filter, Cpu, MessageSquare, ArrowUpDown, SortAsc, SortDesc } from "lucide-react";
import { collection, onSnapshot, query, orderBy, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Category, Product } from "../services/youbarajCore";
import { useCurrency } from "../context/CurrencyContext";
import AdminPanel, { EventOffer } from "./AdminPanel";
import ProductModal from "./ProductModal";

const ICONS = {
  Brain: Brain,
  Mic: Mic,
  Globe: Globe,
  Smartphone: Smartphone,
  Monitor: Monitor,
  Cpu: Cpu,
};

interface ServicesProps {
  contactWhatsApp?: string;
  contactEmail?: string;
}

export default function Services({ contactWhatsApp, contactEmail }: ServicesProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("ALL");
  const [showAdmin, setShowAdmin] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [events, setEvents] = useState<EventOffer[]>([]);
  const [sortOrder, setSortOrder] = useState<'NONE' | 'ASC' | 'DESC'>('NONE');
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const q = query(collection(db, "products"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(items);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "events"), where("isActive", "==", true));
    const unsub = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventOffer));
      setEvents(items);
    });
    return () => unsub();
  }, []);

  const activeEvent = events[0];
  const activeDiscount = activeEvent ? activeEvent.discountPercentage : 0;

  const getDiscountedPriceValue = (priceStr: string) => {
    const num = parseFloat(priceStr.replace(/[^0-9.]/g, '')) || 0;
    if (activeDiscount === 0) return num;
    return num * (1 - activeDiscount / 100);
  };

  const getFormattedPrice = (priceStr: string) => {
    const discounted = getDiscountedPriceValue(priceStr);
    const suffix = priceStr.replace(/[0-9.]/g, '').trim();
    return `${discounted} ${suffix}`;
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (val === "Uvraj@321") {
      setShowAdmin(true);
      setSearchTerm(""); // Reset search bar after trigger
    }
  };

  const filteredServices = products
    .filter(s => {
      const matchesSearch = s.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           s.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           s.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = activeCategory === "ALL" || (s.category && s.category.toString().toUpperCase().trim() === activeCategory);
      const matchesTags = activeTags.length === 0 || activeTags.every(tag => s.tags?.includes(tag));
      return matchesSearch && matchesCategory && matchesTags;
    })
    .sort((a, b) => {
      if (sortOrder === 'NONE') return 0;
      
      const priceA = parseFloat(a.price.replace(/[^0-9.]/g, '')) || 0;
      const priceB = parseFloat(b.price.replace(/[^0-9.]/g, '')) || 0;
      
      return sortOrder === 'ASC' ? priceA - priceB : priceB - priceA;
    });

  const toggleSort = () => {
    setSortOrder(prev => {
      if (prev === 'NONE') return 'ASC';
      if (prev === 'ASC') return 'DESC';
      return 'NONE';
    });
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

  const handleDownload = (e: React.MouseEvent, url: string | undefined, title: string) => {
    e.stopPropagation();
    if (!url) {
      alert("FILE NOT FOUND: Contact support for help.");
      return;
    }
    const directUrl = getDirectDownloadUrl(url);
    const link = document.createElement('a');
    link.href = directUrl;
    link.setAttribute('download', title);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isFree = (priceStr: string) => {
    const discounted = getDiscountedPriceValue(priceStr);
    return discounted === 0 || priceStr.toLowerCase().includes('free');
  };

  const [purchasedProducts, setPurchasedProducts] = useState<string[]>([]);

  const handlePurchaseComplete = (productId: string) => {
    setPurchasedProducts(prev => [...prev, productId]);
  };

  const allTags = Array.from(new Set(products.flatMap(p => p.tags || []))) as string[];

  const toggleTag = (tag: string) => {
    setActiveTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  return (
    <section id="mainframe" className="py-24 bg-black/50">
      <AnimatePresence>
        {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
      </AnimatePresence>

      <div className="container mx-auto px-6">
        <div className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="font-mono text-xs tracking-widest text-neon-cyan uppercase">Store Catalog</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-2 tracking-tighter">READY-MADE PRODUCTS</h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-gray-500">
            <span className="flex items-center gap-1 text-neon-cyan">
              <Tag size={12} /> SAFE SHOPPING
            </span>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 md:mb-12 flex flex-col lg:flex-row gap-4 md:gap-6 items-stretch lg:items-center">
          <div className="relative w-full lg:max-w-md group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-neon-cyan transition-colors" size={18} />
            <input 
              type="text"
              placeholder="SEARCH FOR PRODUCTS..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full bg-white/5 border border-white/10 rounded-full py-3 md:py-4 pl-12 pr-6 font-mono text-xs md:text-sm focus:outline-none focus:border-neon-cyan/50 focus:bg-white/10 transition-all"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="flex items-center gap-3 overflow-x-auto pb-2 sm:pb-0 no-scrollbar mask-fade-right">
              <button 
                onClick={() => {
                  setActiveCategory("ALL");
                  setSearchTerm("");
                  setActiveTags([]);
                  setSortOrder('NONE');
                }}
                className="flex flex-shrink-0 items-center gap-2 mr-2 text-white/40 font-mono text-[10px] md:text-xs uppercase hover:text-red-500 transition-colors group"
              >
                <Filter size={14} className="group-hover:rotate-180 transition-transform duration-500" /> 
                <span className="hidden sm:inline">FILTER</span>
              </button>
              {["ALL", "AI ASSISTANT", "WEBSITE", "APPLICATION", "MOBILE APP"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat.replace(' ', '_') as Category)}
                  className={`px-3 md:px-4 py-1.5 md:py-2 rounded-full font-mono text-[9px] md:text-[10px] tracking-widest transition-all border whitespace-nowrap flex-shrink-0 ${
                    activeCategory === cat.replace(' ', '_') 
                      ? "bg-neon-cyan text-dark-bg border-neon-cyan shadow-[0_0_15px_rgba(0,243,255,0.3)]" 
                      : "bg-transparent text-white/60 border-white/10 hover:border-white/30"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="h-6 w-[1px] bg-white/10 mx-2 hidden lg:block"></div>

            <button
              onClick={toggleSort}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded-full font-mono text-[9px] md:text-[10px] tracking-widest transition-all border ${
                sortOrder !== 'NONE'
                  ? "bg-neon-purple/20 text-neon-purple border-neon-purple/50 shadow-[0_0_15px_rgba(180,0,255,0.1)]"
                  : "bg-transparent text-white/60 border-white/10 hover:border-white/30"
              }`}
            >
              {sortOrder === 'NONE' && <ArrowUpDown size={12} md:size={14} />}
              {sortOrder === 'ASC' && <SortAsc size={12} md:size={14} />}
              {sortOrder === 'DESC' && <SortDesc size={12} md:size={14} />}
              SORT: {sortOrder === 'NONE' ? 'PRC' : sortOrder}
            </button>
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="mb-8 md:mb-12 flex items-center overflow-x-auto pb-2 no-scrollbar">
            <div className="flex items-center gap-2 px-2 text-white/40 font-mono text-[9px] md:text-[10px] uppercase flex-shrink-0">
              <Tag size={12} /> TAGS:
            </div>
            <div className="flex flex-wrap gap-2 min-w-0">
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-2 md:px-3 py-1 rounded border font-mono text-[9px] md:text-[10px] transition-all whitespace-nowrap ${
                    activeTags.includes(tag)
                      ? "bg-neon-green/20 text-neon-green border-neon-green/50"
                      : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
            {activeTags.length > 0 && (
              <button 
                onClick={() => setActiveTags([])}
                className="text-[9px] md:text-[10px] font-mono text-red-500 hover:underline ml-3 flex-shrink-0"
              >
                CLEAR
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          <AnimatePresence mode="popLayout">
            {filteredServices.map((service, idx) => (
              <motion.div
                key={service.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
                onClick={() => setSelectedProduct(service)}
                className="glass-card p-8 group hover:bg-white/5 transition-all duration-500 cursor-pointer h-full flex flex-col relative overflow-hidden"
              >
                {service.imageUrl && (
                  <div className="absolute top-0 left-0 w-full h-40 overflow-hidden -z-10 opacity-30 group-hover:opacity-70 transition-all duration-500">
                    <motion.img 
                      src={service.imageUrl} 
                      alt={service.title} 
                      initial={{ scale: 1.2, filter: "grayscale(100%)" }}
                      whileHover={{ 
                        scale: 1, 
                        filter: "grayscale(0%) brightness(1.2)",
                        transition: { duration: 0.8, ease: "easeOut" }
                      }}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-dark-bg via-transparent to-transparent"></div>
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                      <motion.div 
                        initial={{ top: "-10%" }}
                        animate={{ top: "110%" }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        className="absolute left-0 w-full h-[2px] bg-neon-cyan/40 shadow-[0_0_15px_rgba(0,243,255,0.7)]"
                      />
                      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                <div className="flex justify-between items-start mb-6">
                  <div className="text-right w-full">
                    <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-1">PRICE</div>
                    <div className="flex flex-col items-end">
                      {activeDiscount > 0 && (
                        <div className="text-[10px] font-mono text-white/30 line-through mb-1">
                          {formatPrice(service.price)}
                        </div>
                      )}
                      <div className="text-xl font-display font-bold text-neon-cyan">
                        {formatPrice(getFormattedPrice(service.price))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <h3 className="font-display text-xl font-bold mb-4 tracking-tight">{service.title}</h3>
                
                {service.tags && service.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {service.tags.map(tag => (
                      <span 
                        key={tag}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTag(tag);
                        }}
                        className="px-2 py-0.5 bg-white/5 border border-white/10 rounded font-mono text-[9px] text-white/40 hover:text-neon-cyan hover:border-neon-cyan/50 transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-gray-400 text-sm font-light mb-8 flex-grow leading-relaxed">
                  {service.desc}
                </p>

                <div className="flex flex-col gap-4 mt-auto">
                  {service.demoUrl && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(service.demoUrl, '_blank');
                      }}
                      className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-display font-bold text-xs hover:bg-neon-cyan hover:text-dark-bg transition-all tracking-[0.2em] group/demo active:scale-95"
                    >
                      <Globe size={16} className="group-hover/demo:rotate-12 transition-transform" />
                      SEE LIVE DEMO
                    </button>
                  )}
                  
                  {service.downloadable && (isFree(service.price) || purchasedProducts.includes(service.id)) && (
                    <button 
                      onClick={(e) => handleDownload(e, service.downloadUrl, service.title)}
                      className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-neon-green/10 border border-neon-green/30 text-neon-green font-display font-bold text-xs hover:bg-neon-green hover:text-dark-bg transition-all tracking-[0.2em] group/download active:scale-95"
                    >
                      <Download size={16} className="group-hover/download:translate-y-0.5 transition-transform" />
                      DOWNLOAD FILE
                    </button>
                  )}

                  {(!isFree(service.price) && !purchasedProducts.includes(service.id)) && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(service);
                      }}
                      className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white/10 border border-white/20 text-white font-display font-bold text-xs hover:bg-white hover:text-dark-bg transition-all tracking-[0.2em] active:scale-95"
                    >
                      <ShoppingCart size={16} />
                      PURCHASE NOW
                    </button>
                  )}

                  
                  <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-2">
                    <span className="text-[10px] font-mono text-gray-600">{service.salesCount?.toLocaleString() || 0}</span>
                    <div className="flex items-center gap-1 text-[10px] font-mono text-neon-purple opacity-0 group-hover:opacity-100 transition-opacity">
                      AVAILABLE NOW <ArrowRight size={10} />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredServices.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl"
          >
            <div className="text-white/20 font-display text-2xl uppercase tracking-[0.2em] mb-2">No Products Found</div>
            <p className="text-white/10 font-mono text-sm underline cursor-pointer" onClick={() => {setSearchTerm(""); setActiveCategory("ALL"); setActiveTags([]);}}>CLEAR SEARCH</p>
          </motion.div>
        )}

        <AnimatePresence>
          {selectedProduct && (
            <ProductModal 
              product={selectedProduct}
              onClose={() => setSelectedProduct(null)}
              contactWhatsApp={contactWhatsApp}
              contactEmail={contactEmail}
              onPurchaseComplete={() => handlePurchaseComplete(selectedProduct.id)}
            />
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
