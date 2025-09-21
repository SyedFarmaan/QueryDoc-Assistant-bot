import Link from "next/link";

export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 flex h-[64px] items-center p-4 text-center justify-between text-sm text-gray-500 border-t bg-background">
      <p>&copy; {new Date().getFullYear()} RMRL. All rights reserved.</p>
      <div className="flex items-center gap-4">
        <p>Built with ❤️ by RMRL and a team from Build2Learn</p>
        <Link href="/about" className="underline hover:text-gray-700 dark:hover:text-gray-300">
          About Us
        </Link>
      </div>
    </footer>
  );
}
