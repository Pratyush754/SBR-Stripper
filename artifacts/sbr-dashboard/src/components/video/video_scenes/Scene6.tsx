import { motion } from 'framer-motion';

export function Scene6() {
  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a1628]"
      initial={{ opacity: 0, scale: 1.2 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="flex gap-[4vw] mb-[8vw]">
        {["Automated.", "Precise.", "Continuous."].map((word, i) => (
          <motion.div
            key={word}
            className="text-[3vw] text-[#00b4d8]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.5 + 0.5 }}
          >
            {word}
          </motion.div>
        ))}
      </div>

      <motion.div 
        className="w-[60vw] h-[1px] bg-[#00b4d8]/30 mb-[4vw]"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 2, duration: 1 }}
      />

      <motion.h1 
        className="text-[5vw] font-bold text-white tracking-wider"
        initial={{ opacity: 0, filter: 'blur(10px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        transition={{ delay: 2.5, duration: 1 }}
      >
        SBR COLUMN STRIPPER
      </motion.h1>
    </motion.div>
  );
}
