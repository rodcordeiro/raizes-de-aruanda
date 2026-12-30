import { InvitationForm } from "./invitation-form";
import "@/styles/login.css";
import "./invitation.css";

export const metadata = { title: "Definir senha — Raízes de Aruanda", referrer: "no-referrer" as const, robots: { index: false, follow: false } };
// Gerada no build: renderizada por pedido, o Next grava a URL completa, com o código do convite, no HTML.
export const dynamic = "force-static";
export default function InvitationPage() { return <InvitationForm />; }
