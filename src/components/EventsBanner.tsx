import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Megaphone, Zap, Sparkles, X } from 'lucide-react';
import { EventOffer } from './AdminPanel';

export default function EventsBanner() {
  const [activeEvents, setActiveEvents] = useState<EventOffer[]>([]);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'events'), where('isActive', '==', true));
    const unsub = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventOffer));
      setActiveEvents(items);
    });
    return () => unsub();
  }, []);

  if (!isVisible || activeEvents.length === 0) return null;

  const event = activeEvents[0]; // Show the first active event

  const getBannerStyles = (color: string) => {
    switch (color) {
      case 'neon-purple': return 'bg-neon-purple/20 text-neon-purple border-neon-purple/30';
      case 'neon-green': return 'bg-neon-green/20 text-neon-green border-neon-green/30';
      case 'red-500': return 'bg-red-500/20 text-red-500 border-red-500/30';
      case 'amber-500': return 'bg-amber-500/20 text-amber-500 border-amber-500/30';
      default: return 'bg-neon-cyan/20 text-neon-cyan border-neon-cyan/30';
    }
  };

  const getIconStyles = (color: string) => {
    switch (color) {
      case 'neon-purple': return 'text-neon-purple';
      case 'neon-green': return 'text-neon-green';
      case 'red-500': return 'text-red-500';
      case 'amber-500': return 'text-amber-500';
      default: return 'text-neon-cyan';
    }
  };

  return (
    <motion.div 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`fixed top-20 left-0 right-0 z-40 px-4 md:px-8 py-2 border-b backdrop-blur-md ${getBannerStyles(event.bannerColor)}`}
    >
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden flex-grow">
          <div className={`p-1 rounded-full bg-white/10 shrink-0 ${getIconStyles(event.bannerColor)} animate-pulse`}>
            <Megaphone size={14} />
          </div>
          
          <div className="flex-grow overflow-hidden relative">
            <motion.div 
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="flex items-center gap-10 md:gap-20 whitespace-nowrap w-max"
            >
              <div className="flex items-center gap-10 md:gap-20">
                <span className="font-mono text-[10px] md:text-xs font-bold tracking-widest uppercase">
                  [ANNOUNCEMENT]: {event.title} — {event.message}
                </span>
                <span className="hidden md:inline font-mono text-[8px] opacity-40 uppercase tracking-[0.2em]">
                  Discount: {event.discountPercentage}% OFF
                </span>
              </div>
              <div className="flex items-center gap-10 md:gap-20">
                <span className="font-mono text-[10px] md:text-xs font-bold tracking-widest uppercase">
                  [ANNOUNCEMENT]: {event.title} — {event.message}
                </span>
                <span className="hidden md:inline font-mono text-[8px] opacity-40 uppercase tracking-[0.2em]">
                  Discount: {event.discountPercentage}% OFF
                </span>
              </div>
            </motion.div>
          </div>
        </div>

        <button 
          onClick={() => setIsVisible(false)}
          className="p-1 hover:bg-white/10 rounded transition-colors ml-4 shrink-0"
        >
          <X size={14} />
        </button>
      </div>

      {/* Decorative scanning line */}
      <div className={`absolute bottom-0 left-0 h-[1px] w-full bg-current opacity-30 animate-scan`} />
    </motion.div>
  );
}
