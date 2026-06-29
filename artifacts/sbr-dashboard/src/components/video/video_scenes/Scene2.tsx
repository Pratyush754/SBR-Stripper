import { motion } from 'framer-motion';

export function Scene2() {
  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#0a1628]"
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '-100%' }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
    >
      <div className="absolute top-[20vh] text-center w-full">
        <motion.h2 
          className="text-[4vw] font-bold text-[#ef4444]"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          LATEX BUILDUP DETECTED
        </motion.h2>
      </div>

      <div className="relative w-[40vw] h-[40vw] rounded-full border-4 border-[#00b4d8]/30 flex items-center justify-center mt-[10vh]">
        {/* Column cross section */}
        <div className="absolute inset-4 rounded-full border-2 border-[#00b4d8]/20" />
        
        {/* Animated buildup */}
        <motion.div 
          className="absolute inset-0 rounded-full border-[3vw] border-[#ef4444]/60"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: 0.8, opacity: 1 }}
          transition={{ delay: 1, duration: 4, ease: "linear" }}
        />
        
        <motion.div 
          className="absolute inset-0 rounded-full border-[5vw] border-[#ef4444]/40"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: 0.6, opacity: 1 }}
          transition={{ delay: 2, duration: 3, ease: "linear" }}
        />
      </div>
    </motion.div>
  );
}
