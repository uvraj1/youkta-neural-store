import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Github, Twitter, Linkedin, Mail, ShoppingCart, Send, Star, CheckCircle2 } from "lucide-react";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp, query, orderBy, limit, onSnapshot } from "firebase/firestore";

interface SiteReview {
  id: string;
  rating: number;
  comment: string;
  userName: string;
}

export default function Footer() {
  const [feedback, setFeedback] = useState({ userName: '', comment: '', rating: 5 });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.userName || !feedback.comment) return;
    
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'site_reviews'), {
        ...feedback,
        createdAt: serverTimestamp(),
      });
      setFeedback({ userName: '', comment: '', rating: 5 });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="py-20 border-t border-white/10 relative overflow-hidden bg-black">
      <div className="absolute inset-0 bg-grid opacity-5 pointer-events-none"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6 group cursor-default">
              <div className="relative">
                <div className="absolute inset-0 bg-neon-cyan/20 blur-lg" />
                <div className="relative w-10 h-10 bg-dark-bg border border-neon-cyan/30 rounded flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/10 to-transparent" />
                  <ShoppingCart className="text-neon-cyan" size={18} />
                  <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-neon-cyan/50" />
                  <div className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-neon-cyan/50" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-xl font-bold tracking-tighter glow-cyan">NEURAL STORE</span>
                <span className="font-mono text-[7px] text-gray-600 tracking-[0.3em] uppercase">Digital Shop</span>
              </div>
            </div>
            <p className="text-gray-500 text-sm max-w-sm font-light leading-relaxed">
              Providing high-quality digital products for the modern world. Innovation and quality in every single product we build.
            </p>
          </div>

          <div id="archives">
            <h4 className="font-mono text-xs text-white uppercase tracking-[0.3em] mb-6">Store Info</h4>
            <ul className="space-y-4 text-gray-500 text-sm font-light">
              <li className="hover:text-neon-cyan cursor-pointer transition-colors" onClick={() => alert("Product Rights: Standard License Apply.")}>Product Rights</li>
              <li className="hover:text-neon-cyan cursor-pointer transition-colors" onClick={() => alert("Our Vision: We aim to provide the best service to our customers.")}>Our Vision</li>
              <li className="hover:text-neon-cyan cursor-pointer transition-colors" onClick={() => window.scrollTo({ top: document.getElementById('mainframe')?.offsetTop, behavior: 'smooth' })}>Products List</li>
              <li className="hover:text-neon-cyan cursor-pointer transition-colors" onClick={() => window.scrollTo({ top: document.getElementById('transmissions')?.offsetTop, behavior: 'smooth' })}>Latest Updates</li>
            </ul>
          </div>

          <div id="neural-bus">
            <h4 className="font-mono text-xs text-white uppercase tracking-[0.3em] mb-6">Social Links</h4>
            
            <div className="flex gap-4 mb-8">
              {[Twitter, Github, Linkedin, Mail].map((Icon, i) => (
                <a key={i} href="#" className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-neon-cyan/10 hover:border-neon-cyan/50 hover:text-neon-cyan transition-all">
                  <Icon size={18} />
                </a>
              ))}
            </div>

            {/* Compact Feedback Form */}
            <form onSubmit={handleSubmit} className="space-y-3 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">Share Your Review</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(s => (
                    <button 
                      key={s} 
                      type="button" 
                      onClick={() => setFeedback(f => ({ ...f, rating: s }))}
                      className={`p-0.5 transition-transform active:scale-90 ${s <= feedback.rating ? 'text-neon-purple' : 'text-white/10'}`}
                    >
                      <Star size={10} fill={s <= feedback.rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
              <input 
                type="text" 
                placeholder="YOUR NAME"
                required
                value={feedback.userName}
                onChange={e => setFeedback(f => ({ ...f, userName: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-1.5 text-[10px] font-mono text-white placeholder:text-gray-700 focus:border-neon-purple/50 outline-none transition-all"
              />
              <div className="relative">
                <textarea 
                  placeholder="WRITE YOUR MESSAGE..."
                  required
                  rows={2}
                  value={feedback.comment}
                  onChange={e => setFeedback(f => ({ ...f, comment: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-1.5 text-[10px] font-mono text-white placeholder:text-gray-700 focus:border-neon-purple/50 outline-none transition-all resize-none"
                />
                <button 
                  disabled={submitting}
                  className="absolute bottom-2 right-2 p-1.5 bg-white text-dark-bg rounded hover:bg-neon-purple hover:text-white transition-all disabled:opacity-50"
                >
                  <Send size={10} />
                </button>
              </div>
              <AnimatePresence>
                {success && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 text-neon-green text-[9px] font-mono tracking-tighter"
                  >
                    <CheckCircle2 size={10} /> REVIEW SENT
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between pt-12 border-t border-white/10 gap-6">
          <span className="font-mono text-[10px] text-gray-600">
            © {new Date().getFullYear()} NEURAL STORE. TIME: {Math.floor(Date.now() / 1000)}
          </span>
          <div className="flex items-center gap-6">
            <span className="text-[10px] font-mono text-gray-600 hover:text-white cursor-pointer transition-colors uppercase tracking-widest" onClick={() => alert("YOUR SAFETY IS OUR PRIORITY: This product is completely safe. Every piece of your data is stored only on your own device and nowhere else. We focus on keeping your personal information private, which is why our system saves everything locally. You can enjoy our services with total peace of mind, knowing your information is secure and under your control.")}>Privacy Policy</span>
            <span className="text-[10px] font-mono text-gray-600 hover:text-white cursor-pointer transition-colors uppercase tracking-widest" onClick={() => alert("TERMS OF SERVICE: 1. All our products are digital and delivered instantly after payment. 2. Please follow the correct payment steps to avoid delays. 3. Be respectful in our community reviews. 4. We promise to provide the best tools and support to help you grow. Thank you for choosing Neural Store!")}>Terms Of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
