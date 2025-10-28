import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="cipher-card text-center max-w-md">
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <h2 className="text-2xl mb-4">Page Not Found</h2>
        <p className="text-gray-400 mb-6">
          The page you are looking for does not exist.
        </p>
        <Link href="/" className="cipher-button inline-block">
          Return Home
        </Link>
      </div>
    </div>
  );
}

