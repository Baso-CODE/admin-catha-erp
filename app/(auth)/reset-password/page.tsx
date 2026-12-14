import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";
export const metadata:Metadata={title:"Reset Password | Catha ERP",referrer:"no-referrer",robots:{index:false,follow:false}};
export default function Page(){return <main className="min-h-screen flex items-center justify-center p-4 bg-background"><ResetPasswordForm/></main>;}
