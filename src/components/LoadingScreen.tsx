import { motion } from "framer-motion";

const LoadingScreen = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen px-6 gap-8"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-16 h-16 rounded-full border-4 border-muted border-t-primary"
      />
      <div className="text-center space-y-2">
        <p className="text-foreground font-heading font-semibold text-lg">
          Analyzing your meal...
        </p>
        <p className="text-muted-foreground text-sm">
          Our AI is identifying your food
        </p>
      </div>
    </motion.div>
  );
};

export default LoadingScreen;
