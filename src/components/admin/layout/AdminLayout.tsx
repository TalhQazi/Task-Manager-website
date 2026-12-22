import { ReactNode, useState, useEffect, createContext, useContext } from "react";
import { useLocation } from "react-router-dom";
import { useSocket } from "@/contexts/SocketContext";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getAuthState } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { TaskBlaster } from "@/components/shared/TaskBlaster";

// Context to share header height across components
const HeaderHeightContext = createContext<number>(180);

function computeHeaderHeight(width: number): number {
  if (width < 640) return 144;
  if (width < 768) return 160;
  if (width < 1024) return 168;
  if (width < 1536) return 180;
  return 240;
}

export function useHeaderHeight() {
  return useContext(HeaderHeightContext);
}

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const auth = getAuthState();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(() => {
    if (typeof window === "undefined") return 180;
    return computeHeaderHeight(window.innerWidth);
  });
  const [pageKey, setPageKey] = useState(0);

  const [headerKey, setHeaderKey] = useState(0);

  // Keep layout padding in sync with responsive header heights (144 / 160 / 168 / 180 / 240)
  useEffect(() => {
    const updateHeaderHeight = () => {
      setHeaderHeight(computeHeaderHeight(window.innerWidth));
    };
    updateHeaderHeight();
    window.addEventListener("resize", updateHeaderHeight);
    return () => window.removeEventListener("resize", updateHeaderHeight);
  }, []);

  // Trigger page transition animation on route change
  useEffect(() => {
    setPageKey(prev => prev + 1);
  }, [location.pathname]);

  // Listen for header settings updates to force re-render
  useEffect(() => {
    const handleUpdate = () => {
      setHeaderKey(prev => prev + 1);
    };
    window.addEventListener("header-settings-updated", handleUpdate);
    return () => window.removeEventListener("header-settings-updated", handleUpdate);
  }, []);

  // Socket notifications listener
  useEffect(() => {
    if (!socket) return;

    const handleNotification = (data: any) => {
      // Check if this notification is for me
      const me = String(auth.username || "").trim();
      const myName = String(auth.name || "").trim();
      const myRole = String(auth.role || "").trim();
      const recipients = String(data.recipient || "").split(",").map(s => s.trim());

      const isForMe = recipients.includes(me) ||
                      (myName && recipients.includes(myName)) ||
                      recipients.includes(myRole) ||
                      myRole === "super-admin" ||
                      myRole === "admin";

      if (isForMe) {
        // Refresh notifications count
        queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
        
        // Determine where to navigate when clicking "View"
        let link = "/admin/notifications";
        const direct = String(data.meta?.link || "").trim();
        const resourceType = String(data.meta?.resourceType || "").toLowerCase().trim();
        const resourceId = String(data.meta?.resourceId || "").trim();

        if (resourceType === "task" || resourceType === "task comment") {
          link = resourceId ? `/admin/tasks?view=${encodeURIComponent(resourceId)}` : "/admin/tasks";
        } else if (resourceType === "project" || resourceType === "project comment") {
          link = resourceId ? `/admin/tasks?projectView=${encodeURIComponent(resourceId)}` : "/admin/tasks";
        } else if (direct) {
          if (direct.includes("/tasks/")) {
            const match = direct.match(/\/tasks\/([a-f0-9]+)/i);
            link = match ? `/admin/tasks?view=${match[1]}` : "/admin/tasks";
          } else {
            link = direct;
          }
        }
        
        // Show toast
        // toast(data.title || "New Notification", {
        //   description: data.content || data.message,
        //   action: {
        //     label: "View",
        //     onClick: () => navigate(link)
        //   }
        // });
      }
    };

    socket.on("new-notification", handleNotification);
    return () => {
      socket.off("new-notification", handleNotification);
    };
  }, [socket, auth, queryClient, navigate]);

  return (
    <HeaderHeightContext.Provider value={headerHeight}>
      <div 
        className="min-h-screen overflow-x-hidden flex flex-col bg-[var(--tb-dashboard-bg)]" 
        style={{ 
          paddingTop: `${headerHeight}px`, 
          '--header-height': `${headerHeight}px`,
          backgroundColor: 'var(--tb-dashboard-bg)'
        } as React.CSSProperties}
      >
        <Header key={headerKey} onMenuClick={() => setMobileSidebarOpen(true)} />
        

        <div className="flex flex-1 items-start relative w-full min-w-0">
          <div className="hidden lg:block fixed left-0 z-40 w-56 border-r border-white/5 shadow-2xl transition-all duration-300" style={{ top: `${headerHeight}px`, height: `calc(100vh - ${headerHeight}px)` } as React.CSSProperties}>
            <Sidebar />
          </div>

          <main className={cn("flex-1 px-3 sm:px-5 lg:px-6 2xl:px-8 py-4 sm:py-5 lg:py-6 transition-all duration-300 min-w-0 w-full min-h-[calc(100vh-var(--header-height,180px))] flex flex-col overflow-x-hidden", "lg:ml-56")}>
            <div key={pageKey} className="w-full max-w-[1600px] mx-auto animate-page-enter flex-1 flex flex-col min-w-0 page-shell">
              {children}
            </div>
          </main>
        </div>

        <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
          <SheetContent side="left" className="p-0 w-[min(18rem,85vw)] max-w-[85vw]">
            <Sidebar mode="mobile" onNavigate={() => setMobileSidebarOpen(false)} />
          </SheetContent>
        </Sheet>

        {/* TaskBlaster overlay for celebrations */}
        <TaskBlaster />
      </div>
    </HeaderHeightContext.Provider>
  );
}