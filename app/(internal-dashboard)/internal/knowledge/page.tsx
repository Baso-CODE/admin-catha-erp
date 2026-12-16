import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireInternalUser } from '@/app/lib/auth/require-internal-user';
import { KnowledgePageClient } from './knowledge-page-client';
export const metadata: Metadata = { title: 'Documents & Knowledge Base' };
export default async function KnowledgePage(){
 const user=await requireInternalUser();
 if(!user.permissions.includes('knowledge.read')||user.roles.includes('CLIENT'))redirect('/internal');
 return <KnowledgePageClient canWrite={user.permissions.includes('knowledge.write')} canArchive={user.permissions.includes('knowledge.archive')} canManage={user.roles.includes('OWNER')&&user.permissions.includes('knowledge.write')}/>;
}
