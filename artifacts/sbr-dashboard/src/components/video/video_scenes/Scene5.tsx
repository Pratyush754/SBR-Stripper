import { motion } from 'framer-motion';

export function Scene5() {
  const metrics = [
    { label: "LATEX REMOVED", value: "45%", color: "#00b4d8" },
    { label: "TEMP", value: "68°C", color: "#f59e0b" },
    { label: "PRESSURE", value: "3.2 bar", color: "#ef4444" },
    { label: "FLOW RATE", value: "12.5 L/min", color: "#00b4d8" }
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-wrap content-center justify-center gap-[4vw] bg-[#0a1628] p-[8vw]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: '-100%' }}
      transition={{ duration: 0.8 }}
    >
      {metrics.map((m, i) => (
        <motion.div 
          key={m.label}
          className="w-[40%] border-l-4 pl-[2vw]"
          style={{ borderColor: m.color }}
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.3, duration: 0.6 }}
        >
          <div className="text-[1.5vw] text-white/50 mb-[1vw]">{m.label}</div>
          <motion.div 
            className="text-[6vw] font-bold leading-none"
            style={{ color: m.color }}
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.3 + 0.2, type: "spring" }}
          >
            {m.value}
          </motion.div>
        </motion.div>
      ))}
    </motion.div>
  );
}
