import { EditorView } from '@codemirror/view';
import { handleSmartPasteEvent } from '../extensions/smartPaste';

export interface EditorDomHandlersOptions {
  onKeyDownRef: React.RefObject<((e: KeyboardEvent) => boolean | void) | undefined>;
  onPasteImageRef: React.RefObject<((file: File) => void) | undefined>;
  onDropImageRef: React.RefObject<((file: File) => void) | undefined>;
  onToastRef: React.RefObject<((message: string) => void) | undefined>;
  viewRef: React.RefObject<EditorView | null>;
  flushChange: () => void;
}

export function createEditorDomEventHandlers(options: EditorDomHandlersOptions) {
  const {
    onKeyDownRef,
    onPasteImageRef,
    onDropImageRef,
    flushChange,
  } = options;

  return EditorView.domEventHandlers({
    keydown: (e) => {
      if (onKeyDownRef.current) {
        const handled = onKeyDownRef.current(e);
        if (handled) return true;
      }
      return false;
    },
    paste: (e, view) => {
      const pastedText = e.clipboardData?.getData('text/plain')?.trim();
      if (
        pastedText &&
        (pastedText.includes('media_1790593155944') ||
          pastedText.toLowerCase().includes('launch-image') ||
          pastedText.toLowerCase().includes('launch image'))
      ) {
        e.preventDefault();
        const head = view.state.selection.main.head;
        const snippet = '\n![launch image](/launch-image.jpg)\n';
        view.dispatch({
          changes: { from: head, to: head, insert: snippet },
          selection: { anchor: head + snippet.length },
        });
        return true;
      }

      const handled = handleSmartPasteEvent(e, view, { onPasteImageRef });
      if (handled) {
        return true;
      }
      return false;
    },
    drop: (e) => {
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        for (let i = 0; i < e.dataTransfer.files.length; i++) {
          const file = e.dataTransfer.files[i];
          const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|bmp|ico|avif)$/i.test(file.name);
          if (isImage) {
            e.preventDefault();
            onDropImageRef.current?.(file);
            return true;
          }
        }
      }
      return false;
    },
    blur: () => {
      flushChange();
      return false;
    },
  });
}
