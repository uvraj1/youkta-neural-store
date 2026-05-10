/**
 * @project Neural Store IT
 * @creator Youbaraj
 * @developer Youbaraj
 */
import React, { useState, useEffect, useRef } from 'react';
import { db, storage, auth } from '../lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, setDoc, query, onSnapshot, updateDoc } from 'firebase/firestore';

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
import { X, Plus, Trash2, Cpu, Smartphone, Globe, Mic, Brain, Settings, Layout, Pencil, Image as ImageIcon, Loader2, Monitor, Download, Calendar, Ticket, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface EventOffer {
  id: string;
  title: string;
  message: string;
  discountPercentage: number;
  isActive: boolean;
  bannerColor: string;
  startDate?: any;
  endDate?: any;
}

export interface Seller {
  id: string;
  name: string;
  email: string;
  secretCode: string;
  isActive: boolean;
  createdAt: any;
}

const ICONS = {
  Brain: Brain,
  Mic: Mic,
  Globe: Globe,
  Smartphone: Smartphone,
  Monitor: Monitor,
  Cpu: Cpu,
};

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [events, setEvents] = useState<EventOffer[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const { formatPrice } = useCurrency();
  const [tab, setTab] = useState<'PRODUCTS' | 'SETTINGS' | 'EVENTS' | 'SELLERS'>('PRODUCTS');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadInputRef = useRef<HTMLInputElement>(null);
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
    sellerId: 'admin',
  });
  const [tagInput, setTagInput] = useState('');

  const [newEvent, setNewEvent] = useState<Partial<EventOffer>>({
    title: '',
    message: '',
    discountPercentage: 10,
    isActive: true,
    bannerColor: 'neon-cyan',
  });

  const [newSeller, setNewSeller] = useState<Partial<Seller>>({
    name: '',
    email: '',
    secretCode: '',
    isActive: true,
  });

  const [monitoringSellerId, setMonitoringSellerId] = useState<string | null>(null);

  const [siteConfig, setSiteConfig] = useState({
    siteName: 'Youkta NEURAL STORE',
    heroTitle: 'THE WORLD\'S FIRST Youkta NEURAL STORE',
    heroSubtitle: 'Get instant access to top-quality AI tools, modern websites, and powerful mobile apps.',
    contactWhatsApp: '',
    contactEmail: '',
    upiId: '',
    paypalEmail: '',
  });

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
        setProducts(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'products')
    );

    const unsubEvents = onSnapshot(collection(db, 'events'), 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventOffer));
        setEvents(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'events')
    );

    const unsubSellers = onSnapshot(collection(db, 'sellers'), 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Seller));
        setSellers(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'sellers')
    );

    const unsubSales = onSnapshot(collection(db, 'sales'), 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setSales(items);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'sales')
    );

    const configDoc = doc(db, 'configs', 'main');
    const unsubConfig = onSnapshot(configDoc, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setSiteConfig({
            siteName: data.siteName || 'Youkta NEURAL STORE',
            heroTitle: data.heroTitle || 'THE WORLD\'S FIRST Youkta NEURAL STORE',
            heroSubtitle: data.heroSubtitle || 'Get instant access to top-quality AI tools, modern websites, and powerful mobile apps.',
            contactWhatsApp: data.contactWhatsApp || '',
            contactEmail: data.contactEmail || '',
            upiId: data.upiId || '',
            paypalEmail: data.paypalEmail || '',
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'configs/main')
    );

    return () => {
      unsubProducts();
      unsubEvents();
      unsubSellers();
      unsubSales();
      unsubConfig();
    };
  }, []);

  const handleVerifySale = async (saleId: string) => {
    try {
      await updateDoc(doc(db, 'sales', saleId), {
        status: 'VERIFIED',
        verifiedAt: serverTimestamp()
      });
      notifySuccess("SIGNAL VERIFIED & ACCOUNTED");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'sales');
    }
  };

  const notifySuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 1. Validate File Type
      if (!file.type.startsWith('image/')) {
        setError("INVALID FILE TYPE: Only image assets are accepted (JPG, PNG, WebP).");
        return;
      }

      // 2. Clear previous states
      setError(null);
      setUploading(true);
      setUploadProgress(0);

      // 3. Set Preview
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);

      // 4. Trigger Direct Upload
      try {
        const downloadURL = await uploadImage(file);
        setNewProduct(prev => ({ ...prev, imageUrl: downloadURL }));
        console.log("Direct upload complete:", downloadURL);
      } catch (err: any) {
        console.error("Direct upload failed:", err);
        setError(err.message || "UPLOAD PROCESS CRITICAL FAILURE");
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } finally {
        setUploading(false);
      }
    }
  };

  // Clean up blob URLs on unmount
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const compressImage = async (file: File): Promise<Blob> => {
    // If file is already small (<150KB), don't bother compressing
    if (file.size < 150 * 1024) {
      return file;
    }

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600; // Smaller resolution for faster upload
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
        }
        
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (blob) resolve(blob);
            else reject(new Error('CANVAS TO BLOB FAILED'));
          },
          'image/jpeg',
          0.5 // Lower quality for extreme speed
        );
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(new Error('IMAGE LOAD FAILED'));
      };
    });
  };

  const uploadImage = async (file: File): Promise<string> => {
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('FILE TOO LARGE: Maximum initial size is 20MB.');
    }

    let dataToUpload: Blob | File = file;
    
    // Attempt compression
    try {
      if (file.type.startsWith('image/')) {
        dataToUpload = await compressImage(file);
      }
    } catch (compressionErr) {
      console.warn("Compression failed, using original:", compressionErr);
      dataToUpload = file;
    }

    // Final sanity check for size after compression
    if (dataToUpload.size > 5 * 1024 * 1024) {
      throw new Error('PAYLOAD TOO LARGE: Final processed asset exceeds 5MB limit.');
    }

    const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const storageRef = ref(storage, `products/${fileName}`);
    
    return new Promise((resolve, reject) => {
      // Use uploadBytesResumable for better feedback and handling
      const uploadTask = uploadBytesResumable(storageRef, dataToUpload);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        }, 
        (err: any) => {
          console.error("Firebase Storage Error:", err);
          let message = `UPLOAD FAILED: ${err.code || 'UNKNOWN ERROR'}`;
          
          if (err.code === 'storage/unauthorized') {
            message = "ACCESS DENIED: Firebase Storage rules are blocking this connection. Ensure you are authorized.";
          } else if (err.code === 'storage/quota-exceeded') {
            message = "QUOTA EXCEEDED: Cloud storage space depleted.";
          } else if (err.code === 'storage/retry-limit-exceeded') {
            message = "NETWORK ERROR: Connection timed out. Please check your signal strength.";
          } else if (err.code === 'storage/canceled') {
            message = "UPLOAD ABORTED: Operation was cancelled.";
          }

          reject(new Error(message));
        }, 
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (urlErr: any) {
            reject(new Error(`URL SYNTHESIS FAILED: ${urlErr.message}`));
          }
        }
      );
    });
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    
    setError(null);
    try {
      const productData = {
        ...newProduct,
      };

      if (editingId) {
        await setDoc(doc(db, 'products', editingId), {
          ...productData,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp(),
        });
      }
      
      setNewProduct({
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
        sellerId: 'admin',
      });
      setTagInput('');
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (downloadInputRef.current) downloadInputRef.current.value = '';
      notifySuccess(editingId ? "MODULE RECONFIGURED SUCCESSFULLY" : "CORE INJECTED SUCCESSFULLY");
    } catch (error) {
      handleFirestoreError(error, editingId ? OperationType.UPDATE : OperationType.CREATE, 'products');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setImagePreview(product.imageUrl || null);
    setNewProduct({
      title: product.title,
      desc: product.desc,
      price: product.price,
      category: product.category,
      icon: product.icon,
      color: product.color,
      downloadable: product.downloadable,
      demoUrl: product.demoUrl || '',
      downloadUrl: product.downloadUrl || '',
      imageUrl: product.imageUrl || '',
      salesCount: product.salesCount || 0,
      tags: product.tags || [],
      sellerId: product.sellerId || 'admin',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setImagePreview(null);
    setNewProduct({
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
    });
  };

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'configs', 'main'), siteConfig, { merge: true });
      notifySuccess("MAINFRAME SYNCED SUCCESSFULLY");
    } catch (error) {
       handleFirestoreError(error, OperationType.WRITE, 'configs/main');
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [purging, setPurging] = useState(false);

  const handleSystemPurge = async () => {
    if (window.confirm("CRITICAL: Remove all modules except 'Lucifer Ai Voice Assistent'?")) {
      setPurging(true);
      try {
        const toDelete = products.filter(p => !p.title.toLowerCase().includes('lucifer'));
        let count = 0;
        for (const p of toDelete) {
          await deleteDoc(doc(db, 'products', p.id));
          count++;
        }
        notifySuccess(`PURGE COMPLETE: ${count} MODULES REMOVED`);
      } catch (error) {
        console.error(error);
        notifySuccess("PURGE ERROR DETECTED");
      } finally {
        setPurging(false);
      }
    }
  };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(`CRITICAL: Delete ${selectedIds.length} selected modules?`)) {
      setPurging(true);
      setError(null);
      try {
        let count = 0;
        for (const id of selectedIds) {
          await deleteDoc(doc(db, 'products', id));
          count++;
        }
        notifySuccess(`BULK DELETE COMPLETE: ${count} MODULES REMOVED`);
        setSelectedIds([]);
      } catch (error: any) {
        console.error(error);
        setError("BULK DELETE ENCOUNTERED ERRORS");
      } finally {
        setPurging(false);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Terminate module connection in ledger?")) {
      setDeletingId(id);
      setError(null);
      try {
        await deleteDoc(doc(db, 'products', id));
        notifySuccess("PRODUCT DELETED SUCCESSFULLY");
      } catch (error: any) {
        console.error(error);
        setError("DELETE FAILED: Ensure you have proper clearance.");
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEventId) {
        await setDoc(doc(db, 'events', editingEventId), {
          ...newEvent,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        setEditingEventId(null);
      } else {
        await addDoc(collection(db, 'events'), {
          ...newEvent,
          createdAt: serverTimestamp(),
        });
      }
      setNewEvent({
        title: '',
        message: '',
        discountPercentage: 10,
        isActive: true,
        bannerColor: 'neon-cyan',
      });
      notifySuccess(editingEventId ? "EVENT UPDATED SUCCESSFULLY" : "EVENT LAUNCHED SUCCESSFULLY");
    } catch (error) {
       handleFirestoreError(error, editingEventId ? OperationType.UPDATE : OperationType.CREATE, 'events');
    }
  };

  const handleAddSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const sellerData = { ...newSeller };
      if (!sellerData.secretCode) {
        sellerData.secretCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      }
      
      await addDoc(collection(db, 'sellers'), {
        ...sellerData,
        createdAt: serverTimestamp(),
      });
      
      setNewSeller({
        name: '',
        email: '',
        secretCode: '',
        isActive: true,
      });
      notifySuccess("SELLER ACCOUNT CREATED");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'sellers');
    }
  };

  const handleDeleteSeller = async (id: string) => {
    if (window.confirm("Terminate seller account access?")) {
      try {
        await deleteDoc(doc(db, 'sellers', id));
        notifySuccess("SELLER ACCOUNT DELETED");
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sellers/${id}`);
      }
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (window.confirm("Deactivate and purge event transmission?")) {
      try {
        await deleteDoc(doc(db, 'events', id));
        notifySuccess("EVENT PURGED SUCCESSFULLY");
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
      }
    }
  };

  const handleEditEvent = (event: EventOffer) => {
    setEditingEventId(event.id);
    setNewEvent({
      title: event.title,
      message: event.message,
      discountPercentage: event.discountPercentage,
      isActive: event.isActive,
      bannerColor: event.bannerColor,
      startDate: event.startDate,
      endDate: event.endDate,
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] bg-dark-bg/95 backdrop-blur-2xl p-4 md:p-8 overflow-y-auto"
    >
      {/* Success Notification */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ y: -100, opacity: 0, x: '-50%' }}
            animate={{ y: 0, opacity: 1, x: '-50%' }}
            exit={{ y: -100, opacity: 0, x: '-50%' }}
            className="fixed top-8 left-1/2 z-[110] px-8 py-4 bg-neon-green text-dark-bg font-mono font-bold text-sm rounded-xl shadow-[0_0_30px_rgba(0,255,100,0.4)] flex items-center gap-3 border border-white/20"
          >
             <div className="w-2 h-2 bg-dark-bg rounded-full animate-pulse" />
             {successMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 w-full md:w-auto">
            <h2 className="font-display text-2xl md:text-3xl font-bold glow-cyan">STORE CONTROL</h2>
            <div className="flex bg-white/5 p-1 rounded-lg border border-white/10 w-full sm:w-auto">
              <button 
                onClick={() => setTab('PRODUCTS')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded font-mono text-[10px] md:text-xs transition-all ${tab === 'PRODUCTS' ? 'bg-neon-cyan text-dark-bg' : 'text-white/60 hover:text-white'}`}
              >
                <Layout size={14} /> PRODUCTS
              </button>
              <button 
                onClick={() => setTab('SETTINGS')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded font-mono text-[10px] md:text-xs transition-all ${tab === 'SETTINGS' ? 'bg-neon-cyan text-dark-bg' : 'text-white/60 hover:text-white'}`}
              >
                <Settings size={14} /> SETTINGS
              </button>
              <button 
                onClick={() => setTab('EVENTS')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded font-mono text-[10px] md:text-xs transition-all ${tab === 'EVENTS' ? 'bg-neon-cyan text-dark-bg' : 'text-white/60 hover:text-white'}`}
              >
                <Ticket size={14} /> EVENTS
              </button>
              <button 
                onClick={() => setTab('SELLERS')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 md:px-4 py-2 rounded font-mono text-[10px] md:text-xs transition-all ${tab === 'SELLERS' ? 'bg-neon-cyan text-dark-bg' : 'text-white/60 hover:text-white'}`}
              >
                <Brain size={14} /> SELLERS
              </button>
            </div>
          </div>
          <button onClick={onClose} className="absolute top-4 right-4 md:static p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} md:size={32} />
          </button>
        </div>

        {tab === 'PRODUCTS' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* Form */}
            <div className="glass-card p-8 border border-neon-cyan/20 h-fit">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-display text-xl">{editingId ? 'RECONFIGURE MODULE' : 'INJECT NEW MODULE'}</h3>
                {editingId && (
                  <button onClick={cancelEdit} className="text-xs font-mono text-red-500 hover:underline">CANCEL PATCH</button>
                )}
              </div>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <input
                  type="text"
                  placeholder="Title"
                  value={newProduct.title}
                  onChange={e => setNewProduct({...newProduct, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  required
                />
                <textarea
                  placeholder="Description"
                  value={newProduct.desc}
                  onChange={e => setNewProduct({...newProduct, desc: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm h-24"
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Price (e.g. 0.5 ETH)"
                    value={newProduct.price}
                    onChange={e => setNewProduct({...newProduct, price: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  />
                  <select
                    value={newProduct.category}
                    onChange={e => setNewProduct({...newProduct, category: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  >
                    <option value="AI_ASSISTANT">AI ASSISTANT</option>
                    <option value="WEBSITE">WEBSITE</option>
                    <option value="APPLICATION">APPLICATION</option>
                    <option value="MOBILE_APP">MOBILE APP</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <select
                    value={newProduct.icon}
                    onChange={e => setNewProduct({...newProduct, icon: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  >
                    {Object.keys(ICONS).map(iconName => (
                      <option key={iconName} value={iconName}>{iconName}</option>
                    ))}
                  </select>
                  <select
                    value={newProduct.color}
                    onChange={e => setNewProduct({...newProduct, color: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  >
                    <option value="neon-cyan">Cyan</option>
                    <option value="neon-purple">Purple</option>
                    <option value="neon-green">Green</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProduct.downloadable}
                    onChange={e => setNewProduct({...newProduct, downloadable: e.target.checked})}
                  />
                  <span className="font-mono text-xs">MODULE DOWNLOADABLE</span>
                </label>
                <input
                  type="url"
                  placeholder="Demo URL (https://...)"
                  value={newProduct.demoUrl}
                  onChange={e => setNewProduct({...newProduct, demoUrl: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                />
                <input
                  type="url"
                  placeholder="Manual Image URL (Optional)"
                  value={newProduct.imageUrl}
                  onChange={e => {
                    setNewProduct({...newProduct, imageUrl: e.target.value});
                    setImagePreview(e.target.value);
                  }}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                />
                <input
                  type="url"
                  placeholder="Manual Download URL (Direct/Drive Link)"
                  value={newProduct.downloadUrl}
                  onChange={e => setNewProduct({...newProduct, downloadUrl: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                />

                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">Accumulated Syntheses (Sales Count)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1024"
                    value={newProduct.salesCount}
                    onChange={e => setNewProduct({...newProduct, salesCount: parseInt(e.target.value) || 0})}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">Product Tags (Press Enter to add)</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {newProduct.tags?.map(tag => (
                      <span key={tag} className="flex items-center gap-1 px-2 py-1 bg-white/10 border border-white/20 rounded font-mono text-[10px]">
                        {tag}
                        <button 
                          type="button" 
                          onClick={() => setNewProduct(prev => ({...prev, tags: prev.tags?.filter(t => t !== tag)}))}
                          className="hover:text-red-500"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add tag..."
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && tagInput.trim()) {
                        e.preventDefault();
                        if (!newProduct.tags?.includes(tagInput.trim())) {
                          setNewProduct(prev => ({...prev, tags: [...(prev.tags || []), tagInput.trim()]}));
                        }
                        setTagInput('');
                      }
                    }}
                    className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">Visualization Asset (Image)</label>
                    <div className="flex gap-4 items-start">
                      <div 
                        onClick={() => !uploading && fileInputRef.current?.click()}
                        className={`flex-1 border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-all group relative overflow-hidden ${uploading ? 'border-neon-cyan/50 bg-neon-cyan/5 cursor-wait' : 'border-white/10 hover:border-neon-cyan/50 hover:bg-white/5'}`}
                      >
                        {uploading ? (
                          <>
                            <Loader2 size={24} className="text-neon-cyan animate-spin mb-2" />
                            <span className="text-[10px] font-mono text-neon-cyan">{Math.round(uploadProgress)}%</span>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="text-gray-500 group-hover:text-neon-cyan transition-colors mb-2" size={24} />
                            <span className="text-[10px] font-mono text-gray-400">SELECT IMAGE</span>
                          </>
                        )}
                        <input 
                          type="file" 
                          ref={fileInputRef}
                          onChange={handleImageChange}
                          accept="image/*"
                          disabled={uploading}
                          className="hidden" 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest block">Downloadable Asset (Core File)</label>
                    <div className="flex gap-4 items-start">
                      <div 
                        onClick={() => !uploading && downloadInputRef.current?.click()}
                        className={`flex-1 border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-all group relative overflow-hidden ${uploading ? 'border-neon-cyan/50 bg-neon-cyan/5 cursor-wait' : 'border-white/10 hover:border-neon-cyan/50 hover:bg-white/5'}`}
                      >
                        {uploading ? (
                          <Loader2 size={24} className="text-neon-cyan animate-spin" />
                        ) : (
                          <>
                            <Download className={newProduct.downloadUrl ? "text-neon-green mb-2" : "text-gray-500 group-hover:text-neon-cyan mb-2"} size={24} />
                            <span className="text-[10px] font-mono text-gray-400">
                              {newProduct.downloadUrl ? "FILE ATTACHED" : "SELECT CORE FILE"}
                            </span>
                          </>
                        )}
                        <input 
                          type="file" 
                          ref={downloadInputRef}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setUploading(true);
                              try {
                                const url = await uploadImage(file);
                                setNewProduct(prev => ({ ...prev, downloadUrl: url }));
                                notifySuccess("CORE ASSET UPLOADED TO BUFFER");
                              } catch (err: any) {
                                setError(err.message);
                              } finally {
                                setUploading(false);
                              }
                            }
                          }}
                          disabled={uploading}
                          className="hidden" 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded font-mono text-[10px] mb-4">
                    ERROR REPORT: {error}
                  </div>
                )}
                <button 
                  type="submit" 
                  disabled={uploading}
                  className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded hover:scale-[1.02] transition-transform flex items-center justify-center gap-2 disabled:opacity-50 disabled:scale-100"
                >
                  {editingId ? <Pencil size={20} /> : <Plus size={20} />} 
                  {editingId ? 'OVERWRITE LEDGER' : 'INJECT TO LEDGER'}
                </button>
              </form>
            </div>

            {/* List */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <h3 className="font-display text-xl tracking-tighter">CURRENT INVENTORY</h3>
                  {selectedIds.length > 0 && (
                    <button 
                      onClick={handleBulkDelete}
                      disabled={purging}
                      className="px-3 py-1 bg-red-500 text-white rounded text-[10px] font-mono hover:bg-red-600 transition-all flex items-center gap-2"
                    >
                      {purging ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                      DELETE SELECTED ({selectedIds.length})
                    </button>
                  )}
                </div>
                <button 
                  onClick={handleSystemPurge}
                  disabled={purging}
                  className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded text-[10px] font-mono text-red-500 hover:bg-red-500 hover:text-white transition-all items-center gap-2 flex"
                  title="Remove everything except Lucifer"
                >
                  {purging ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                  REMOVE ALL EXCEPT LUCIFER
                </button>
              </div>
              <div className="space-y-4">
                {products.map(p => (
                  <div key={p.id} className={`flex items-center justify-between p-4 bg-white/5 border rounded transition-all ${editingId === p.id ? 'border-neon-cyan bg-neon-cyan/5' : 'border-white/10'} ${selectedIds.includes(p.id) ? 'border-red-500/50 bg-red-500/5' : ''}`}>
                    <div className="flex items-center gap-4">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        className="w-4 h-4 rounded border-white/10 bg-white/5 text-neon-cyan focus:ring-neon-cyan"
                      />
                      <div>
                        <div className="font-bold">{p.title}</div>
                        <div className="text-xs text-neon-cyan font-mono">{formatPrice(p.price)} | {p.category}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleEdit(p)} 
                        className="text-neon-cyan hover:bg-neon-cyan/10 p-2 rounded transition-colors"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(p.id)} 
                        disabled={deletingId === p.id}
                        className="text-red-500 hover:bg-red-500/10 p-2 rounded transition-colors disabled:opacity-50"
                      >
                        {deletingId === p.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : tab === 'SELLERS' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="glass-card p-8 border border-neon-cyan/20 h-fit">
              <h3 className="font-display text-xl mb-6">REGISTER NEW SELLER</h3>
              <form onSubmit={handleAddSeller} className="space-y-4">
                <input
                  type="text"
                  placeholder="Seller Name"
                  value={newSeller.name}
                  onChange={e => setNewSeller({...newSeller, name: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Seller Email"
                  value={newSeller.email}
                  onChange={e => setNewSeller({...newSeller, email: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Secret Code (Leave blank to auto-generate)"
                  value={newSeller.secretCode}
                  onChange={e => setNewSeller({...newSeller, secretCode: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                />
                <button 
                  type="submit" 
                  className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded hover:bg-white transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
                >
                  <Plus size={18} /> CREATE SELLER ACCOUNT
                </button>
              </form>
            </div>

            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-display text-xl tracking-tighter">AUTHORIZED SELLERS</h3>
                {monitoringSellerId && (
                  <button onClick={() => setMonitoringSellerId(null)} className="text-[10px] font-mono text-neon-cyan hover:underline">CLOSE MONITOR</button>
                )}
              </div>

              {monitoringSellerId ? (
                <div className="space-y-6">
                  {sellers.find(s => s.id === monitoringSellerId) && (
                    <div className="p-6 bg-neon-cyan/5 border border-neon-cyan/20 rounded-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Brain size={80} />
                      </div>
                      <div className="relative z-10">
                        <div className="text-gray-500 font-mono text-[10px] uppercase mb-1">Monitoring Seller</div>
                        <h4 className="text-2xl font-bold text-white mb-4">{sellers.find(s => s.id === monitoringSellerId)?.name}</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                            <div className="text-gray-500 font-mono text-[9px] uppercase mb-1">Total Sales Items</div>
                            <div className="text-2xl font-bold text-neon-cyan">
                              {sales.filter(s => s.sellerId === monitoringSellerId).length}
                            </div>
                          </div>
                          <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                            <div className="text-gray-500 font-mono text-[9px] uppercase mb-1">Managed Products</div>
                            <div className="text-2xl font-bold text-neon-purple">
                              {products.filter(p => p.sellerId === monitoringSellerId).length}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h5 className="text-xs font-mono text-gray-500 uppercase tracking-widest px-2">Recent Signal Events (Sales)</h5>
                    {sales.filter(s => s.sellerId === monitoringSellerId).length > 0 ? (
                      sales
                        .filter(s => s.sellerId === monitoringSellerId)
                        .sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0))
                        .map(sale => (
                          <div key={sale.id} className="p-4 bg-white/5 border border-white/10 rounded-xl flex justify-between items-center group hover:border-neon-cyan/30 transition-all">
                            <div>
                              <div className="font-bold text-sm">{sale.productTitle}</div>
                              <div className="flex gap-2 items-center mt-1">
                                <div className={`text-[8px] font-mono px-2 py-0.5 rounded border ${sale.status === 'VERIFIED' ? 'bg-neon-green/10 border-neon-green text-neon-green' : 'bg-neon-purple/10 border-neon-purple text-neon-purple'}`}>
                                  {sale.status || 'PENDING'}
                                </div>
                                <div className="text-[10px] text-gray-500 font-mono">
                                  {sale.timestamp?.toDate ? sale.timestamp.toDate().toLocaleString() : 'PENDING SYNC'}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <div className="text-neon-cyan font-mono font-bold text-sm">+{sale.price}</div>
                                {sale.discountApplied > 0 && (
                                  <div className="text-[8px] text-neon-purple font-mono">DISCOUNT: {sale.discountApplied}%</div>
                                )}
                              </div>
                              {sale.status !== 'VERIFIED' && (
                                <button 
                                  onClick={() => handleVerifySale(sale.id)}
                                  className="p-2 bg-neon-green/10 text-neon-green hover:bg-neon-green hover:text-dark-bg rounded-lg transition-all"
                                  title="Verify Payment"
                                >
                                  <Check size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="p-12 text-center border-2 border-dashed border-white/5 rounded-2xl">
                        <Loader2 className="mx-auto text-gray-600 mb-4 animate-pulse" size={40} />
                        <p className="text-gray-500 font-mono text-xs">NO TRANSACTIONS DETECTED IN MONITORING BUFFER</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {sellers.map(seller => (
                    <div key={seller.id} className="p-4 bg-white/5 border border-white/10 rounded-xl flex justify-between items-center group hover:border-white/20 transition-all">
                      <div>
                        <div className="font-bold text-lg">{seller.name}</div>
                        <div className="text-xs text-gray-500 font-mono mb-2">{seller.email}</div>
                        <div className="flex gap-2">
                          <div className="inline-flex items-center gap-2 px-2 py-1 bg-neon-cyan/10 border border-neon-cyan/30 rounded text-neon-cyan font-mono text-[10px] tracking-widest cursor-copy" onClick={() => {
                            navigator.clipboard.writeText(seller.secretCode);
                            notifySuccess("CODE COPIED TO CLIPBOARD");
                          }}>
                            CODE: {seller.secretCode}
                          </div>
                          <div className="inline-flex items-center gap-2 px-2 py-1 bg-white/5 border border-white/10 rounded text-gray-400 font-mono text-[10px]">
                            SALES: {sales.filter(s => s.sellerId === seller.id).length}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setMonitoringSellerId(seller.id)}
                          className="p-3 bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan hover:text-dark-bg rounded-xl transition-all"
                          title="Monitor Sales"
                        >
                          <Brain size={18} />
                        </button>
                        <button 
                          onClick={() => handleDeleteSeller(seller.id)}
                          className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : tab === 'EVENTS' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="glass-card p-8 border border-neon-cyan/20 h-fit">
              <h3 className="font-display text-xl mb-6">{editingEventId ? 'UPDATE EVENT PROTOCOL' : 'INITIALIZE NEW EVENT'}</h3>
              <form onSubmit={handleAddEvent} className="space-y-4">
                <input
                  type="text"
                  placeholder="Event Title (e.g. FLASH SALE v2.0)"
                  value={newEvent.title}
                  onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm shadow-inner"
                  required
                />
                <textarea
                  placeholder="Event Broadcast Message (e.g. 20% DISCOUNT ON ALL ENTITIES)"
                  value={newEvent.message}
                  onChange={e => setNewEvent({...newEvent, message: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm h-24"
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-gray-500 uppercase">Discount (%)</label>
                    <input
                      type="number"
                      value={newEvent.discountPercentage}
                      onChange={e => setNewEvent({...newEvent, discountPercentage: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-gray-500 uppercase">Banner Theme</label>
                    <select
                      value={newEvent.bannerColor}
                      onChange={e => setNewEvent({...newEvent, bannerColor: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 p-3 rounded font-mono text-sm"
                    >
                      <option value="neon-cyan">CYAN SUBSTRATE</option>
                      <option value="neon-purple">PURPLE HAZE</option>
                      <option value="neon-green">GREEN VECTOR</option>
                      <option value="red-500">CRITICAL RED</option>
                      <option value="amber-500">WARNING GOLD</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-4 py-2 border-y border-white/5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEvent.isActive}
                      onChange={e => setNewEvent({...newEvent, isActive: e.target.checked})}
                    />
                    <span className="font-mono text-xs uppercase">Broadcast Live</span>
                  </label>
                </div>
                <button 
                  type="submit" 
                  className="w-full bg-neon-cyan text-dark-bg font-bold py-4 rounded hover:bg-white transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
                >
                  {editingEventId ? <Pencil size={18} /> : <Plus size={18} />} 
                  {editingEventId ? 'REWRITE EVENT' : 'LAUNCH EVENT TRANSMISSION'}
                </button>
              </form>
            </div>

            <div>
              <h3 className="font-display text-xl mb-6 tracking-tighter">ACTIVE TRANSMISSIONS</h3>
              <div className="space-y-4">
                {events.map(event => (
                  <div key={event.id} className={`p-6 bg-white/5 border rounded-xl transition-all ${event.isActive ? `border-${event.bannerColor}/50 shadow-[0_0_15px_rgba(0,0,0,0.2)]` : 'border-white/10 opacity-50'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className={`text-xs font-mono mb-1 ${event.isActive ? `text-${event.bannerColor}` : 'text-gray-500'}`}>
                          {event.isActive ? '● LIVE TRANSMISSION' : '○ STASIS'}
                        </div>
                        <h4 className="font-display text-lg font-bold">{event.title}</h4>
                      </div>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => handleEditEvent(event)}
                          className="p-2 hover:bg-white/10 rounded-full text-neon-cyan transition-all"
                        >
                          <Pencil size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteEvent(event.id)}
                          className="p-2 hover:bg-white/10 rounded-full text-red-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-400 font-mono mb-4 italic">"{event.message}"</p>
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1 bg-white/10 rounded font-mono text-[10px] uppercase">
                        DEDUCTION: {event.discountPercentage}%
                      </div>
                      <div className={`px-3 py-1 rounded font-mono text-[10px] uppercase border border-${event.bannerColor}/30 text-${event.bannerColor} bg-${event.bannerColor}/10`}>
                        {event.bannerColor.replace('-', ' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto glass-card p-12 border border-neon-cyan/20">
            <h3 className="font-display text-2xl mb-8">GLOBAL SITE CONFIG</h3>
            <form onSubmit={handleUpdateConfig} className="space-y-8">
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Site Name</label>
                <input
                  type="text"
                  value={siteConfig.siteName}
                  onChange={e => setSiteConfig({...siteConfig, siteName: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-4 rounded font-display"
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Hero Title</label>
                <input
                  type="text"
                  value={siteConfig.heroTitle}
                  onChange={e => setSiteConfig({...siteConfig, heroTitle: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-4 rounded text-xl"
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Hero Subtitle</label>
                <textarea
                  value={siteConfig.heroSubtitle}
                  onChange={e => setSiteConfig({...siteConfig, heroSubtitle: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 p-4 rounded h-32 text-gray-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">WhatsApp Number</label>
                  <input
                    type="text"
                    value={siteConfig.contactWhatsApp}
                    onChange={e => setSiteConfig({...siteConfig, contactWhatsApp: e.target.value})}
                    placeholder="+1234567890"
                    className="w-full bg-white/5 border border-white/10 p-4 rounded font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Email Address</label>
                  <input
                    type="email"
                    value={siteConfig.contactEmail}
                    onChange={e => setSiteConfig({...siteConfig, contactEmail: e.target.value})}
                    placeholder="nexus@neural.link"
                    className="w-full bg-white/5 border border-white/10 p-4 rounded font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest text-[#FFB800]">UPI ID (For Rupees)</label>
                  <input
                    type="text"
                    value={siteConfig.upiId}
                    onChange={e => setSiteConfig({...siteConfig, upiId: e.target.value})}
                    placeholder="yourname@upi"
                    className="w-full bg-white/5 border border-white/10 p-4 rounded font-mono text-[#FFB800]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] text-gray-500 uppercase tracking-widest text-[#0070BA]">PayPal Email (For Dollars)</label>
                  <input
                    type="email"
                    value={siteConfig.paypalEmail}
                    onChange={e => setSiteConfig({...siteConfig, paypalEmail: e.target.value})}
                    placeholder="your-paypal@email.com"
                    className="w-full bg-white/5 border border-white/10 p-4 rounded font-mono text-[#0070BA]"
                  />
                </div>
              </div>
              <button type="submit" className="w-full bg-white text-dark-bg font-bold py-5 rounded-sm hover:bg-neon-cyan transition-all uppercase tracking-[0.2em]">
                SYNC MAINFRAME
              </button>
            </form>
          </div>
        )}
      </div>
    </motion.div>
  );
}
