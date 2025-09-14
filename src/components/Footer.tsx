export default function Footer() {
  return (
    <footer className="flex p-4 text-center justify-between text-sm text-gray-500 border-t mt-auto">
      <p>&copy; {new Date().getFullYear()} RMRL. All rights reserved.</p>
      <p> Built with ❤️ by RMRL and a team from Build2Learn</p>
    </footer>
  );
}
