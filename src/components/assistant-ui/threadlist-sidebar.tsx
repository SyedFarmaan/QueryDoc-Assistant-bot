import * as React from "react";
import {MessagesSquare, Settings } from "lucide-react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "../ui/sidebar";
import { ThreadList } from "./thread-list";

export function ThreadListSidebar({
  threads = [],  // Prop for fetched threads
  onThreadSelect,
  selectedThreadId,
  onNewThread,
  isCreatingThread,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  threads: Array<{ id: string; title: string; updatedAt: string }>;
  onThreadSelect?: (id: string) => void;
  selectedThreadId?: string | null;
  onNewThread?: () => void;
  isCreatingThread?: boolean;
}) {
  return (
    <Sidebar {...props}>
      <SidebarHeader className="aui-sidebar-header mb-2 border-b">
        <div className="aui-sidebar-header-content flex items-center justify-between">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link
                  href="/"
                  rel="noopener noreferrer"
                >
                  <div className="aui-sidebar-header-icon-wrapper flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    {/* <MessagesSquare className="aui-sidebar-header-icon size-4" /> */}
                    <img src={"/images/bala-pic.jpg"} className="rounded-lg" width={32} loading="eager" height={32} alt="Balakrishnan" />
                  </div>
                  <div className="aui-sidebar-header-heading mr-6 flex flex-col gap-0.5 leading-none">
                    <span className="aui-sidebar-header-title font-semibold">
                      Talk to Balakrishnan
                    </span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarHeader>
      <SidebarContent className="aui-sidebar-content px-2">
        {/* <ThreadList /> */}
        <ThreadList 
          threads={threads}
          onThreadSelect={onThreadSelect}
          selectedThreadId={selectedThreadId}
          onNewThread={onNewThread}
          isCreatingThread={isCreatingThread}
        />
      </SidebarContent>
      <SidebarRail />
      {/* <SidebarFooter className="aui-sidebar-footer border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/settings">
                <div className="aui-sidebar-footer-icon-wrapper flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Settings className="aui-sidebar-footer-icon size-4" />
                </div>
                <div className="aui-sidebar-footer-heading flex flex-col gap-0.5 leading-none">
                  <span className="aui-sidebar-footer-title font-semibold">
                    Settings
                  </span>
                  <span>Profile & Account</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>          
        </SidebarMenu>
      </SidebarFooter> */}
    </Sidebar>
  );
}
