import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ChevronRight, ArrowDown } from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";

export default function Hero() {
  const [config, setConfig] = useState({
    heroTitle: "THE WORLD'S FIRST NEURAL STORE",
    heroSubtitle: "Get instant access to top-quality AI tools, modern websites, and powerful mobile apps.",
  });

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "configs", "main"), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setConfig({
          heroTitle: data.heroTitle || "THE WORLD'S FIRST NEURAL STORE",
          heroSubtitle: data.heroSubtitle || "Get instant access to top-quality AI tools, modern websites, and powerful mobile apps.",
        });
      }
    });
    return () => unsub();
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center pt-20 overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-neon-cyan/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-1/4 right-[10%] w-[300px] h-[300px] bg-neon-purple/20 rounded-full blur-[100px] pointer-events-none"></div>
      
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">

          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="font-display text-4xl sm:text-5xl md:text-8xl font-bold tracking-tighter mb-6 md:mb-8 leading-[1.1] md:leading-[0.9] uppercase"
          >
            {config.heroTitle.split(' ').slice(0, -2).join(' ')} <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple">
              {config.heroTitle.split(' ').slice(-2).join(' ')}
            </span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="text-gray-400 text-base md:text-xl max-w-2xl mx-auto mb-8 md:mb-12 font-light leading-relaxed"
          >
            {config.heroSubtitle}
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-6"
          >
            <motion.button 
              whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(0, 243, 255, 0.4)" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => document.getElementById("mainframe")?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto group relative px-8 md:px-12 py-4 md:py-5 bg-neon-cyan text-dark-bg font-bold overflow-hidden transition-all"
            >
              <span className="relative z-10 flex items-center justify-center gap-2 text-xs md:text-sm">
                VIEW OUR PRODUCTS <ChevronRight size={18} />
              </span>
              <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
            </motion.button>
          </motion.div>
        </div>
      </div>
      
      {/* Decorative lines */}
      <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
      <div className="scanline"></div>
    </section>
  );
}
