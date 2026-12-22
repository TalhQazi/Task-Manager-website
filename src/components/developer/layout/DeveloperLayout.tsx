import { ReactNode, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";

interface DeveloperLayoutProps {
  children: ReactNode;
}

export function DeveloperLayout({ children }: DeveloperLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#e6f0ff] pt-20 sm:pt-24 lg:pt-32 overflow-x-hidden">
      <Header onMenuClick={() => setMobileSidebarOpen(true)} />

      <div className="flex min-w-0">
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        <main className={cn("flex-1 min-h-[calc(100vh-8rem)] min-w-0 overflow-x-hidden", "lg:ml-56")}>
          <div className="w-full px-3 sm:px-4 lg:px-6 py-3 sm:py-4 animate-fade-in">{children}</div>
        </main>
      </div>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar mode="mobile" onNavigate={() => setMobileSidebarOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
