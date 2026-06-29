import { motion } from 'framer-motion';

export function Scene3() {
  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center bg-[#0a1628]"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, filter: 'blur(20px)' }}
      transition={{ duration: 1 }}
    >
      <div className="absolute top-[15vh] text-center w-full z-10">
        <motion.h2 
          className="text-[4vw] font-bold text-[#00b4d8]"
          initial={{ opacity: 0, tracking: '0em' }}
          animate={{ opacity: 1, tracking: '0.2em' }}
          transition={{ duration: 1 }}
        >
          INITIATING CLEANING CYCLE
        </motion.h2>
      </div>

      <div className="relative w-[30vw] h-[60vh] mt-[20vh]">
        {/* Column walls */}
        <div className="absolute inset-y-0 left-0 w-2 bg-[#00b4d8]/30" />
        <div className="absolute inset-y-0 right-0 w-2 bg-[#00b4d8]/30" />

        {/* Robotic Arm */}
        <motion.div 
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[4vw] bg-[#f59e0b]"
          initial={{ height: 0 }}
          animate={{ height: '80%' }}
          transition={{ duration: 4, ease: "easeInOut", delay: 1 }}
        >
          {/* Cleaning head */}
          <motion.div 
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[12vw] h-[4vw] bg-[#00b4d8] border-2 border-white rounded-full flex items-center justify-between px-2"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
             <div className="w-2 h-full bg-white opacity-50" />
             <div className="w-2 h-full bg-white opacity-50" />
          </motion.div>
        </motion.div>

        {/* Cleaning effect */}
        <motion.div 
          className="absolute top-0 inset-x-2 bg-[#0a1628]"
          initial={{ height: 0 }}
          animate={{ height: '80%' }}
          transition={{ duration: 4, ease: "easeInOut", delay: 1 }}
        />
      </div>
    </motion.div>
  );
}
