import React, { useState, useEffect, useRef } from 'react';
import { db, storage, auth } from '../lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, setDoc, query, where, onSnapshot, updateDoc } from 'firebase/firestore';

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
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Product } from '../services/youbarajCore';
import { useCurrency } from '../context/CurrencyContext';
import { X, Plus, Trash2, Cpu, Smartphone, Globe, Mic, Brain, Pencil, Image as ImageIcon, Loader2, Monitor, Download, Settings, TrendingUp, Box, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ICONS = {
  Brain: Brain,
  Mic: Mic,
  Globe: Globe,
  Smartphone: Smartphone,
  Monitor: Monitor,
  Cpu: Cpu,
};

interface Seller {
  id: string;
  name: string;
  email: string;
  secretCode: string;
  upiId?: string;
  paypalEmail?: string;
}

export default function SellerPanel({ seller, onClose }: { seller: Seller, onClose: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'SETTINGS' | 'SALES'>('PRODUCTS');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadInputRef = useRef<HTMLInputElement>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    title: '',
    desc: '',
    price: '',
    category: 'AI_ASSISTANT',
    icon: 'Cpu',
    color: 'neon-cyan',
    downloadable: true,
    demoUrl: '',
    imageUrl: '',
    downloadUrl: '',
    salesCount: 0,
    tags: [],
    sellerId: seller.id
  });
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'products'), where('sellerId', '==', seller.id));
    const unsub = onSnapshot(q, 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
        setProducts(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'products')
    );

    const salesQ = query(collection(db, 'sales'), where('sellerId', '==', seller.id));
    const unsubSales = onSnapshot(salesQ, 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setSales(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'sales')
    );

    return () => {
      unsub();
      unsubSales();
    };
  }, [seller.id]);

  const [paymentSettings, setPaymentSettings] = useState({
    upiId: seller.upiId || '',
    paypalEmail: seller.paypalEmail || ''
  });

  const handleUpdatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const sellerRef = doc(db, 'sellers', seller.id);
      await updateDoc(sellerRef, {
        ...paymentSettings,
        updatedAt: serverTimestamp()
      });
      notifySuccess("PAYMENT PROTOCOLS UPDATED");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'sellers');
    }
  };

  const notifySuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError("INVALID FILE TYPE: Only image assets are accepted.");
        return;
      }
      setError(null);
      setUploading(true);
      setUploadProgress(0);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      try {
        const downloadURL = await uploadFile(file, 'images');
        setNewProduct(prev => ({ ...prev, imageUrl: downloadURL }));
      } catch (err: any) {
        setError(err.message);
        setImagePreview(null);
      } finally {
        setUploading(false);
      }
    }
  };

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const storageRef = ref(storage, `${folder}/${fileName}`);
    const uploadTask = uploadBytesResumable(storageRef, file);
    return new Promise((resolve, reject) => {
      uploadTask.on('state_changed', 
        (snapshot) => setUploadProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
        (err) => reject(err),
        async () => resolve(await getDownloadURL(uploadTask.snapshot.ref))
      );
    });
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setError(null);
    try {
      const productData = { ...newProduct, sellerId: seller.id };
      if (editingId) {
        await setDoc(doc(db, 'products', editingId), { ...productData, updatedAt: serverTimestamp() }, { merge: true });
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'products'), { ...productData, createdAt: serverTimestamp() });
      }
      setNewProduct({
        title: '', desc: '', price: '', category: 'AI_ASSISTANT', icon: 'Cpu', color: 'neon-cyan',
        downloadable: true, demoUrl: '', imageUrl: '', downloadUrl: '', salesCount: 0, tags: [], sellerId: seller.id
      });
      setTagInput('');
      setImagePreview(null);
      notifySuccess(editingId ? "MODULE RECONFIGURED" : "CORE INJECTED");
    } catch (error: any) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'products');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setImagePreview(product.imageUrl || null);
    setNewProduct({ ...product });
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (window.confirm("Terminate module connection?")) {
      setDeletingId(id);
      setError(null);
      try {
        await deleteDoc(doc(db, 'products', id));
        notifySuccess("MODULE DELETED SUCCESSFULLY");
      } catch (error: any) {
        console.error(error);
        setError("DELETE FAILED: Check your authorization.");
      } finally {
        setDeletingId(null);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] bg-dark-bg/95 backdrop-blur-2xl p-4 md:p-8 overflow-y-auto"
    >
      <AnimatePresence>
        {successMessage && (
          <motion.div initial={{ y: -100, x: '-50%' }} animate={{ y: 0, x: '-50%' }} exit={{ y: -100, x: '-50%' }}
            className="fixed top-8 left-1/2 z-[110] px-8 py-4 bg-neon-green text-dark-bg font-mono font-bold text-sm rounded-xl shadow-[0_0_30px_rgba(0,255,100,0.4)]"
          >
             {successMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold glow-cyan">SELLER DASHBOARD</h2>
            <div className="flex gap-4 mt-2">
              <button onClick={() => setActiveTab('PRODUCTS')} className={`font-mono text-[10px] tracking-widest px-4 py-1 rounded-full border transition-all ${activeTab === 'PRODUCTS' ? 'bg-neon-cyan text-dark-bg border-neon-cyan' : 'text-gray-500 border-white/10 hover:border-white/20'}`}>PRODUCTS</button>
              <button onClick={() => setActiveTab('SALES')} className={`font-mono text-[10px] tracking-widest px-4 py-1 rounded-full border transition-all ${activeTab === 'SALES' ? 'bg-neon-cyan text-dark-bg border-neon-cyan' : 'text-gray-500 border-white/10 hover:border-white/20'}`}>SALES</button>
              <button onClick={() => setActiveTab('SETTINGS')} className={`font-mono text-[10px] tracking-widest px-4 py-1 rounded-full border transition-all ${activeTab === 'SETTINGS' ? 'bg-neon-cyan text-dark-bg border-neon-cyan' : 'text-gray-500 border-white/10 hover:border-white/20'}`}>PAYMENT</button>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={32} /></button>
        </div>

        {activeTab === 'PRODUCTS' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="glass-card p-8 border border-neon-cyan/20 h-fit">
            <h3 className="font-display text-xl mb-6">{editingId ? 'EDIT PRODUCT' : 'ADD NEW PRODUCT'}</h3>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <input type="text" placeholder="Title" value={newProduct.title} onChange={e => setNewProduct({...newProduct, title: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm" required />
              <textarea placeholder="Description" value={newProduct.desc} onChange={e => setNewProduct({...newProduct, desc: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm h-24" />
              <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="Price" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm" />
                <select value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value as any})} className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm">
                  <option value="AI_ASSISTANT">AI ASSISTANT</option>
                  <option value="WEBSITE">WEBSITE</option>
                  <option value="APPLICATION">APPLICATION</option>
                  <option value="MOBILE_APP">MOBILE APP</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">Product Tags</label>
                <input type="text" placeholder="Press Enter to add tags" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => {
                  if (e.key === 'Enter' && tagInput.trim()) {
                    e.preventDefault();
                    if (!newProduct.tags?.includes(tagInput.trim())) setNewProduct(prev => ({...prev, tags: [...(prev.tags || []), tagInput.trim()]}));
                    setTagInput('');
                  }
                }} className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div onClick={() => !uploading && fileInputRef.current?.click()} className="border-2 border-dashed border-white/10 p-4 rounded-lg flex flex-col items-center cursor-pointer hover:border-neon-cyan">
                  {uploading ? <Loader2 size={24} className="animate-spin" /> : <ImageIcon size={24} />}
                  <span className="text-[10px] font-mono mt-2">IMAGE</span>
                  <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                </div>
                <div onClick={() => !uploading && downloadInputRef.current?.click()} className="border-2 border-dashed border-white/10 p-4 rounded-lg flex flex-col items-center cursor-pointer hover:border-neon-cyan">
                  <Download size={24} />
                  <span className="text-[10px] font-mono mt-2">DOWNLOADABLE FILE</span>
                  <input type="file" ref={downloadInputRef} onChange={async (e) => {
                    if (e.target.files?.[0]) {
                      setUploading(true);
                      try {
                        const url = await uploadFile(e.target.files[0], 'files');
                        setNewProduct(prev => ({ ...prev, downloadUrl: url }));
                      } catch (err: any) { setError(err.message); }
                      finally { setUploading(false); }
                    }
                  }} className="hidden" />
                </div>
              </div>

              {error && <div className="text-red-500 font-mono text-[10px]">{error}</div>}
              <button type="submit" disabled={uploading} className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded hover:scale-105 transition-all">
                {editingId ? 'UPDATE PRODUCT' : 'ADD PRODUCT'}
              </button>
            </form>
          </div>

          <div>
            <h3 className="font-display text-xl mb-6">YOUR PRODUCTS</h3>
            <div className="space-y-4">
              {products.map(p => (
                <div key={p.id} className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                  <div>
                    <div className="font-bold">{p.title}</div>
                    <div className="text-xs text-neon-cyan font-mono">{formatPrice(p.price)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(p)} className="p-2 hover:bg-neon-cyan/20 rounded-full text-neon-cyan"><Pencil size={18} /></button>
                    <button 
                      onClick={() => handleDelete(p.id)} 
                      disabled={deletingId === p.id}
                      className="p-2 hover:bg-red-500/20 rounded-full text-red-500 disabled:opacity-50"
                    >
                      {deletingId === p.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            </div>
          </div>
        ) : activeTab === 'SALES' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-card p-6 border border-neon-cyan/20">
                <div className="text-gray-500 font-mono text-[10px] uppercase mb-1">Total Sales</div>
                <div className="text-3xl font-bold text-white">{sales.length}</div>
              </div>
              <div className="glass-card p-6 border border-neon-purple/20">
                <div className="text-gray-500 font-mono text-[10px] uppercase mb-1">Revenue</div>
                <div className="text-3xl font-bold text-neon-cyan">{formatPrice(sales.reduce((acc, s) => acc + (s.price || 0), 0))}</div>
              </div>
              <div className="glass-card p-6 border border-neon-green/20">
                <div className="text-gray-500 font-mono text-[10px] uppercase mb-1">Your Earnings (90%)</div>
                <div className="text-3xl font-bold text-neon-green">{formatPrice(sales.reduce((acc, s) => acc + (s.price || 0), 0) * 0.9)}</div>
              </div>
            </div>

            <div className="glass-card p-8 border border-white/10">
              <h3 className="font-display text-xl mb-6">TRANSACTION LEDGER</h3>
              <div className="space-y-4">
                {sales.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0)).map(sale => (
                  <div key={sale.id} className="flex justify-between items-center p-4 bg-white/5 border border-white/10 rounded-xl">
                    <div>
                      <div className="font-bold">{sale.productTitle}</div>
                      <div className="flex gap-2 items-center mt-1">
                        <div className={`text-[8px] font-mono px-2 py-0.5 rounded border ${sale.status === 'VERIFIED' ? 'bg-neon-green/10 border-neon-green text-neon-green' : 'bg-neon-purple/10 border-neon-purple text-neon-purple'}`}>
                          {sale.status === 'VERIFIED' ? 'PAYMENT RECEIVED' : 'VERIFICATION PENDING'}
                        </div>
                        <div className="text-[10px] text-gray-500 font-mono">
                          {sale.timestamp?.toDate ? sale.timestamp.toDate().toLocaleString() : 'PENDING'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-neon-cyan font-mono font-bold">+{formatPrice(sale.price)}</div>
                      <div className="text-[8px] text-gray-500 font-mono">EARNINGS (90%): {formatPrice(sale.price * 0.9)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            <div className="glass-card p-8 border border-neon-cyan/20">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-neon-cyan/10 rounded-xl text-neon-cyan">
                  <Settings size={24} />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold">PAYMENT CONFIGURATION</h3>
                  <p className="text-gray-500 font-mono text-xs">SET YOUR DIRECT RECEIVING CHANNELS</p>
                </div>
              </div>

              <form onSubmit={handleUpdatePayment} className="space-y-6">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">UPI ID (Google Pay, PhonePe, Paytm)</label>
                  <input 
                    type="text" 
                    placeholder="example@upi" 
                    value={paymentSettings.upiId} 
                    onChange={e => setPaymentSettings({...paymentSettings, upiId: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-xl font-mono text-sm focus:border-neon-cyan/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">PayPal Email</label>
                  <input 
                    type="email" 
                    placeholder="email@example.com" 
                    value={paymentSettings.paypalEmail} 
                    onChange={e => setPaymentSettings({...paymentSettings, paypalEmail: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-xl font-mono text-sm focus:border-neon-cyan/50"
                  />
                </div>

                <div className="p-4 bg-neon-purple/5 border border-neon-purple/20 rounded-xl">
                  <div className="flex gap-3">
                    <DollarSign className="text-neon-purple shrink-0" size={18} />
                    <p className="text-[10px] font-mono text-gray-400">
                      <span className="text-neon-purple font-bold">COMMISSION SYSTEM ACTIVE:</span> 10% of every sale is automatically routed to the platform treasury. You receive 90% direct to your configured account.
                    </p>
                  </div>
                </div>

                <button type="submit" className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded-xl hover:scale-[1.02] active:scale-95 transition-all">
                  SAVE PAYMENT PROTOCOLS
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
