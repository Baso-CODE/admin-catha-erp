import {apiClient} from '@/lib/api';
export type ProofStatus='PENDING'|'APPROVED'|'REVISION_REQUIRED'|'WITHDRAWN';
export type ProofDecision=Exclude<ProofStatus,'PENDING'>;
export type ProofAsset={fileName:string;mimeType:string;sizeBytes:number;sha256:string};
export type ProofHandoff={approval:{status:string;feedback:string|null;respondedAt:string|null};deliverable:{name:string;version:string};createdAt:string};
export type ProofRevision={id:string;version:number;status:ProofStatus;reviewerName:string|null;reviewerAssignedAt:string|null;reviewerRevision:number;content:string;submittedByName:string;submittedAt:string;decidedByName:string|null;decidedAt:string|null;feedback:string|null;asset:ProofAsset|null;handoff:ProofHandoff|null};
export type ProofCatalog={latest:ProofRevision|null;rows:ProofRevision[];page:number;hasMore:boolean;canSubmit:boolean;canReview:boolean;canWithdraw:boolean;canHandoff:boolean;canAssignReviewer:boolean};
export type ProofAnnotation={id:string;x:number;y:number;comment:string;createdByName:string;createdAt:string;resolvedAt:string|null;resolvedByName:string|null};
export type AnnotationCatalog={rows:ProofAnnotation[];canAnnotate:boolean;reviewerRevision:number};
type Response<T>={success:boolean;data:T};
const base=(id:string)=>`/tasks/${encodeURIComponent(id)}/proofs`;
export type ProofReviewerOptions={rows:{id:string;name:string}[];version:number;reviewerRevision:number;currentReviewerId:string|null};
export const proofService={
 async reviewers(id:string,signal?:AbortSignal){return (await apiClient<Response<ProofReviewerOptions>>(`${base(id)}/reviewers`,{signal,cache:'no-store'})).data;},
 async assignReviewer(id:string,expectedVersion:number,expectedReviewerRevision:number,reviewerId:string|null){return (await apiClient<Response<ProofRevision>>(`${base(id)}/reviewer`,{method:'PATCH',body:{expectedVersion,expectedReviewerRevision,reviewerId}})).data;},
 async handoff(id:string,expectedVersion:number,name:string,message:string){return (await apiClient<Response<{version:number;status:string}>>(`${base(id)}/handoff`,{method:'POST',body:{expectedVersion,name,message}})).data;},
 async list(id:string,page:number,signal?:AbortSignal){return (await apiClient<Response<ProofCatalog>>(`${base(id)}?page=${page}`,{signal,cache:'no-store'})).data;},
 async submit(id:string,expectedVersion:number,content:string,file?:File|null){if(!file)return (await apiClient<Response<ProofRevision>>(base(id),{method:'POST',body:{expectedVersion,content}})).data;const form=new FormData();form.append('expectedVersion',String(expectedVersion));form.append('content',content);form.append('file',file);return (await apiClient<Response<ProofRevision>>(`${base(id)}/file`,{method:'POST',body:form})).data;},
 async decide(id:string,expectedVersion:number,expectedReviewerRevision:number,decision:ProofDecision,feedback:string|null){return (await apiClient<Response<ProofRevision>>(`${base(id)}/decision`,{method:'PATCH',body:{expectedVersion,expectedReviewerRevision,decision,feedback}})).data;},
 async asset(id:string,version:number,signal?:AbortSignal){return (await apiClient<Response<ProofAsset&{base64:string}>>(`${base(id)}/${version}/asset`,{signal,cache:'no-store'})).data;},
 async annotations(id:string,version:number,signal?:AbortSignal){return (await apiClient<Response<AnnotationCatalog>>(`${base(id)}/${version}/annotations`,{signal,cache:'no-store'})).data;},
 async annotate(id:string,version:number,expectedReviewerRevision:number,x:number,y:number,comment:string){return (await apiClient<Response<ProofAnnotation>>(`${base(id)}/${version}/annotations`,{method:'POST',body:{expectedReviewerRevision,x,y,comment}})).data;},
 async resolve(id:string,version:number,expectedReviewerRevision:number,annotationId:string){return (await apiClient<Response<ProofAnnotation>>(`${base(id)}/${version}/annotations/${encodeURIComponent(annotationId)}`,{method:'PATCH',body:{expectedReviewerRevision,resolve:true}})).data;}
};
