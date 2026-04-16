import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Image, 
  Type, 
  Images, 
  FileText, 
  Lock, 
  Play, 
  Download, 
  Calendar, 
  Clock,
  CheckCircle,
  ExternalLink
} from "lucide-react";

interface MonthData {
  id: number;
  name: string;
  focus: string;
  tagline: string;
  icon: typeof Image;
  unlockDate: Date;
  videoTitle: string;
  videoUrl: string | null;
  resources: { name: string; url: string | null }[];
  workshop: { title: string; date: string; time: string } | null;
}

const MONTHS_DATA: MonthData[] = [
  {
    id: 1,
    name: "January",
    focus: "Main Image",
    tagline: "Stop the scroll. Win the click.",
    icon: Image,
    unlockDate: new Date("2026-01-29T00:00:00"),
    videoTitle: "Main Image Mastery",
    videoUrl: null,
    resources: [
      { name: "Main Image Scorecard", url: null },
      { name: "Image Template Pack", url: null }
    ],
    workshop: { title: "Live Main Image Review", date: "January 15, 2026", time: "2:00 PM EST" }
  },
  {
    id: 2,
    name: "February",
    focus: "Title Optimization",
    tagline: "Keywords that convert, not just rank.",
    icon: Type,
    unlockDate: new Date("2026-02-01T00:00:00"),
    videoTitle: "Title Optimization Framework",
    videoUrl: null,
    resources: [
      { name: "Title Scorecard", url: null },
      { name: "Keyword Research Template", url: null }
    ],
    workshop: { title: "Live Title Teardown", date: "February 12, 2026", time: "2:00 PM EST" }
  },
  {
    id: 3,
    name: "March",
    focus: "Listing Images",
    tagline: "Tell your story in 7 images.",
    icon: Images,
    unlockDate: new Date("2026-03-01T00:00:00"),
    videoTitle: "Gallery Image Strategy",
    videoUrl: null,
    resources: [
      { name: "Listing Images Scorecard", url: null },
      { name: "Image Storyboard Template", url: null }
    ],
    workshop: { title: "Live Gallery Review", date: "March 11, 2026", time: "2:00 PM EST" }
  },
  {
    id: 4,
    name: "April",
    focus: "A+ Content",
    tagline: "Premium content that seals the deal.",
    icon: FileText,
    unlockDate: new Date("2026-04-01T00:00:00"),
    videoTitle: "A+ Content Blueprint",
    videoUrl: null,
    resources: [
      { name: "A+ Content Scorecard", url: null },
      { name: "Module Templates", url: null }
    ],
    workshop: { title: "Live A+ Content Review", date: "April 8, 2026", time: "2:00 PM EST" }
  }
];

interface ChallengeEnrollment {
  selectedAsin: string | null;
  currentImage: string | null;
  currentMonth: number;
  completedMonths: number[];
}

export function ChallengeDashboard() {
  const { user } = useAuth();
  const [activeMonth, setActiveMonth] = useState("1");
  
  const { data: enrollment } = useQuery<ChallengeEnrollment>({
    queryKey: ["/api/challenge/enrollment"],
    enabled: !!user
  });

  const currentMonth = enrollment?.currentMonth || 1;
  const completedMonths = enrollment?.completedMonths || [];
  const selectedAsin = enrollment?.selectedAsin;
  const currentImage = enrollment?.currentImage;
  const progressPercent = (currentMonth / 4) * 100;

  const isMonthUnlocked = (month: MonthData) => {
    const now = new Date();
    return now >= month.unlockDate;
  };

  const formatUnlockDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-background text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 
            className="text-2xl sm:text-3xl font-bold mb-2"
            style={{ color: "var(--keplo-accent)" }}
            data-testid="text-challenge-title"
          >
            Double Your Conversion Challenge
          </h1>
          <p className="text-on-surface-variant" data-testid="text-challenge-subtitle">
            4 months. 4 levers. Transform your listing.
          </p>
        </div>

        <Card className="bg-surface-base/50 mb-8">
          <CardHeader className="pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-white text-lg">Your Progress</CardTitle>
                <p className="text-on-surface-variant text-sm mt-1">
                  Month {currentMonth} of 4
                </p>
              </div>
              {selectedAsin && (
                <div className="flex items-center gap-3 bg-surface-high/50 rounded-lg px-4 py-2">
                  {currentImage && (
                    <img 
                      src={currentImage} 
                      alt="Selected ASIN"
                      className="w-10 h-10 object-contain rounded"
                      data-testid="img-selected-asin"
                    />
                  )}
                  <div>
                    <p className="text-xs text-on-surface-variant">Selected ASIN</p>
                    <p className="text-sm font-mono text-white" data-testid="text-selected-asin">{selectedAsin}</p>
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Progress 
                value={progressPercent} 
                className="h-3 bg-surface-low"
                data-testid="progress-challenge"
              />
              <div className="flex justify-between mt-2">
                {MONTHS_DATA.map((month) => (
                  <div 
                    key={month.id}
                    className="flex flex-col items-center"
                  >
                    <div 
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        completedMonths.includes(month.id) 
                          ? "bg-green-500 text-white"
                          : currentMonth >= month.id 
                            ? "text-surface-base"
                            : "bg-surface-bright text-on-surface-variant"
                      }`}
                      style={currentMonth >= month.id && !completedMonths.includes(month.id) ? { backgroundColor: "var(--keplo-accent)" } : {}}
                    >
                      {completedMonths.includes(month.id) ? <CheckCircle className="w-4 h-4" /> : month.id}
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 hidden sm:block">{month.name.slice(0, 3)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeMonth} onValueChange={setActiveMonth} className="w-full">
          <TabsList className="w-full bg-surface-base/50 p-1 h-auto flex-wrap">
            {MONTHS_DATA.map((month) => {
              const IconComponent = month.icon;
              const unlocked = isMonthUnlocked(month);
              return (
                <TabsTrigger
                  key={month.id}
                  value={month.id.toString()}
                  className="flex-1 min-w-0 data-[state=active]:bg-surface-low data-[state=active]:text-white py-2 px-2 sm:px-4"
                  data-testid={`tab-month-${month.id}`}
                >
                  <div className="flex items-center gap-1 sm:gap-2">
                    {unlocked ? (
                      <IconComponent className="w-4 h-4 flex-shrink-0" style={{ color: "var(--keplo-accent)" }} />
                    ) : (
                      <Lock className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                    )}
                    <span className="text-xs sm:text-sm truncate">{month.name}</span>
                  </div>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {MONTHS_DATA.map((month) => {
            const IconComponent = month.icon;
            const unlocked = isMonthUnlocked(month);
            
            return (
              <TabsContent 
                key={month.id} 
                value={month.id.toString()}
                className="mt-6"
                data-testid={`content-month-${month.id}`}
              >
                <div className="relative">
                  {!unlocked && (
                    <div 
                      className="absolute inset-0 bg-surface-lowest/90 backdrop-blur-sm z-10 rounded-xl flex flex-col items-center justify-center"
                      data-testid={`locked-overlay-month-${month.id}`}
                    >
                      <Lock className="w-12 h-12 text-muted-foreground mb-4" />
                      <p className="text-lg font-semibold text-on-surface">Content Locked</p>
                      <p className="text-muted-foreground text-sm mt-1">
                        Unlocks {formatUnlockDate(month.unlockDate)}
                      </p>
                    </div>
                  )}

                  <Card className="bg-surface-base/50">
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-2">
                        <div 
                          className="w-12 h-12 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: "rgba(245, 190, 1, 0.1)" }}
                        >
                          <IconComponent className="w-6 h-6" style={{ color: "var(--keplo-accent)" }} />
                        </div>
                        <div>
                          <CardTitle className="text-xl text-white">{month.focus}</CardTitle>
                          <p className="text-on-surface-variant text-sm">{month.tagline}</p>
                        </div>
                      </div>
                      {completedMonths.includes(month.id) && (
                        <Badge className="w-fit bg-green-500/20 text-green-400 border-green-500/30">
                          <CheckCircle className="w-3 h-3 mr-1" /> Completed
                        </Badge>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="bg-surface-high/50 rounded-xl p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <Play className="w-5 h-5" style={{ color: "var(--keplo-accent)" }} />
                          <h3 className="font-semibold text-white">Training Video</h3>
                        </div>
                        {month.videoUrl ? (
                          <Button 
                            className="w-full sm:w-auto"
                            style={{ backgroundColor: "var(--keplo-accent)", color: "#000" }}
                            data-testid={`button-video-month-${month.id}`}
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Watch {month.videoTitle}
                          </Button>
                        ) : (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="w-4 h-4" />
                            <span className="text-sm">Coming Soon</span>
                          </div>
                        )}
                      </div>

                      <div className="bg-surface-high/50 rounded-xl p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <Download className="w-5 h-5" style={{ color: "var(--keplo-accent)" }} />
                          <h3 className="font-semibold text-white">Resources</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {month.resources.map((resource, idx) => (
                            <Button
                              key={idx}
                              variant="outline"
                              className="justify-start hover:bg-surface-bright/50 text-on-surface"
                              disabled={!resource.url}
                              data-testid={`button-resource-${month.id}-${idx}`}
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              {resource.url ? resource.name : `${resource.name} (Coming Soon)`}
                            </Button>
                          ))}
                        </div>
                      </div>

                      {month.workshop && (
                        <div className="bg-surface-high/50 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <Calendar className="w-5 h-5" style={{ color: "var(--keplo-accent)" }} />
                            <h3 className="font-semibold text-white">Live Workshop</h3>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <p className="text-white font-medium">{month.workshop.title}</p>
                              <p className="text-on-surface-variant text-sm">
                                {month.workshop.date} at {month.workshop.time}
                              </p>
                            </div>
                            <Button 
                              variant="outline" 
                              className="border-surface-bright hover:bg-surface-bright/50"
                              data-testid={`button-workshop-month-${month.id}`}
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Add to Calendar
                            </Button>
                          </div>
                        </div>
                      )}

                      {selectedAsin && currentImage && (
                        <div className="bg-surface-high/50 rounded-xl p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <Image className="w-5 h-5" style={{ color: "var(--keplo-accent)" }} />
                            <h3 className="font-semibold text-white">Your Product</h3>
                          </div>
                          <div className="flex items-center gap-4">
                            <img 
                              src={currentImage}
                              alt="Selected product"
                              className="w-20 h-20 object-contain bg-surface-low rounded-lg p-2"
                            />
                            <div>
                              <p className="text-white font-mono">{selectedAsin}</p>
                              <p className="text-on-surface-variant text-sm">Focus ASIN for the challenge</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </div>
  );
}
