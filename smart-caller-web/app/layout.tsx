import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { ClerkProvider } from "@clerk/nextjs";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { ChatbotWidget } from "@/components/ChatbotWidget";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SmartCaller AI | SaaS Dashboard",
  description: "Deploy AI voice agents for your business",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={inter.className} suppressHydrationWarning>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background text-foreground transition-colors duration-300">
              {/* Sidebar for Desktop */}
              <div className="hidden lg:block w-72 flex-shrink-0 border-r border-border overflow-y-auto">
                 <Sidebar />
              </div>

              {/* Mobile Header */}
              <header className="lg:hidden h-16 w-full flex items-center justify-between px-6 border-b border-border bg-background/85 backdrop-blur-md z-40 sticky top-0 flex-shrink-0">
                 <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-md shadow-indigo-500/10" />
                    <span className="text-xl font-bold tracking-tight text-foreground uppercase">Smart<span className="text-indigo-500">Caller</span></span>
                 </div>
                 {/* Use Dialog for Mobile Menu */}
                 <Dialog>
                    <DialogTrigger asChild>
                       <Button suppressHydrationWarning variant="ghost" className="h-10 w-10 p-0 text-muted-foreground hover:text-foreground rounded-xl">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16m-7 6h7" /></svg>
                       </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[280px] p-0 left-0 translate-x-0 h-screen mt-0 rounded-none bg-background border-r border-border outline-none">
                       <DialogHeader className="sr-only"><DialogTitle>Navigation Menu</DialogTitle><DialogDescription>Select a workspace module</DialogDescription></DialogHeader>
                       <Sidebar />
                    </DialogContent>
                 </Dialog>
              </header>

              {/* Main Content Area */}
              <main className="flex-1 relative bg-muted/20 overflow-y-auto scroll-smooth scrollbar-premium">
                <div className="min-h-full w-full">
                  {children}
                </div>
              </main>
            </div>
            <ChatbotWidget />
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

