"use client";

import { motion } from "framer-motion";
import { Bantay } from "@/components/help/Bantay";

/** Loading screen, as on the node: Bantay waiting inside a turning ring (pastel). */
export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f2fb]">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-6"
      >
        <div className="relative h-[5.5rem] w-[5.5rem]">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-4 border-[#6d5ae6]/20 border-t-[#6d5ae6]"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Bantay pose="calm" className="h-14 w-14" />
          </div>
        </div>

        <div className="text-center">
          <h2 className="mb-1 text-lg font-bold text-[#2b2d42]">Connecting to the sensor</h2>
          <p className="font-mono text-sm text-[#646880]">Seismic Monitoring System - Initializing...</p>
        </div>

        <div className="flex gap-1.5">
          {[0, 1, 2, 3, 4].map((index) => (
            <motion.div
              key={index}
              className="w-1.5 rounded-full bg-[#6d5ae6]"
              animate={{ height: ["8px", "24px", "8px"] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: index * 0.12 }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
