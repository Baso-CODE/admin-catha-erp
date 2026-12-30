import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SecuritySessions } from "@/components/security-sessions";
import { InternalPasswordForm } from "@/components/internal-password-form";
export default function SecurityPage() { return <div className="space-y-6"><div className="flex justify-end"><Button asChild variant="outline" size="sm"><Link href="/internal/user-guide/support-security#ubah-password" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button></div><InternalPasswordForm/><SecuritySessions /></div>; }
