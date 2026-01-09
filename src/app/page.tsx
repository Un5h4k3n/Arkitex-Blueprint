import { BrandLogo } from '@/components/brand/brand-logo';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground relative">
      {/* Theme Toggle - Top Right */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      
      <main className="flex flex-col items-center gap-8 p-10 text-center">
        <BrandLogo width={200} height={60} className="mb-8" />
        
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl text-primary">
          Arkitex Blueprint
        </h1>
        
        <p className="max-w-2xl text-lg text-muted-foreground">
          Advanced B2B SaaS Architecture for Modern Enterprises.
          Scalable, Secure, and AI-Powered.
        </p>

        <div className="flex gap-4 mt-8">
          <Button asChild size="lg">
            <Link href="/sign-in">Get Started</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/dashboard">View Dashboard</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
