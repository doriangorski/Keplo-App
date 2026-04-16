import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Clock } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Form validation schema
const videoRequestSchema = z.object({
  purpose: z.string().min(10, "Please describe your video purpose in at least 10 characters").max(500, "Purpose must be less than 500 characters"),
  orientation: z.enum(["horizontal", "vertical"], { required_error: "Please select an orientation" }),
  duration: z.number().min(4).max(40).refine(val => val % 4 === 0, "Duration must be a multiple of 4"),
});

type VideoRequestFormData = z.infer<typeof videoRequestSchema>;

interface VideoRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  analysisId: string;
  asin: string;
  mainImageUrl?: string;
  onSuccess?: (storyboardId: number, purpose: string, orientation: string, duration: number) => void;
}

export function VideoRequestDialog({
  open,
  onOpenChange,
  analysisId,
  asin,
  mainImageUrl,
  onSuccess,
}: VideoRequestDialogProps) {
  const { toast } = useToast();
  
  const form = useForm<VideoRequestFormData>({
    resolver: zodResolver(videoRequestSchema),
    defaultValues: {
      purpose: "",
      orientation: "horizontal",
      duration: 12,
    },
  });

  const createVideoMutation = useMutation({
    mutationFn: (data: VideoRequestFormData) =>
      apiRequest(
        "POST",
        `/api/analyses/${analysisId}/video-storyboard`,
        {
          ...data,
          asin,
          mainImageUrl,
        }
      ),
    onSuccess: (response: any, variables: VideoRequestFormData) => {
      toast({
        title: "Storyboard Request Sent",
        description: "Your video storyboard is being created. You'll be notified when it's ready.",
      });
      
      // Call the parent onSuccess with the storyboard ID and request details
      if (onSuccess && response?.storyboardId) {
        onSuccess(
          response.storyboardId, 
          variables.purpose, 
          variables.orientation, 
          variables.duration
        );
      }
      
      form.reset();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create video storyboard",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VideoRequestFormData) => {
    createVideoMutation.mutate(data);
  };

  // Generate duration options (multiples of 4 from 4 to 40)
  const durationOptions = Array.from({ length: 10 }, (_, i) => (i + 1) * 4);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] bg-card border border-keplo-accent/50 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-white text-2xl font-bold">Create Video Storyboard</DialogTitle>
          <DialogDescription className="text-on-surface-variant text-sm">
            Configure your AI-generated video for this product
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-4">
            {/* Purpose Field */}
            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Video Purpose</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Describe what you want to showcase in the video (e.g., product features, benefits, usage scenarios...)"
                      className="min-h-[100px] bg-black/70 border-keplo-accent/30 text-white placeholder:text-muted-foreground focus:border-keplo-accent focus:ring-1 focus:ring-keplo-accent"
                      data-testid="video-purpose-input"
                    />
                  </FormControl>
                  <FormDescription className="text-muted-foreground text-xs">
                    Be specific about your goals for this video
                  </FormDescription>
                  <FormMessage className="text-red-400" />
                </FormItem>
              )}
            />

            {/* Orientation Field - As a dropdown */}
            <FormField
              control={form.control}
              name="orientation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold">Video Orientation</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    defaultValue="horizontal"
                  >
                    <FormControl>
                      <SelectTrigger 
                        className="w-full bg-black/70 border-keplo-accent/30 text-white hover:bg-black/80 focus:border-keplo-accent focus:ring-1 focus:ring-keplo-accent" 
                        data-testid="orientation-select"
                      >
                        <SelectValue placeholder="Select orientation" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent 
                      className="bg-black border-keplo-accent/50 z-[9999]"
                      sideOffset={5}
                      align="start"
                      position="popper"
                    >
                      <SelectItem 
                        value="horizontal"
                        className="text-white hover:bg-keplo-accent/20 focus:bg-keplo-accent/20 cursor-pointer data-[state=checked]:text-white"
                        data-testid="orientation-option-horizontal"
                      >
                        <div className="flex items-center">
                          <span>Horizontal (16:9)</span>
                        </div>
                      </SelectItem>
                      <SelectItem 
                        value="vertical"
                        className="text-white hover:bg-keplo-accent/20 focus:bg-keplo-accent/20 cursor-pointer data-[state=checked]:text-white"
                        data-testid="orientation-option-vertical"
                      >
                        <div className="flex items-center">
                          <span>Vertical (9:16)</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-muted-foreground text-xs">
                    Choose based on your target platform and audience
                  </FormDescription>
                  <FormMessage className="text-red-400" />
                </FormItem>
              )}
            />

            {/* Duration Field */}
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-keplo-accent" />
                    Video Duration
                  </FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    value={field.value?.toString()}
                    defaultValue="12"
                  >
                    <FormControl>
                      <SelectTrigger 
                        className="w-full bg-black/70 border-keplo-accent/30 text-white hover:bg-black/80 focus:border-keplo-accent focus:ring-1 focus:ring-keplo-accent" 
                        data-testid="duration-select"
                      >
                        <SelectValue placeholder="Select duration" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent 
                      className="bg-black border-keplo-accent/50 z-[9999]"
                      sideOffset={5}
                      align="start"
                      position="popper"
                    >
                      {durationOptions.map((seconds) => (
                        <SelectItem 
                          key={seconds} 
                          value={seconds.toString()}
                          className="text-white hover:bg-keplo-accent/20 focus:bg-keplo-accent/20 cursor-pointer data-[state=checked]:text-white"
                          data-testid={`duration-option-${seconds}`}
                        >
                          <span>{seconds} seconds</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-muted-foreground text-xs">
                    Longer videos can include more details and showcase more features
                  </FormDescription>
                  <FormMessage className="text-red-400" />
                </FormItem>
              )}
            />

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="bg-transparent border-white/30 text-white hover:bg-surface-low/10"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createVideoMutation.isPending}
                variant="accent"
                className="font-semibold"
                data-testid="submit-video-request"
              >
                {createVideoMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <span>Create Storyboard</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}