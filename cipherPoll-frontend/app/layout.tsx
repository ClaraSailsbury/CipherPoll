import "./globals.css";
import { Navigation } from "@/components/Navigation";

export const metadata = {
  title: "CipherPoll - Encrypted Voting, Decrypted Truth",
  description: "Privacy-preserving voting platform powered by Zama FHEVM",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navigation />
        <main>{children}</main>
      </body>
    </html>
  );
}

