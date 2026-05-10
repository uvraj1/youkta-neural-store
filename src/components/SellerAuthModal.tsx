import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, UserPlus, Key, Copy, Check, Loader2, Mail, User } from 'lucide-react';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo.error;
}

interface SellerAuthModalProps {
  onClose: () => void;
  onLoginSuccess: (seller: any) => void;
}

export default function SellerAuthModal({ onClose, onLoginSuccess }: SellerAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Form states
  const [loginCode, setLoginCode] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCode.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const q = query(collection(db, "sellers"), where("secretCode", "==", loginCode.trim().toUpperCase()));
      const snap = await getDocs(q);
      if (snap.empty) {
        setError("INVALID SECRET CODE. ACCESS DENIED.");
      } else {
        const sellerData = { id: snap.docs[0].id, ...snap.docs[0].data() };
        onLoginSuccess(sellerData);
        onClose();
      }
    } catch (err) {
      setError(handleFirestoreError(err, OperationType.GET, "sellers"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // 1. Generate unique code
      const secretCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      
      // 2. Save to Firestore
      const newSeller = {
        name: regName,
        email: regEmail,
        secretCode,
        isActive: true,
        createdAt: serverTimestamp(),
      };
      
      await addDoc(collection(db, 'sellers'), newSeller);
      setSuccessCode(secretCode);
    } catch (err) {
      setError(handleFirestoreError(err, OperationType.CREATE, "sellers"));
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (successCode) {
      navigator.clipboard.writeText(successCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-dark-bg/90 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        className="w-full max-w-md glass-card p-8 border border-white/10 relative"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute right-4 top-4 text-gray-500 hover:text-white"><X size={24} /></button>

        {!successCode ? (
          <>
            <div className="flex gap-4 mb-8">
              <button 
                onClick={() => setMode('login')}
                className={`flex-1 py-2 font-mono text-xs tracking-widest border-b-2 transition-all ${mode === 'login' ? 'border-neon-cyan text-neon-cyan bg-neon-cyan/5' : 'border-transparent text-gray-500'}`}
              >
                LOGIN
              </button>
              <button 
                onClick={() => setMode('register')}
                className={`flex-1 py-2 font-mono text-xs tracking-widest border-b-2 transition-all ${mode === 'register' ? 'border-neon-cyan text-neon-cyan bg-neon-cyan/5' : 'border-transparent text-gray-500'}`}
              >
                REGISTER
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold mb-6 glow-cyan">
              {mode === 'login' ? 'ACCESS DASHBOARD' : 'BECOME A SELLER'}
            </h2>

            <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="text" placeholder="FULL NAME" required
                      value={regName} onChange={e => setRegName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 p-4 pl-12 rounded-xl font-mono text-sm focus:border-neon-cyan/50"
                    />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="email" placeholder="EMAIL ADDRESS" required
                      value={regEmail} onChange={e => setRegEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 p-4 pl-12 rounded-xl font-mono text-sm focus:border-neon-cyan/50"
                    />
                  </div>
                </>
              )}

              {mode === 'login' && (
                <div className="relative">
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input 
                    type="text" placeholder="ENTER SECRET CODE" required
                    value={loginCode} onChange={e => setLoginCode(e.target.value.toUpperCase())}
                    className="w-full bg-white/5 border border-white/10 p-4 pl-12 rounded-xl font-mono text-sm focus:border-neon-cyan/50"
                  />
                </div>
              )}

              {error && <div className="text-red-500 font-mono text-[10px] bg-red-500/10 p-3 rounded">{error}</div>}

              <button 
                type="submit" disabled={loading}
                className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : (mode === 'login' ? <Key size={18} /> : <UserPlus size={18} />)}
                {mode === 'login' ? 'INITIALIZE ACCESS' : 'CREATE ACCOUNT'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="w-16 h-16 bg-neon-green/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="text-neon-green" size={32} />
            </div>
            <h2 className="font-display text-2xl font-bold mb-2">ACCOUNT CREATED</h2>
            <p className="text-gray-400 text-sm mb-8">Save this code securely. It is your ONLY key to access the dashboard.</p>
            
            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl flex items-center justify-between mb-8 group cursor-pointer" onClick={copyCode}>
              <div className="text-left">
                <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block mb-1">Your Secret Code</span>
                <span className="font-mono text-2xl font-bold tracking-[0.2em] text-neon-cyan">{successCode}</span>
              </div>
              <div className="p-3 bg-white/5 rounded-xl text-gray-400 group-hover:text-white transition-colors">
                {copied ? <Check size={20} className="text-neon-green" /> : <Copy size={20} />}
              </div>
            </div>

            <button 
              onClick={() => {
                setLoginCode(successCode);
                setMode('login');
                setSuccessCode(null);
              }}
              className="w-full border border-neon-cyan text-neon-cyan font-bold py-4 rounded-xl hover:bg-neon-cyan/10 transition-all"
            >
              PROCEED TO LOGIN
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
