'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Play, RotateCcw, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Coordinate } from '@/types';

interface SimulateRunPanelProps {
  points: Coordinate[];
  onClear: () => void;
  onComplete: () => void;
  isLoading: boolean;
  canComplete: boolean;
}

export function SimulateRunPanel({ 
  points, 
  onClear, 
  onComplete, 
  isLoading,
  canComplete 
}: SimulateRunPanelProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -300, opacity: 0 }}
        className="absolute top-4 left-4 z-10"
      >
        <Card variant="glass-strong" className="w-80">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neon-blue neon-text">
                Simulate Run
              </h3>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-neon-blue animate-pulse" />
                <span className="text-sm text-white/60">Active</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-white/60">Points Placed:</span>
                <span className="font-bold text-white">{points.length}</span>
              </div>
              
              {points.length >= 3 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-between text-sm"
                >
                  <span className="text-white/60">Loop Status:</span>
                  <span className={`font-bold ${canComplete ? 'text-neon-green' : 'text-neon-yellow'}`}>
                    {canComplete ? 'Closed' : 'Open'}
                  </span>
                </motion.div>
              )}
            </div>

            <div className="p-3 rounded-lg bg-carbon-800/50 border border-white/10">
              <p className="text-xs text-white/60 leading-relaxed">
                Click on the map to place points. Create a closed loop by placing at least 3 points 
                and ending near your starting point.
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onClear}
                disabled={points.length === 0 || isLoading}
                className="flex-1"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Clear
              </Button>
              
              <Button
                variant="primary"
                size="sm"
                onClick={onComplete}
                disabled={!canComplete || isLoading}
                loading={isLoading}
                className="flex-1"
              >
                <Check className="w-4 h-4 mr-2" />
                Complete Loop
              </Button>
            </div>

            {points.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-white/40 text-center"
              >
                {points.length < 3 
                  ? `Place ${3 - points.length} more point${3 - points.length !== 1 ? 's' : ''} to create a polygon`
                  : canComplete 
                    ? 'Ready to capture territory!'
                    : 'Move closer to starting point to close the loop'
                }
              </motion.div>
            )}
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
