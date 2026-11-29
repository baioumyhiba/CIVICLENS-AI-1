import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { z } from "zod";
import {
  Send,
  MapPin,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Crosshair,
  FileText,
  Camera,
  Check,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Header } from "@/components/Header";
import { MediaUploader } from "@/components/MediaUploader";
import { MapPicker } from "@/components/MapPicker";
import type { IssueCategory, Location } from "@/types/issue";
import { useToast } from "@/hooks/use-toast";
import { addIssue } from "@/lib/issues";
import { HybridAnalysisPanel } from "@/components/ai/HybridAnalysisPanel";
import type { ReportAnalysisInput } from "@/types/ai";

const categories: IssueCategory[] = [
  "Infrastructure",
  "Safety",
  "Cleanliness",
  "Academics",
  "Hostel",
  "Other",
];

const formSchema = z.object({
  title: z
    .string()
    .min(5, "Title must be at least 5 characters")
    .max(100, "Title must be less than 100 characters"),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description must be less than 2000 characters"),
  category: z.string().min(1, "Please select a category"),
});

const ReportIssuePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<IssueCategory | "">("");
  const [location, setLocation] = useState<Location | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedId, setSubmittedId] = useState<string>("");
  const [fullIssueId, setFullIssueId] = useState<string>("");
  const [isLocating, setIsLocating] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const requestLiveLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser does not support location services.",
        variant: "destructive",
      });
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;

        let address: string | undefined;

        // Try reverse geocoding (non-blocking)
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const g = (window as any)?.google;
          if (g?.maps?.Geocoder) {
            const geocoder = new g.maps.Geocoder();
            const results = await new Promise<
              { formatted_address?: string }[] | null
            >((resolve) => {
              geocoder.geocode({ location: { lat, lng } }, (res, status) => {
                if (status === "OK" && res?.length) resolve(res);
                else resolve(null);
              });
            });

            address = results?.[0]?.formatted_address;
          }
        } catch {
          // ignore reverse geocoding failures
        }

        setLocation({ lat, lng, address });

        if (accuracy > 1000) {
          toast({
            title: "Low GPS accuracy",
            description:
              "Location detected, but accuracy is low. You may adjust the pin manually.",
          });
        }

        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);

        let message = "Unable to access location.";
        if (error.code === 1) message = "Location permission denied.";
        if (error.code === 2) message = "Location unavailable.";
        if (error.code === 3)
          message = "Location request timed out. Try again.";

        toast({
          title: "Location error",
          description: message,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  const validateForm = () => {
    try {
      formSchema.parse({ title, description, category });

      if (!location || !location.lat || !location.lng) {
        setErrors({ location: "Please pin a location on the map" });
        return false;
      }

      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const issueId = await addIssue({
        title,
        description,
        category,
        location: location as Location,
        mediaFiles: images,
        videoFile: video,
      });

      const shortId = String(issueId).slice(0, 8).toUpperCase();
      setFullIssueId(String(issueId));
      setSubmittedId(shortId);
      setIsSubmitted(true);
      toast({
        title: "Issue Reported Successfully!",
        description: `Your issue ID: ${shortId}`,
      });
    } catch {
      toast({
        title: "Submission Failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const checklist = [
    { label: "Clear issue title (5+ chars)", done: title.trim().length >= 5 },
    { label: "Category selected", done: Boolean(category) },
    {
      label: "Detailed description (20+ chars)",
      done: description.trim().length >= 20,
    },
    {
      label: "Location pinned on map",
      done: Boolean(location && location.lat && location.lng),
    },
  ];

  if (isSubmitted) {
    const analysisInput: ReportAnalysisInput = {
      id: fullIssueId || undefined,
      title,
      description,
      category: category || undefined,
      location,
    };

    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto max-w-lg space-y-5"
          >
            {/* Success card */}
            <Card className="border-border/90 p-8 text-center shadow-lg">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-status-resolved/15 text-status-resolved">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Report Submitted
              </h1>
              {submittedId && (
                <div className="mt-3 inline-block rounded-lg border border-border bg-muted px-3 py-1 font-mono text-xs font-semibold text-foreground">
                  Tracking ID: #{submittedId}
                </div>
              )}
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Your civic report has been logged anonymously on CIVICLENS AI.
                Track its status and resolution evidence anytime on the public
                monitoring feed.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button variant="hero" onClick={() => navigate("/")}>
                  View Public Feed
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSubmitted(false);
                    setSubmittedId("");
                    setFullIssueId("");
                    setTitle("");
                    setDescription("");
                    setCategory("");
                    setLocation(null);
                    setImages([]);
                    setVideo(null);
                  }}
                >
                  Submit Another
                </Button>
              </div>
            </Card>

            {/* AI Analysis panel — available immediately after submission */}
            <HybridAnalysisPanel
              report={analysisInput}
              issueId={fullIssueId || undefined}
            />
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8 lg:py-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-5xl"
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mb-4 -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Monitoring Feed
          </Button>

          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              CIVICLENS AI • Anonymous Intake
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-foreground sm:text-4xl">
              Report a Civic Issue
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Pin the exact location, describe the impact, and attach visual
              evidence. No account or personal identifiers are required.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
            {/* Form Sections */}
            <div className="space-y-6 lg:col-span-8">
              {/* 1. Details */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="border-b border-border/60 pb-4">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <FileText className="h-4 w-4 text-accent" />
                    1. Issue Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  <div className="space-y-2">
                    <Label htmlFor="title">Issue Title *</Label>
                    <Input
                      id="title"
                      placeholder="e.g., Broken streetlight near Main Library entrance"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={errors.title ? "border-destructive" : ""}
                    />
                    {errors.title && (
                      <p className="text-xs text-destructive">{errors.title}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select
                      value={category}
                      onValueChange={(v) => setCategory(v as IssueCategory)}
                    >
                      <SelectTrigger
                        className={errors.category ? "border-destructive" : ""}
                      >
                        <SelectValue placeholder="Select civic category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.category && (
                      <p className="text-xs text-destructive">
                        {errors.category}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Detailed Description *</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe what happened, when it started, and who or what is impacted..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={5}
                      className={errors.description ? "border-destructive" : ""}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      {errors.description ? (
                        <p className="text-destructive">{errors.description}</p>
                      ) : (
                        <span>Minimum 20 characters</span>
                      )}
                      <span>{description.length}/2000</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 2. Location */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <MapPin className="h-4 w-4 text-accent" />
                    2. Issue Location *
                  </CardTitle>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={requestLiveLocation}
                    disabled={isLocating}
                    className="gap-1.5"
                  >
                    <Crosshair className="h-3.5 w-3.5 text-accent" />
                    {isLocating ? "Detecting GPS..." : "Use Current Location"}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3 pt-5">
                  <MapPicker
                    location={location}
                    onLocationChange={setLocation}
                    className="h-[300px]"
                  />

                  {location && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                      <span className="font-medium text-foreground">
                        {location.address || "Pinned coordinates"}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                      </span>
                    </div>
                  )}

                  {errors.location && (
                    <p className="text-xs text-destructive">
                      {errors.location}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* 3. Visual Evidence */}
              <Card className="border-border/90 shadow-sm">
                <CardHeader className="border-b border-border/60 pb-4">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Camera className="h-4 w-4 text-accent" />
                    3. Photos & Video Evidence (Optional)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <MediaUploader
                    images={images}
                    video={video}
                    onImagesChange={setImages}
                    onVideoChange={setVideo}
                  />
                </CardContent>
              </Card>

              {/* Submit Bar */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="submit"
                  variant="hero"
                  size="lg"
                  disabled={isSubmitting}
                  className="flex-1 font-semibold"
                >
                  {isSubmitting ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Submitting Report...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Anonymously
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => navigate("/")}
                >
                  Cancel
                </Button>
              </div>
            </div>

            {/* Right Guidance Sidebar */}
            <div className="space-y-5 lg:col-span-4">
              <div className="sticky top-24 space-y-5">
                <Card className="border-border/90 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Submission Checklist
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {checklist.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2.5 text-xs"
                      >
                        <div
                          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border ${
                            item.done
                              ? "border-status-resolved bg-status-resolved text-white"
                              : "border-border bg-muted text-muted-foreground"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </div>
                        <span
                          className={
                            item.done
                              ? "font-medium text-foreground"
                              : "text-muted-foreground"
                          }
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-accent/25 bg-secondary/40 shadow-sm">
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-accent" />
                      Privacy & Accountability
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      CIVICLENS AI never collects names, emails, or device
                      identifiers on public issue reports. Every report receives
                      a public tracking ID and verifiable resolution timeline.
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-secondary-foreground">
                      <Lock className="h-3.5 w-3.5" />
                      Encrypted submission channel
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
};

export default ReportIssuePage;
