import { Node } from "@tiptap/react";
import { mediaPreviewUrl } from "@/lib/article-content";

/** An uploaded video. It is stored and shown the same way as ArticleImage. */
export const ArticleVideo = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      title: { default: "" },
      width: { default: null },
      height: { default: null },
      mediaId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-media-id"),
        renderHTML: ({ mediaId }) => ({ "data-media-id": mediaId }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "video[data-media-id]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["video", { ...HTMLAttributes, controls: "", preload: "metadata" }];
  },
  addNodeView() {
    return ({ node }) => {
      const video = document.createElement("video");
      video.src = mediaPreviewUrl(node.attrs.mediaId);
      video.controls = true;
      video.preload = "metadata";
      video.title = node.attrs.title;
      if (node.attrs.width) video.width = node.attrs.width;
      if (node.attrs.height) video.height = node.attrs.height;
      return { dom: video };
    };
  },
});
