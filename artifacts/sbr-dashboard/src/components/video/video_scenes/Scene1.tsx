import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 3000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a1628]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
      transition={{ duration: 0.8 }}
    >
      <motion.div 
        className="w-[10vw] h-[2px] bg-[#00b4d8] mb-8"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: phase >= 1 ? 1 : 0 }}
        transition={{ duration: 0.8, ease: "circOut" }}
      />
      
      <h1 className="text-[6vw] font-bold text-white tracking-widest text-center leading-none">
        <motion.span 
          className="block text-[#00b4d8]"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: phase >= 1 ? 0 : 50, opacity: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          SBR COLUMN
        </motion.span>
        <motion.span 
          className="block"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: phase >= 2 ? 0 : 50, opacity: phase >= 2 ? 1 : 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          STRIPPER
        </motion.span>
      </h1>

      <motion.div 
        className="w-[10vw] h-[2px] bg-[#00b4d8] mt-8"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: phase >= 1 ? 1 : 0 }}
        transition={{ duration: 0.8, ease: "circOut" }}
      />
    </motion.div>
  );
}
