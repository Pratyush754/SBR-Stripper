import { motion } from 'framer-motion';

export function Scene4() {
  return (
    <motion.div 
      className="absolute inset-0 bg-[#0a1628] p-[5vw]"
      initial={{ opacity: 0, rotateX: 90 }}
      animate={{ opacity: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 1.2 }}
      transition={{ duration: 0.8, type: "spring" }}
      style={{ perspective: '1000px' }}
    >
      <div className="w-full h-full border border-[#00b4d8]/30 bg-[#00b4d8]/5 flex flex-col p-[2vw]">
        <div className="border-b border-[#00b4d8]/30 pb-4 mb-8 flex justify-between items-end">
          <h2 className="text-[3vw] text-[#00b4d8] leading-none">CONTROL PANEL</h2>
          <div className="flex gap-4">
            <div className="w-4 h-4 bg-[#f59e0b] rounded-full animate-pulse" />
            <div className="w-4 h-4 bg-[#00b4d8] rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-[2vw] flex-1">
          {/* Main Feed */}
          <div className="col-span-2 border border-[#00b4d8]/30 relative overflow-hidden flex items-center justify-center">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,#00b4d820_2px,#00b4d820_4px)]" />
            <motion.div 
              className="w-[20vw] h-[20vw] border-[1px] border-[#00b4d8]/50 rounded-full"
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <div className="absolute bottom-4 left-4 text-[#00b4d8] text-[1vw]">CAM_01_INT</div>
          </div>

          {/* Stats Sidebar */}
          <div className="flex flex-col gap-[2vw]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex-1 border border-[#00b4d8]/30 p-[1vw] flex flex-col justify-between">
                <div className="text-[1vw] text-[#00b4d8]/70">SYSTEM_{i}</div>
                <motion.div 
                  className="h-[1vw] bg-[#00b4d8]"
                  initial={{ width: 0 }}
                  animate={{ width: `${60 + Math.random() * 30}%` }}
                  transition={{ duration: 1, delay: i * 0.2 }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
