import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Gift, Users } from "lucide-react";

interface AiClubWelcomeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName?: string;
  freeCredits: number;
}

export function AiClubWelcomeModal({ 
  open, 
  onOpenChange, 
  memberName = "Conversion Club Member",
  freeCredits 
}: AiClubWelcomeModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="absolute -top-1 -right-1">
                <Star className="w-6 h-6 text-keplo-accent fill-current" />
              </div>
            </div>
          </div>
          
          <DialogTitle className="text-xl font-bold text-on-surface">
            Welcome, {memberName}!
          </DialogTitle>
          
          <DialogDescription className="text-center space-y-4">
            <div className="flex justify-center">
              <Badge variant="secondary" className="bg-blue-100 text-blue-800 font-semibold px-4 py-2">
                Amazon Conversion Club Member
              </Badge>
            </div>
            
            <p className="text-muted-foreground">
              Thank you for being a valued member of our Conversion Club community!
            </p>
            
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Gift className="w-5 h-5 text-green-600" />
                <span className="text-green-800 font-semibold">Welcome Bonus</span>
              </div>
              <div className="text-center">
                <span className="text-2xl font-bold text-green-700">{freeCredits}</span>
                <span className="text-green-600 ml-2">Free Credits</span>
              </div>
              <p className="text-sm text-green-600 mt-2">
                Added to your account automatically
              </p>
            </div>
            
            <p className="text-sm text-muted-foreground">
              Start analyzing your Amazon products with exclusive AI-powered insights
            </p>
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-center mt-6">
          <Button 
            onClick={() => onOpenChange(false)}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-8"
          >
            Start Analyzing
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}