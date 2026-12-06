"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { EditorContent, useEditor, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { Node, type Editor } from "@tiptap/core";
import { Fragment } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import { TableKit } from "@tiptap/extension-table";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import type { TaskAttachmentItem } from "@/app/services/task.service";
import StarterKit from "@tiptap/starter-kit";
import { Button } from "@/components/ui/button";
import { briefPlainText, normalizeBriefDocument, validBriefLink, isBriefImageType, MAX_TABLE_ROWS, MAX_TABLE_COLS, MAX_IMAGES, type BriefNode } from "./brief-document";

const documentClass = "min-w-0 break-words text-sm leading-7 [overflow-wrap:anywhere] [&_p]:min-h-7 [&_p]:whitespace-pre-wrap [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_hr]:my-4 [&_a]:underline [&_a]:underline-offset-2 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-1 [&_li[data-type=taskItem]]:flex [&_li[data-type=taskItem]]:gap-2 [&_li[data-type=taskItem]>label]:shrink-0 [&_li[data-type=taskItem]>div]:min-w-0 [&_li[data-type=taskItem]>div]:flex-1 [&_table]:w-full [&_table]:min-w-[360px] [&_table]:table-fixed [&_table]:border-collapse [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-muted [&_th]:p-2 [&_.tableWrapper]:overflow-x-auto";

const AttachmentContext = createContext<readonly TaskAttachmentItem[]>([]);
function imageSource(item: TaskAttachmentItem | undefined): string | null {
  return item && isBriefImageType(item.fileType) && validBriefLink(item.fileUrl) && new URL(item.fileUrl).protocol === 'https:' ? item.fileUrl : null;
}
function AttachmentFigure({ id, alt, attachments }: {id:unknown; alt:unknown; attachments:readonly TaskAttachmentItem[]}) {
  const item=attachments.find(a=>a.id===id);
  const src=imageSource(item);
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src]);
  if(!src || failed) return <div className="my-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground">Gambar attachment tidak tersedia. Hapus blok ini atau pilih attachment lain.</div>;
  return <figure className="my-3 min-w-0 rounded-md border p-2"><img src={src} alt={typeof alt==='string'&&alt?alt:item?.fileName??'Gambar attachment'} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)} className="mx-auto max-h-[32rem] max-w-full rounded object-contain"/><figcaption className="break-words text-xs text-muted-foreground">{item?.fileName}</figcaption></figure>;
}
function AttachmentNodeView({node, selected}:NodeViewProps){
  const attachments=useContext(AttachmentContext);
  return <NodeViewWrapper className={selected?'rounded ring-2 ring-ring':''} contentEditable={false}><AttachmentFigure id={node.attrs.attachmentId} alt={node.attrs.alt} attachments={attachments}/></NodeViewWrapper>;
}
const TaskImage=Node.create({
  name:'taskImage', group:'block', atom:true, selectable:true, draggable:false,
  addAttributes(){return {attachmentId:{default:null,rendered:false},alt:{default:null,rendered:false}};},
  // Deliberately do not import attachment nodes from arbitrary clipboard HTML.
  parseHTML(){return [];},
  renderHTML(){return ['figure',{'data-task-image':'true'},'Gambar attachment'];},
  addNodeView(){return ReactNodeViewRenderer(AttachmentNodeView);},
});
function moveTopBlock(editor:Editor, direction:-1|1){
  const {doc,selection}=editor.state;
  const index=selection.$from.index(0);
  const target=index+direction;
  if(index>=doc.childCount||target<0||target>=doc.childCount||(!selection.empty&&selection.$to.depth>0&&selection.$to.index(0)!==index))return false;
  const low=Math.min(index,target), high=Math.max(index,target);
  let offset=0; for(let i=0;i<low;i++)offset+=doc.child(i).nodeSize;
  const a=doc.child(low), b=doc.child(high);
  const tr=editor.state.tr.replaceWith(offset,offset+a.nodeSize+b.nodeSize,Fragment.fromArray([b,a]));
  const moved=direction===-1?offset:offset+b.nodeSize;
  tr.setSelection(Selection.near(tr.doc.resolve(moved),1));
  editor.view.dispatch(tr.scrollIntoView()); editor.view.focus(); return true;
}
function slashRange(editor:Editor){
  const {$from,empty}=editor.state.selection;
  if(!empty||$from.depth!==1||$from.parent.type.name!=='paragraph'||$from.parentOffset!==$from.parent.content.size)return null;
  const value=$from.parent.textContent;
  if(!/^\/[a-zA-Z ]{0,24}$/.test(value)||$from.parent.content.size!==value.length)return null;
  return {from:$from.start(),to:$from.pos,query:value.slice(1).toLowerCase()};
}
export function RichBriefEditor({ initial, disabled, onChange, attachments }: {initial: BriefNode; disabled:boolean; onChange:(doc:BriefNode)=>void; attachments:readonly TaskAttachmentItem[]}) {
  const [linkError,setLinkError]=useState("");
  const [imageId,setImageId]=useState("");
  const [slashDismissed,setSlashDismissed]=useState("");
  const editor=useEditor({
    extensions:[StarterKit.configure({heading:{levels:[1,2,3]},code:false,codeBlock:false,link:{openOnClick:false,autolink:false,linkOnPaste:false,isAllowedUri:url=>validBriefLink(url)}}), TableKit.configure({table:{resizable:false}}), TaskList, TaskItem.configure({nested:true}), TaskImage],
    content:initial,
    immediatelyRender:false,
    shouldRerenderOnTransaction:true,
    editable:!disabled,
    editorProps:{attributes:{class:`${documentClass} min-h-60 px-3 py-3 outline-none`,role:'textbox','aria-multiline':'true','aria-label':'Editor brief'}},
    onUpdate:({editor})=>onChange(editor.getJSON() as BriefNode),
  });
  useEffect(()=>{editor?.setEditable(!disabled,false);},[editor,disabled]);
  if(!editor) return <p role="status" className="text-sm text-muted-foreground">Memuat editor...</p>;
  const tools=[
    {label:'Paragraf',short:'P',active:editor.isActive('paragraph'),run:()=>editor.chain().focus().setParagraph().run()},
    ...([1,2,3] as const).map(level=>({label:`Heading ${level}`,short:`H${level}`,active:editor.isActive('heading',{level}),run:()=>editor.chain().focus().toggleHeading({level}).run()})),
    {label:'Bold',short:'B',active:editor.isActive('bold'),run:()=>editor.chain().focus().toggleBold().run()},
    {label:'Italic',short:'I',active:editor.isActive('italic'),run:()=>editor.chain().focus().toggleItalic().run()},
    {label:'Underline',short:'U',active:editor.isActive('underline'),run:()=>editor.chain().focus().toggleUnderline().run()},
    {label:'Strikethrough',short:'S̶',active:editor.isActive('strike'),run:()=>editor.chain().focus().toggleStrike().run()},
    {label:'Bullet list',short:'• List',active:editor.isActive('bulletList'),run:()=>editor.chain().focus().toggleBulletList().run()},
    {label:'Numbered list',short:'1. List',active:editor.isActive('orderedList'),run:()=>editor.chain().focus().toggleOrderedList().run()},
    {label:'Quote',short:'Quote',active:editor.isActive('blockquote'),run:()=>editor.chain().focus().toggleBlockquote().run()},
    {label:'Checklist block',short:'Checklist',active:editor.isActive('taskList'),run:()=>editor.chain().focus().toggleTaskList().run()},
    {label:'Divider',short:'—',active:false,run:()=>editor.chain().focus().setHorizontalRule().run()},
  ];
  const changeLink=()=>{
    setLinkError('');
    const input=window.prompt('URL hyperlink (HTTP/HTTPS). Kosongkan untuk menghapus.',editor.getAttributes('link').href??'');
    if(input===null)return;
    if(!input.trim()){editor.chain().focus().extendMarkRange('link').unsetLink().run();return;}
    if(!validBriefLink(input.trim())){setLinkError('URL hyperlink tidak valid.');return;}
    if(editor.state.selection.empty && !editor.isActive('link')){setLinkError('Pilih teks yang akan diberi hyperlink terlebih dahulu.');return;}
    editor.chain().focus().extendMarkRange('link').setLink({href:input.trim()}).run();
  };
  const topIndex=editor.state.selection.$from.index(0);
  const topLevel=editor.state.selection.$from.depth<=1;
  const activeTable=editor.isActive('table');
  const tableNode=activeTable&&topIndex<editor.state.doc.childCount?editor.state.doc.child(topIndex):null;
  const imageOptions=attachments.filter(a=>imageSource(a)!==null);
  let imageCount=0; editor.state.doc.descendants(n=>{if(n.type.name==='taskImage')imageCount++;});
  const insertTable=()=>topLevel&&!activeTable&&editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run();
  const insertImage=()=>{
    if(!topLevel||imageCount>=MAX_IMAGES||!imageOptions.some(a=>a.id===imageId))return false;
    return editor.chain().focus().insertContent({type:'taskImage',attrs:{attachmentId:imageId}}).run();
  };
  const slash=slashRange(editor);
  const slashKey=slash?`${slash.from}:${slash.query}`:'';
  const slashTools=[
    {name:'Paragraph',run:()=>editor.chain().focus().setParagraph().run()},
    {name:'Heading 1',run:()=>editor.chain().focus().setHeading({level:1}).run()},
    {name:'Heading 2',run:()=>editor.chain().focus().setHeading({level:2}).run()},
    {name:'Heading 3',run:()=>editor.chain().focus().setHeading({level:3}).run()},
    {name:'Bullet list',run:()=>editor.chain().focus().toggleBulletList().run()},
    {name:'Numbered list',run:()=>editor.chain().focus().toggleOrderedList().run()},
    {name:'Checklist',run:()=>editor.chain().focus().toggleTaskList().run()},
    {name:'Quote',run:()=>editor.chain().focus().toggleBlockquote().run()},
    {name:'Divider',run:()=>editor.chain().focus().setHorizontalRule().run()},
    {name:'Table',run:insertTable},
    ...(imageOptions.some(a=>a.id===imageId)&&imageCount<MAX_IMAGES?[{name:'Image',run:insertImage}]:[]),
  ].filter(t=>!slash||t.name.toLowerCase().includes(slash.query));
  const runSlash=(run:()=>boolean)=>{
    const range=slashRange(editor);if(disabled||!range)return;
    editor.chain().focus().deleteRange({from:range.from,to:range.to}).run();
    run(); setSlashDismissed('');
  };
  return <AttachmentContext.Provider value={attachments}><div className="min-w-0 rounded-md border focus-within:ring-1 focus-within:ring-ring" onKeyDown={e=>{if(e.key==='Escape'&&slash&&slashKey!==slashDismissed){e.stopPropagation();e.preventDefault();setSlashDismissed(slashKey);}}}>
    <div role="group" aria-label="Format brief" className="flex flex-wrap gap-1 border-b bg-muted/30 p-2">
      {tools.map(t=><Button key={t.label} type="button" size="sm" variant={t.active?'secondary':'ghost'} aria-label={t.label} aria-pressed={t.active} title={t.label} disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={t.run}>{t.short}</Button>)}
      <Button type="button" size="sm" variant={editor.isActive('link')?'secondary':'ghost'} aria-label="Hyperlink" aria-pressed={editor.isActive('link')} disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={changeLink}>Link</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled||!editor.can().undo()} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().undo().run()}>Undo</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled||!editor.can().redo()} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().redo().run()}>Redo</Button>
    </div>
    <div role="group" aria-label="Blok lanjutan" className="flex flex-wrap items-center gap-1 border-b p-2">
      <Button type="button" size="sm" variant="outline" disabled={disabled||!topLevel||activeTable} onMouseDown={e=>e.preventDefault()} onClick={insertTable}>Tabel 3×3</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled||topIndex<=0||topIndex>=editor.state.doc.childCount} onMouseDown={e=>e.preventDefault()} onClick={()=>moveTopBlock(editor,-1)}>Pindah atas</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled||topIndex>=editor.state.doc.childCount-1} onMouseDown={e=>e.preventDefault()} onClick={()=>moveTopBlock(editor,1)}>Pindah bawah</Button>
      <label className="flex min-w-0 flex-1 items-center gap-2 text-xs"><span className="sr-only">Gambar attachment</span><select className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1.5 text-sm" value={imageId} disabled={disabled} onChange={e=>setImageId(e.target.value)}><option value="">Pilih gambar attachment</option>{imageOptions.map(a=><option key={a.id} value={a.id}>{a.fileName}</option>)}</select></label>
      <Button type="button" size="sm" variant="outline" disabled={disabled||!topLevel||!imageOptions.some(a=>a.id===imageId)||imageCount>=MAX_IMAGES} onMouseDown={e=>e.preventDefault()} onClick={insertImage}>Sisipkan gambar</Button>
      {activeTable&&tableNode?.type.name==='table'&&<div role="group" aria-label="Edit tabel" className="flex w-full flex-wrap gap-1 pt-1">
        <Button type="button" size="sm" variant="ghost" disabled={disabled||tableNode.childCount>=MAX_TABLE_ROWS} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().addRowAfter().run()}>+ Baris</Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled||tableNode.childCount<=1} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().deleteRow().run()}>− Baris</Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled||tableNode.firstChild!.childCount>=MAX_TABLE_COLS} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().addColumnAfter().run()}>+ Kolom</Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled||tableNode.firstChild!.childCount<=1} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().deleteColumn().run()}>− Kolom</Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().deleteTable().run()}>Hapus tabel</Button>
      </div>}
      <p className="w-full text-xs text-muted-foreground">Ketik / di paragraf kosong untuk perintah blok. Upload gambar melalui Attachments, lalu buka ulang editor. Maks. 20 blok gambar.</p>
    </div>
    {slash&&slashKey!==slashDismissed&&!disabled&&<div role="group" aria-label="Slash commands" className="flex flex-wrap gap-1 border-b bg-muted/30 p-2"><span className="w-full text-xs text-muted-foreground">Perintah blok /{slash.query}</span>{slashTools.length?slashTools.map(t=><Button key={t.name} type="button" variant="outline" size="sm" onMouseDown={e=>e.preventDefault()} onClick={()=>runSlash(t.run)}>{t.name}</Button>):<p className="text-xs">Tidak ada perintah yang cocok.</p>}<Button type="button" size="sm" variant="ghost" onMouseDown={e=>e.preventDefault()} onClick={()=>setSlashDismissed(slashKey)}>Tutup</Button></div>}
    {linkError&&<p role="alert" className="px-3 pt-2 text-xs text-destructive">{linkError}</p>}
    <EditorContent editor={editor}/>
  </div></AttachmentContext.Provider>;
}
function renderNode(node:BriefNode,key:number,attachments:readonly TaskAttachmentItem[]):ReactNode {
  const children=(node.content??[]).map((child,i)=>renderNode(child,i,attachments));
  if(node.type==='text'||node.type==='hardBreak'){
    let value:ReactNode=node.type==='text'?node.text:<br/>;
    for(const mark of node.marks??[]){
      if(mark.type==='bold')value=<strong>{value}</strong>;
      if(mark.type==='italic')value=<em>{value}</em>;
      if(mark.type==='underline')value=<u>{value}</u>;
      if(mark.type==='strike')value=<s>{value}</s>;
      if(mark.type==='link'&&validBriefLink(mark.attrs?.href))value=<a href={mark.attrs.href} target="_blank" rel="noopener noreferrer">{value}</a>;
    }
    return <span key={key}>{value}</span>;
  }
  switch(node.type){
    case 'paragraph':return <p key={key}>{children.length?children:<br/>}</p>;
    case 'heading':return node.attrs?.level===1?<h1 key={key}>{children}</h1>:node.attrs?.level===2?<h2 key={key}>{children}</h2>:<h3 key={key}>{children}</h3>;
    case 'bulletList':return <ul key={key}>{children}</ul>;
    case 'orderedList':return <ol key={key} start={Number(node.attrs?.start??1)}>{children}</ol>;
    case 'listItem':return <li key={key}>{children}</li>;
    case 'blockquote':return <blockquote key={key}>{children}</blockquote>;
    case 'horizontalRule':return <hr key={key}/>;
    case 'taskList':return <ul key={key} data-type="taskList">{children}</ul>;
    case 'taskItem':return <li key={key} data-type="taskItem"><label><input type="checkbox" checked={node.attrs?.checked===true} disabled aria-label="Status checklist brief"/></label><div>{children}</div></li>;
    case 'table':return <div key={key} className="overflow-x-auto"><table><tbody>{children}</tbody></table></div>;
    case 'tableRow':return <tr key={key}>{children}</tr>;
    case 'tableHeader':return <th key={key} scope="col">{children}</th>;
    case 'tableCell':return <td key={key}>{children}</td>;
    case 'taskImage':return <AttachmentFigure key={key} id={node.attrs?.attachmentId} alt={node.attrs?.alt} attachments={attachments}/>;
    default:return <div key={key}>{children}</div>;
  }
}
export function RichBriefView({ document, fallback, attachments }: {document:unknown;fallback:string|null|undefined;attachments:readonly TaskAttachmentItem[]}) {
  let safe:BriefNode|null=null;
  try{safe=normalizeBriefDocument(document??null).document;}catch{/* Legacy fallback remains readable. */}
  return safe?<div className={documentClass}>{renderNode(safe,0,attachments)}</div>:<div className="min-w-0 whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">{fallback}</div>;
}
export function richBriefLength(doc:BriefNode):number{return briefPlainText(doc).length;}
