import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Compass, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Compass className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Error 404
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-foreground">
            Page Not Found
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The CIVICLENS AI route you requested could not be located.
          </p>
          <Link to="/" className="mt-6 inline-block">
            <Button variant="hero" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Return to Monitoring Feed
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
