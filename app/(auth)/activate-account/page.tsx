import type { Metadata } from "next";
import { ActivateAccountForm } from "./activate-account-form";
export const metadata:Metadata={title:"Activate Account | Catha ERP",referrer:"no-referrer",robots:{index:false,follow:false}};
export default function ActivateAccountPage(){return <main className="min-h-screen flex items-center justify-center p-4 bg-background"><ActivateAccountForm/></main>;}
