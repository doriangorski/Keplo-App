import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, Crown, Zap } from "lucide-react";

interface SpecialWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SpecialWelcomeModal({ isOpen, onClose }: SpecialWelcomeModalProps) {
  const [showFireworks, setShowFireworks] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowFireworks(true);
      const timer = setTimeout(() => setShowFireworks(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md text-center" aria-describedby="welcome-description">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Crown className="w-8 h-8 text-keplo-accent" />
              <span>VIP Access Granted!</span>
              <Crown className="w-8 h-8 text-keplo-accent" />
            </div>
          </DialogTitle>
        </DialogHeader>
        <p id="welcome-description" className="sr-only">
          Welcome modal celebrating special VIP access with 100 analysis credits, admin privileges, and Conversion Club membership.
        </p>
        
        <div className="space-y-6 py-4">
          {/* Fireworks animation */}
          {showFireworks && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="firework"></div>
              <div className="firework"></div>
              <div className="firework"></div>
            </div>
          )}
          
          {/* Special message */}
          <div className="bg-gradient-to-r from-purple-100 to-blue-100 p-6 rounded-lg border-2 border-purple-200">
            <div className="text-4xl font-black text-purple-900 mb-4">
              Enjoy Motherfucker!
            </div>
            <div className="text-lg text-purple-700">
              You've been granted special VIP status with full platform access!
            </div>
          </div>

          {/* Benefits */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-3 p-3 bg-keplo-accent rounded-lg border border-keplo-accent">
              <Zap className="w-5 h-5 text-keplo-accent" />
              <span className="font-medium text-surface-base">100 Analysis Credits</span>
            </div>
            
            <div className="flex items-center justify-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <Crown className="w-5 h-5 text-blue-600" />
              <span className="font-medium text-blue-800">Full Admin Privileges</span>
            </div>
            
            <div className="flex items-center justify-center gap-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
              <Star className="w-5 h-5 text-purple-600" />
              <span className="font-medium text-purple-800">Conversion Club Membership</span>
            </div>
          </div>

          <Button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium py-3"
          >
            Let's Get Started!
          </Button>
        </div>
      </DialogContent>
      
      <style>{`
        .firework {
          position: absolute;
          width: 6px;
          height: 6px;
          background: radial-gradient(circle, #ff6b6b, transparent);
          border-radius: 50%;
          animation: firework 2s ease-out infinite;
        }
        
        .firework:nth-child(1) {
          top: 20%;
          left: 20%;
          animation-delay: 0s;
        }
        
        .firework:nth-child(2) {
          top: 30%;
          right: 20%;
          animation-delay: 0.5s;
          background: radial-gradient(circle, #4ecdc4, transparent);
        }
        
        .firework:nth-child(3) {
          bottom: 30%;
          left: 50%;
          animation-delay: 1s;
          background: radial-gradient(circle, #45b7d1, transparent);
        }
        
        @keyframes firework {
          0% {
            transform: scale(0) rotate(0deg);
            opacity: 1;
          }
          50% {
            transform: scale(3) rotate(180deg);
            opacity: 0.8;
          }
          100% {
            transform: scale(6) rotate(360deg);
            opacity: 0;
          }
        }
      `}</style>
    </Dialog>
  );
}