import { Node } from "@tiptap/react";
import { mediaPreviewUrl } from "@/lib/article-content";

/**
 * An uploaded image. The saved HTML holds its public address, while the editor
 * shows it through the API, which also works before the article is published.
 * Only images that carry a media id are kept, so pasted remote images are not.
 */
export const ArticleImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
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
    return [{ tag: "img[data-media-id]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", HTMLAttributes];
  },
  addNodeView() {
    return ({ node }) => {
      const image = document.createElement("img");
      image.src = mediaPreviewUrl(node.attrs.mediaId);
      image.alt = node.attrs.alt;
      if (node.attrs.width) image.width = node.attrs.width;
      if (node.attrs.height) image.height = node.attrs.height;
      return { dom: image };
    };
  },
});
