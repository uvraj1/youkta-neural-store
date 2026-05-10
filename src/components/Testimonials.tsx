import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Star, MessageSquareQuote, ShieldCheck, Users } from "lucide-react";
import { db } from "../lib/firebase";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";

interface Review {
  id: string;
  userName: string;
  comment: string;
  rating: number;
  createdAt: any;
}

export default function Testimonials() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "site_reviews"), orderBy("createdAt", "desc"), limit(6));
    const unsub = onSnapshot(q, (snap) => {
      const revs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Review[];
      setReviews(revs);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading && reviews.length === 0) return null;

  return (
    <section id="transmissions" className="py-24 relative overflow-hidden bg-black">
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-neon-cyan/5 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-12 md:mb-16 gap-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 md:w-12 h-[1px] bg-neon-cyan" />
              <span className="font-mono text-[8px] md:text-[10px] text-neon-cyan uppercase tracking-[0.3em]">Recent Reviews</span>
            </div>
            <h2 className="font-display text-3xl md:text-5xl font-black tracking-tighter uppercase mb-4 md:mb-6 leading-tight">
              Verified <span className="text-neon-cyan italic">Customer</span> Feedback
            </h2>
            <p className="text-gray-500 font-light leading-relaxed text-sm md:text-base">
              What our global customers have to say about our products and services.
            </p>
          </div>
          
          <div className="flex gap-8 md:gap-12 border-l border-white/10 pl-6 md:pl-12">
            <div className="text-left md:text-center">
              <div className="font-display text-2xl md:text-3xl font-bold text-white mb-1">99.9%</div>
              <div className="font-mono text-[8px] md:text-[9px] text-gray-600 uppercase tracking-widest">Satisfaction</div>
            </div>
            <div className="text-left md:text-center">
              <div className="font-display text-2xl md:text-3xl font-bold text-neon-cyan mb-1">{reviews.length}+</div>
              <div className="font-mono text-[8px] md:text-[9px] text-gray-600 uppercase tracking-widest">User Reviews</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.length > 0 ? (
            reviews.map((review, idx) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="group relative p-6 md:p-8 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-neon-cyan/30 transition-all duration-500 overflow-hidden"
              >
                {/* Decorative Quote Icon */}
                <MessageSquareQuote className="absolute -right-4 -top-4 w-24 h-24 text-white/[0.02] -rotate-12 group-hover:text-neon-cyan/[0.03] transition-colors" />
                
                <div className="flex items-center gap-1 mb-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star 
                      key={i} 
                      size={12} 
                      className={i < review.rating ? "text-neon-cyan" : "text-white/10"} 
                      fill={i < review.rating ? "currentColor" : "none"} 
                    />
                  ))}
                </div>

                <p className="text-gray-300 font-light leading-relaxed mb-8 relative z-10 italic">
                  "{review.comment}"
                </p>

                <div className="flex items-center justify-between border-t border-white/5 pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-neon-cyan/20 to-transparent border border-white/10 flex items-center justify-center font-mono text-[10px] text-neon-cyan">
                      {review.userName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display text-sm font-bold text-white tracking-tight">{review.userName}</span>
                      <span className="font-mono text-[9px] text-gray-600 uppercase tracking-widest">Customer {idx + 100}</span>
                    </div>
                  </div>
                  <ShieldCheck size={16} className="text-neon-cyan/40" />
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full py-20 text-center border border-dashed border-white/5 rounded-3xl">
              <Users size={32} className="mx-auto text-white/5 mb-4" />
              <div className="font-mono text-xs text-gray-600 uppercase tracking-widest">Waiting for more reviews...</div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
