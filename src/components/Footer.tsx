import Link from "next/link";

export default function Footer() {
  return (
    <footer className="flex p-4 text-center justify-between text-sm text-gray-500 border-t mt-auto">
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
