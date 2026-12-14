import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";
export const metadata:Metadata={title:"Lupa Password | Catha ERP",referrer:"no-referrer",robots:{index:false,follow:false}};
export default function Page(){return <main className="min-h-screen flex items-center justify-center p-4 bg-background"><ForgotPasswordForm/></main>;}
