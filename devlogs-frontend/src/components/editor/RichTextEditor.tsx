"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { NodeSelection } from "@tiptap/pm/state";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import java from "highlight.js/lib/languages/java";
import python from "highlight.js/lib/languages/python";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import {
  Bold,
  Italic,
  Code,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  Undo2,
  Redo2,
  Link as LinkIcon,
  Unlink,
  ImagePlus,
  Video,
} from "lucide-react";
import { editorDocument } from "@/lib/article-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ArticleImage } from "./ArticleImage";
import { ArticleVideo } from "./ArticleVideo";
import MediaUploadDialog from "./MediaUploadDialog";
import MediaPickerDialog from "./MediaPickerDialog";
import type { MediaKind } from "@/services/media";

const languages = {
  javascript,
  typescript,
  java,
  python,
  css,
  html: xml,
  json,
  bash,
};
const lowlight = createLowlight(languages);

type Props = {
  initialContent: string;
  disabled: boolean;
  onReady: () => void;
  onChange: (html: string, empty: boolean, pristine: boolean) => void;
};

export default function RichTextEditor({
  initialContent,
  disabled,
  onReady,
  onChange,
}: Props) {
  const baseline = useRef("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [mediaDialog, setMediaDialog] = useState<"library" | "upload" | null>(
    null,
  );
  // Kept apart from the step, so a closing dialog does not change its wording.
  const [mediaKind, setMediaKind] = useState<MediaKind>("image");
  const [href, setHref] = useState("");
  const [linkError, setLinkError] = useState("");
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, protocols: ["http", "https", "mailto"] },
      }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: "plaintext" }),
      ArticleImage,
      ArticleVideo,
    ],
    content: editorDocument(initialContent),
    editable: !disabled,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Article content",
        "aria-multiline": "true",
        class: "min-h-96 px-5 py-6 sm:px-10",
        spellcheck: "true",
      },
    },
    onCreate: ({ editor }) => {
      baseline.current = editor.getHTML();
      onReady();
    },
    onUpdate: ({ editor }) => {
      // An article made of images or videos only is not empty.
      let hasMedia = false;
      editor.state.doc.descendants((node) => {
        if ([ArticleImage.name, ArticleVideo.name].includes(node.type.name))
          hasMedia = true;
      });
      onChange(
        editor.getHTML(),
        !editor.getText().trim() && !hasMedia,
        editor.getHTML() === baseline.current,
      );
    },
  });
  // Subscribe to transaction state so active toolbar buttons track selection.
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold"),
      italic: editor?.isActive("italic"),
      code: editor?.isActive("code"),
      bullet: editor?.isActive("bulletList"),
      ordered: editor?.isActive("orderedList"),
      quote: editor?.isActive("blockquote"),
      codeBlock: editor?.isActive("codeBlock"),
      link: editor?.isActive("link"),
      h1: editor?.isActive("heading", { level: 1 }),
      h2: editor?.isActive("heading", { level: 2 }),
      h3: editor?.isActive("heading", { level: 3 }),
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
      language: editor?.getAttributes("codeBlock").language as
        string | undefined,
    }),
  });
  // Set editable without changing content or resetting undo history.
  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);
  if (!editor)
    return (
      <div role="status" className="min-h-96 p-6 text-sm text-muted-foreground">
        Loading editor...
      </div>
    );
  const tools = [
    {
      label: "Bold (Ctrl+B)",
      icon: Bold,
      active: state?.bold,
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic (Ctrl+I)",
      icon: Italic,
      active: state?.italic,
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Inline code",
      icon: Code,
      active: state?.code,
      action: () => editor.chain().focus().toggleCode().run(),
    },
    {
      label: "Bullet list",
      icon: List,
      active: state?.bullet,
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      icon: ListOrdered,
      active: state?.ordered,
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Blockquote",
      icon: Quote,
      active: state?.quote,
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Code block",
      icon: SquareCode,
      active: state?.codeBlock,
      action: () => editor.chain().focus().toggleCodeBlock().run(),
    },
  ];
  const openMedia = (kind: MediaKind) => {
    setMediaKind(kind);
    setMediaDialog("library");
  };
  const insertMedia = (
    media: {
      id: string;
      url: string;
      width: number | null;
      height: number | null;
    },
    alt: string,
  ) => {
    const { id, url, width, height } = media;
    const attrs = { src: url, width, height, mediaId: id };
    const node =
      mediaKind === "image"
        ? { type: ArticleImage.name, attrs: { ...attrs, alt } }
        : { type: ArticleVideo.name, attrs: { ...attrs, title: alt } };
    const { selection } = editor.state;
    const chain = editor.chain().focus();
    // Selected media is kept: the new one goes after it instead of over it.
    if (selection instanceof NodeSelection)
      chain.insertContentAt(selection.to, node).run();
    else chain.insertContent(node).run();
  };
  const setLink = () => {
    const value = href.trim();
    if (!/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(value)) {
      setLinkError("Use an https://, http://, mailto:, or relative URL.");
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: value })
      .run();
    setLinkOpen(false);
  };
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div
        role="toolbar"
        aria-label="Article formatting"
        className="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-2"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Paragraph"
          aria-pressed={!state?.h1 && !state?.h2 && !state?.h3}
          disabled={disabled}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          P
        </Button>
        {([1, 2, 3] as const).map((level) => (
          <Button
            key={level}
            type="button"
            variant={state?.[`h${level}`] ? "secondary" : "ghost"}
            size="sm"
            aria-label={`Heading ${level}`}
            aria-pressed={state?.[`h${level}`] ?? false}
            disabled={disabled}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level }).run()
            }
          >
            H{level}
          </Button>
        ))}
        <span className="mx-1 h-5 border-l" />
        {tools.map(({ label, icon: Icon, active, action }) => (
          <Button
            key={label}
            type="button"
            variant={active ? "secondary" : "ghost"}
            size="icon-sm"
            title={label}
            aria-label={label}
            aria-pressed={active ?? false}
            disabled={disabled}
            onClick={action}
          >
            <Icon />
          </Button>
        ))}
        <Button
          type="button"
          variant={state?.link ? "secondary" : "ghost"}
          size="icon-sm"
          aria-label="Insert or edit link"
          title="Insert or edit link"
          disabled={disabled}
          onClick={() => {
            setHref(editor.getAttributes("link").href ?? "");
            setLinkError("");
            setLinkOpen(true);
          }}
        >
          <LinkIcon />
        </Button>
        {state?.link && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Remove link"
            disabled={disabled}
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            <Unlink />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Insert image"
          title="Insert image"
          disabled={disabled}
          onClick={() => openMedia("image")}
        >
          <ImagePlus />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Insert video"
          title="Insert video"
          disabled={disabled}
          onClick={() => openMedia("video")}
        >
          <Video />
        </Button>
        <span className="mx-1 h-5 border-l" />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={disabled || !state?.undo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          disabled={disabled || !state?.redo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 />
        </Button>
        {state?.codeBlock && (
          <label className="ml-2 text-xs">
            Language
            <select
              className="ml-2 py-1"
              aria-label="Code language"
              value={state.language ?? "plaintext"}
              disabled={disabled}
              onChange={(event) =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("codeBlock", {
                    language: event.target.value,
                  })
                  .run()
              }
            >
              <option value="plaintext">Plain text</option>
              {Object.keys(languages).map((language) => (
                <option key={language}>{language}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <EditorContent
        editor={editor}
        className="article-content mx-auto max-w-3xl"
      />
      <div className="border-t px-5 py-2 text-xs text-muted-foreground">
        Markdown shortcuts supported &middot; Ctrl/Cmd+B bold &middot;
        Ctrl/Cmd+I italic &middot; Ctrl/Cmd+Z undo
      </div>
      <MediaPickerDialog
        key={`library-${mediaKind}`}
        kind={mediaKind}
        open={mediaDialog === "library"}
        onClose={() => setMediaDialog(null)}
        onUploadNew={() => setMediaDialog("upload")}
        onSelected={insertMedia}
      />
      <MediaUploadDialog
        key={`upload-${mediaKind}`}
        kind={mediaKind}
        open={mediaDialog === "upload"}
        onClose={() => setMediaDialog(null)}
        onUploaded={insertMedia}
      />
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Article link</DialogTitle>
            <DialogDescription>
              Add a web address, email, or relative link to the selected text.
            </DialogDescription>
          </DialogHeader>
          <label className="space-y-2 text-sm">
            URL
            <Input
              value={href}
              onChange={(event) => setHref(event.target.value)}
              placeholder="https://example.com"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  setLink();
                }
              }}
            />
          </label>
          {linkError && (
            <p role="alert" className="text-sm text-destructive">
              {linkError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLinkOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={setLink}>
              Apply link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
