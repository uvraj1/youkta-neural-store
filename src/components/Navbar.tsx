import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingCart, Globe, Smartphone, Monitor, BrainCircuit, Terminal, Coins, Search, Cpu } from "lucide-react";
import { doc, onSnapshot, collection, query, where, getDocs } from "firebase/firestore";
import { db, auth } from "../lib/firebase";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
import { useCurrency } from "../context/CurrencyContext";
import SellerPanel from "./SellerPanel";
import SellerAuthModal from "./SellerAuthModal";

interface Seller {
  id: string;
  name: string;
  email: string;
  secretCode: string;
}

interface NavbarProps {
  contactWhatsApp?: string;
}

export default function Navbar({ contactWhatsApp }: NavbarProps) {
  const [siteName, setSiteName] = useState("NEURAL STORE");
  const { currency, setCurrency } = useCurrency();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showSellerPanel, setShowSellerPanel] = useState(false);
  const [showSellerAuth, setShowSellerAuth] = useState(false);
  const [activeSeller, setActiveSeller] = useState<Seller | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "configs", "main"), 
      (snap) => {
        if (snap.exists()) {
          setSiteName(snap.data().siteName || "NEURAL STORE");
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, "configs/main")
    );
    return () => unsub();
  }, []);

  const handleConnect = () => {
    if (contactWhatsApp) {
      window.open(`https://wa.me/${contactWhatsApp.replace(/[^0-9]/g, '')}?text=HI: I am interested in building a custom product.`, '_blank');
    } else {
      alert("NOTICE: No WhatsApp number found in Settings.");
    }
  };

  const navItems = [
    { label: "SHOP", id: "synthesis" },
    { label: "PRODUCTS", id: "mainframe" },
    { label: "REVIEWS", id: "archives" },
    { label: "CONTACT", id: "footer" },
    { label: "SELLER", action: () => setShowSellerAuth(true) }
  ];

  return (
    <>
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="fixed top-0 left-0 right-0 z-[60] h-20 flex items-center justify-between px-4 md:px-8 backdrop-blur-md border-b border-white/10 bg-dark-bg/50"
      >
        <div 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 md:gap-3 group cursor-pointer"
        >
          <div className="relative">
            {/* Inner Glow Aura */}
            <div className="absolute inset-0 bg-neon-cyan/40 blur-xl group-hover:bg-neon-green/40 transition-colors duration-700" />
            
            {/* Main Logo Container */}
            <div className="relative w-9 h-9 md:w-11 md:h-11 bg-dark-bg border border-neon-cyan/50 rounded-lg flex items-center justify-center overflow-hidden transition-all duration-500 group-hover:border-neon-green/50 group-hover:scale-110 shadow-[0_0_20px_rgba(0,243,255,0.2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/20 to-transparent" />
              
              {/* Spinning Background Circuit Effect */}
              <div className="absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity">
                <div className="absolute inset-x-0 top-1/2 h-[1px] bg-neon-cyan animate-pulse" />
                <div className="absolute inset-y-0 left-1/2 w-[1px] bg-neon-cyan animate-pulse" />
              </div>

              <ShoppingCart className="text-neon-cyan relative z-10 group-hover:text-neon-green transition-colors duration-500" size={18} />
              
              {/* Corner Accents */}
              <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-neon-cyan" />
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-neon-cyan" />
            </div>
          </div>
          
          <div className="flex flex-col -gap-1">
            <span className="font-display text-sm md:text-xl font-black tracking-tighter glow-cyan uppercase group-hover:text-neon-green transition-colors duration-500">
              {siteName.split(' ')[0]}<span className="text-neon-cyan group-hover:text-neon-green"> </span>{siteName.split(' ')[1] || 'STORE'}
            </span>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-8 font-mono text-xs tracking-wider">
          {navItems.map((item) => (
            <button 
              key={item.label} 
              onClick={() => {
                if ('action' in item && item.action) {
                  item.action();
                } else if ('id' in item && item.id) {
                  const el = document.getElementById(item.id);
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="hover:text-neon-cyan transition-colors relative group uppercase"
            >
              {item.label}
              <span className="absolute -bottom-1 left-0 w-0 h-[1px] bg-neon-cyan group-hover:w-full transition-all duration-300"></span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 md:gap-6">
          <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-0.5 md:p-1">
            <button
              onClick={() => setCurrency('USD')}
              className={`px-2 md:px-3 py-1 md:py-1.5 rounded-md text-[8px] md:text-[10px] font-mono transition-all ${
                currency === 'USD' 
                  ? 'bg-neon-cyan text-dark-bg shadow-[0_0_10px_rgba(0,243,255,0.3)]' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              USD
            </button>
            <button
              onClick={() => setCurrency('INR')}
              className={`px-2 md:px-3 py-1 md:py-1.5 rounded-md text-[8px] md:text-[10px] font-mono transition-all ${
                currency === 'INR' 
                  ? 'bg-neon-cyan text-dark-bg shadow-[0_0_10px_rgba(0,243,255,0.3)]' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              INR
            </button>
          </div>

          <motion.button 
            whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(0, 243, 255, 0.4)" }}
            whileTap={{ scale: 0.95 }}
            onClick={handleConnect}
            className="hidden sm:flex items-center gap-2 font-mono text-[10px] md:text-xs px-3 md:px-5 py-2 md:py-2.5 border border-neon-cyan text-neon-cyan hover:bg-neon-cyan hover:text-dark-bg transition-all duration-300 active:scale-95 whitespace-nowrap"
          >
            <Globe size={14} className="hidden md:block" />
            CONTACT US
          </motion.button>

          {/* Hamburger Toggle */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-neon-cyan"
          >
            <div className="w-6 h-5 flex flex-col justify-between items-end group">
              <span className={`h-[2px] bg-neon-cyan transition-all duration-300 ${isMobileMenuOpen ? 'w-6 translate-y-2 -rotate-45' : 'w-6'}`} />
              <span className={`h-[2px] bg-neon-cyan transition-all duration-300 ${isMobileMenuOpen ? 'opacity-0' : 'w-4 group-hover:w-6'}`} />
              <span className={`h-[2px] bg-neon-cyan transition-all duration-300 ${isMobileMenuOpen ? 'w-6 -translate-y-2 rotate-45' : 'w-5 group-hover:w-6'}`} />
            </div>
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu Backdrop */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 z-[55] bg-dark-bg/80 backdrop-blur-xl lg:hidden"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={e => e.stopPropagation()}
              className="absolute right-0 top-0 bottom-0 w-4/5 max-w-xs bg-dark-bg border-l border-white/10 p-8 pt-24"
            >
              <div className="flex flex-col gap-6">
                {navItems.map((item) => (
                  <button 
                    key={item.label} 
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      if ('action' in item && item.action) {
                        item.action();
                      } else if ('id' in item && item.id) {
                        const el = document.getElementById(item.id);
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="text-left font-mono text-sm tracking-widest text-white/60 hover:text-neon-cyan transition-colors uppercase py-2 border-b border-white/5"
                  >
                    {item.label}
                  </button>
                ))}
                
                <button
                  onClick={() => {
                    handleConnect();
                    setIsMobileMenuOpen(false);
                  }}
                  className="mt-4 flex items-center justify-center gap-2 font-mono text-xs px-6 py-4 border border-neon-cyan text-neon-cyan bg-neon-cyan/5 hover:bg-neon-cyan hover:text-dark-bg transition-all duration-300"
                >
                  <Globe size={16} />
                  WHATSAPP CONNECT
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showSellerAuth && (
          <SellerAuthModal 
            onClose={() => setShowSellerAuth(false)} 
            onLoginSuccess={(seller) => {
              setActiveSeller(seller);
              setShowSellerPanel(true);
            }} 
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showSellerPanel && activeSeller && (
          <SellerPanel seller={activeSeller} onClose={() => setShowSellerPanel(false)} />
        )}
      </AnimatePresence>
    </>

  );
}
