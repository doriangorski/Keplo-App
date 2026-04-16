import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, Sparkles } from "lucide-react";

interface ForumBetaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ForumBetaDialog({ open, onOpenChange }: ForumBetaDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-gradient-to-br from-purple-900/20 via-purple-800/10 to-blue-900/20 border-purple-700/50">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <div className="p-2 bg-purple-600/20 rounded-lg">
              <Sparkles className="h-5 w-5 text-purple-400" />
            </div>
            <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              Community Forum - Beta Access
            </span>
          </DialogTitle>
          <DialogDescription className="space-y-4 text-on-surface mt-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
              <div className="space-y-2">
                <p>
                  The Community Forum is currently in <strong className="text-purple-400">beta stage</strong> and 
                  available only to admin users for testing and development.
                </p>
                <p>
                  This feature will allow the community to:
                </p>
                <ul className="space-y-1 ml-4 text-sm">
                  <li>• Discuss Amazon selling strategies and tips</li>
                  <li>• Share product ideas and get feedback</li>
                  <li>• Ask questions about image testing and SERP optimization</li>
                  <li>• Vote on helpful content and earn credits</li>
                </ul>
                <p className="text-sm text-on-surface-variant pt-2">
                  We're working hard to make this feature available to all users soon. 
                  Stay tuned for updates!
                </p>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end mt-6">
          <Button
            onClick={() => onOpenChange(false)}
            className="bg-purple-600 hover:bg-purple-700 text-white"
            data-testid="close-beta-dialog"
          >
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}