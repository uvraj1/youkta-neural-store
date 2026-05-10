/**
 * @project Neural Store IT
 * @creator Youbaraj
 * @developer Youbaraj
 */
import { motion, useScroll, useSpring } from "motion/react";
import { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import EventsBanner from "./components/EventsBanner";
import Hero from "./components/Hero";
import Services from "./components/Services";
import Testimonials from "./components/Testimonials";
import Footer from "./components/Footer";
import { Product } from "./services/youbarajCore";
import { collection, onSnapshot, query, doc } from "firebase/firestore";
import { db, auth } from "./lib/firebase";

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

export default function App() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [siteConfig, setSiteConfig] = useState<any>({});
  
  useEffect(() => {
    // Default browser tab name force update karega
    document.title = "Neural Store";
    
    console.info("%c Project Created and Coded by: Youbaraj ", "background: #000; border: 1px solid #00f3ff; color: #00f3ff; font-size: 14px; font-weight: bold; padding: 4px; border-radius: 4px;");

    const q = query(collection(db, "products"));
    const unsubProducts = onSnapshot(q, 
      (snapshot) => {
        setAllProducts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "products")
    );

    const configDoc = doc(db, 'configs', 'main');
    const unsubConfig = onSnapshot(configDoc, 
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setSiteConfig(data);
          // Admin panel se jo naam set hai wo direct browser tab par dikhayega
          if (data.siteName) document.title = data.siteName;
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, "configs/main")
    );

    return () => {
      unsubProducts();
      unsubConfig();
    };
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <div className="relative min-h-screen bg-dark-bg selection:bg-neon-cyan/30 selection:text-white">
      {/* Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-cyan to-neon-purple z-[60] origin-left"
        style={{ scaleX }}
      />

      <Navbar contactWhatsApp={siteConfig.contactWhatsApp} />
      <EventsBanner />
      
      <main>
        <Hero />
        
        <section id="synthesis" className="relative py-20 overflow-hidden bg-white/[0.02]">
          <div className="absolute inset-0 bg-neon-cyan/5 blur-[120px] rounded-full -translate-x-1/2 left-0 pointer-events-none"></div>
          <div className="container mx-auto px-6">
            <div className="max-w-3xl mx-auto text-center">
              <motion.h3 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                className="font-mono text-xs text-neon-cyan uppercase tracking-[0.4em] mb-4"
              >
                WE ARE OPEN
              </motion.h3>
              <h2 className="text-3xl md:text-5xl font-display font-bold glow-cyan mb-8 uppercase tracking-tight">
                READY-MADE AI & CUSTOM DIGITAL PRODUCTS.
              </h2>
              <p className="text-gray-400 font-light leading-relaxed max-w-xl mx-auto">
                Explore our shop for high-quality AI agents, fast websites, 
                and mobile applications.
              </p>
            </div>
          </div>
        </section>

        <Services 
          contactWhatsApp={siteConfig.contactWhatsApp}
          contactEmail={siteConfig.contactEmail}
        />

        <Testimonials />

      </main>

      <Footer />
    </div>
  );
}
