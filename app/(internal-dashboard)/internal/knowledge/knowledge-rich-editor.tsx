'use client';
import {useEffect,type ReactNode} from 'react';
import {useEditor,EditorContent} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {Button} from '@/components/ui/button';
import {normalizeRich,type RichNode} from './knowledge-rich-contract';

const layout='break-words text-sm leading-relaxed [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_p]:min-h-5 [&_p]:whitespace-pre-wrap [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_li]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_hr]:my-3 [&_h1]:whitespace-pre-wrap [&_h2]:whitespace-pre-wrap [&_h3]:whitespace-pre-wrap';
function render(n:RichNode,key:number):ReactNode{
 const children=n.content?.map((c,i)=>render(c,i));
 if(n.type==='text'||n.type==='hardBreak'){let text:ReactNode=n.type==='text'?n.text:<br/>;for(const mark of n.marks??[]){if(mark.type==='bold')text=<strong>{text}</strong>;else if(mark.type==='italic')text=<em>{text}</em>;else if(mark.type==='underline')text=<u>{text}</u>;else if(mark.type==='strike')text=<s>{text}</s>;}return <span key={key}>{text}</span>;}
 switch(n.type){case 'doc':return <div key={key} className="space-y-2">{children}</div>;case 'paragraph':return <p key={key}>{children}</p>;case 'heading':return n.attrs?.level===1?<h1 key={key}>{children}</h1>:n.attrs?.level===2?<h2 key={key}>{children}</h2>:<h3 key={key}>{children}</h3>;case 'bulletList':return <ul key={key}>{children}</ul>;case 'orderedList':return <ol key={key} start={n.attrs?.start??1}>{children}</ol>;case 'listItem':return <li key={key}>{children}</li>;case 'blockquote':return <blockquote key={key}>{children}</blockquote>;case 'horizontalRule':return <hr key={key}/>;default:return null;}
}
export function KnowledgeContent({content,richContent}:{content:string;richContent:unknown}){
 if(richContent==null)return <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{content||'Dokumen kosong.'}</div>;
 try{return <div className={layout}>{render(normalizeRich(richContent).document,0)}</div>;}catch{return <div className="space-y-2"><p role="status" className="text-xs text-muted-foreground">Format tidak didukung. Menampilkan salinan teks.</p><p className="whitespace-pre-wrap break-words text-sm">{content}</p></div>;}
}
export function KnowledgeRichEditor({initial,disabled,onChange,onInvalid}:{initial:RichNode;disabled:boolean;onChange:(doc:RichNode,plain:string)=>void;onInvalid:(error:string)=>void}){
 const editor=useEditor({immediatelyRender:false,extensions:[StarterKit.configure({heading:{levels:[1,2,3]},link:false,code:false,codeBlock:false})],content:initial,editable:!disabled,editorProps:{attributes:{'aria-label':'Isi rich text dokumen',class:'min-h-[260px] space-y-2 px-3 py-3 outline-none'}},onUpdate:({editor:e})=>{try{const v=normalizeRich(e.getJSON());onChange(v.document,v.plain);onInvalid('');}catch(err){onInvalid(err instanceof Error?err.message:'Isi tidak valid.');}}});
 useEffect(()=>{editor?.setEditable(!disabled,false);},[editor,disabled]);
 if(!editor)return <p role="status" className="text-sm text-muted-foreground">Memuat editor...</p>;
 const actions=[['Teks',()=>editor.chain().focus().setParagraph().run()],['H1',()=>editor.chain().focus().toggleHeading({level:1}).run()],['H2',()=>editor.chain().focus().toggleHeading({level:2}).run()],['H3',()=>editor.chain().focus().toggleHeading({level:3}).run()],['Bold',()=>editor.chain().focus().toggleBold().run()],['Italic',()=>editor.chain().focus().toggleItalic().run()],['Underline',()=>editor.chain().focus().toggleUnderline().run()],['Strike',()=>editor.chain().focus().toggleStrike().run()],['• List',()=>editor.chain().focus().toggleBulletList().run()],['1. List',()=>editor.chain().focus().toggleOrderedList().run()],['Quote',()=>editor.chain().focus().toggleBlockquote().run()],['Divider',()=>editor.chain().focus().setHorizontalRule().run()],['Undo',()=>editor.chain().focus().undo().run()],['Redo',()=>editor.chain().focus().redo().run()]] as const;
 return <div className="overflow-hidden rounded-md border bg-background"><div role="toolbar" aria-label="Format dokumen" className="flex flex-wrap gap-1 border-b p-2">{actions.map(([label,run])=><Button key={label} type="button" variant="ghost" size="sm" disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>{run();}}>{label}</Button>)}</div><div className={layout}><EditorContent editor={editor}/></div></div>;
}
