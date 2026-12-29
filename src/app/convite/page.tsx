import { InvitationForm } from "./invitation-form";
import "@/styles/login.css";
import "./invitation.css";

export const metadata = { title: "Definir senha — Raízes de Aruanda", referrer: "no-referrer" as const, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function InvitationPage() { return <InvitationForm />; }
