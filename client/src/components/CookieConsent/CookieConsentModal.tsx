import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { X } from "lucide-react";
import type { ConsentState } from "./CookieConsentProvider";

interface CookieConsentModalProps {
  currentState: ConsentState;
  onSave: (state: ConsentState) => void;
  onClose: () => void;
}

const categories = [
  {
    key: "essential" as const,
    label: "Essential",
    description: "Authentication, session management, security, and cookie consent. These cookies are required for the platform to function and cannot be disabled.",
    alwaysOn: true,
  },
  {
    key: "analytics" as const,
    label: "Analytics",
    description: "Usage analytics, performance monitoring, and error tracking. Helps us understand how visitors use the platform to improve the experience.",
    alwaysOn: false,
  },
  {
    key: "functional" as const,
    label: "Functional",
    description: "User preferences, display settings, and interface customizations. Remembers your choices for a more personalized experience.",
    alwaysOn: false,
  },
];

export function CookieConsentModal({ currentState, onSave, onClose }: CookieConsentModalProps) {
  const [state, setState] = useState<ConsentState>({ ...currentState });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-surface-lowest border border-border rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-lg font-semibold text-on-surface">Cookie Preferences</h2>
          <button onClick={onClose} aria-label="Close cookie preferences" className="text-on-surface-variant hover:text-on-surface transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <p className="text-sm text-on-surface-variant">
            Manage your cookie preferences below. Essential cookies cannot be disabled as they are required for the platform to function.
          </p>

          {categories.map((cat) => (
            <div key={cat.key} className="flex items-start justify-between gap-4 p-4 bg-surface-low rounded-lg">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-on-surface text-sm">{cat.label}</span>
                  {cat.alwaysOn && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Always on</span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">{cat.description}</p>
              </div>
              <Switch
                checked={cat.alwaysOn ? true : state[cat.key]}
                disabled={cat.alwaysOn}
                onCheckedChange={(checked) => {
                  if (!cat.alwaysOn) {
                    setState((prev) => ({ ...prev, [cat.key]: checked }));
                  }
                }}
              />
            </div>
          ))}
        </div>

        <div className="p-5 border-t border-border flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onSave(state)}>
            Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
