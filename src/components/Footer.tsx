import Link from "next/link";

export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 text-center text-sm text-gray-500 sm:py-3">
        <div className="flex w-full flex-col items-center justify-center gap-1 sm:flex-row sm:justify-between">
          <p className="order-2 sm:order-1">&copy; {new Date().getFullYear()} RMRL. All rights reserved.</p>
          <div className="order-1 flex flex-col items-center gap-1 sm:order-2 sm:flex-row sm:gap-4">
            <p className="text-center">Built with ❤️ by RMRL and a team from Build2Learn</p>            
          </div>
        </div>
      </div>
    </footer>
  );
}
