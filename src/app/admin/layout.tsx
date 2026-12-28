import type { Metadata } from "next";

// Cobre login e painel. É só orientação a buscadores; o acesso continua protegido pela sessão.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
