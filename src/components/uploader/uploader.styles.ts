import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    size: 'md',
  },
  slots: {
    fileActions: 'uploader-file-actions flex shrink-0 items-center gap-1',
    fileBody: 'uploader-file-body flex min-w-0 flex-1 flex-col gap-1',
    fileIcon: 'uploader-file-icon mt-0.5 size-4 shrink-0',
    fileItem:
      'uploader-file-item flex items-start gap-3 rounded-lg border border-border p-3',
    fileList: 'uploader-file-list m-0 flex list-none flex-col gap-2 p-0',
    fileMeta: 'uploader-file-meta text-muted-foreground text-xs',
    fileName: 'uploader-file-name truncate font-medium text-sm',
    progress: 'uploader-progress pt-1',
    rejection: 'uploader-rejection flex min-w-0 items-start gap-2 text-xs',
    rejectionIcon: 'uploader-rejection-icon mt-px size-3.5 shrink-0',
    rejectionList:
      'uploader-rejection-list m-0 flex min-w-0 flex-1 list-none flex-col gap-1 p-0',
    rejectionName:
      'uploader-rejection-name min-w-0 max-w-[60%] shrink-0 truncate font-medium',
    rejectionReason: 'uploader-rejection-reason min-w-0',
    rejections:
      'uploader-rejections flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-destructive',
    root: 'uploader-root flex w-full min-w-0 flex-col',
  },
  variants: {
    size: {
      md: {
        root: 'gap-3',
      },
      sm: {
        fileItem: 'p-2',
        root: 'gap-2',
      },
    },
    status: {
      canceled: {
        fileIcon: 'text-muted-foreground',
      },
      failed: {
        fileIcon: 'text-destructive',
        fileItem: 'border-destructive/40',
        fileMeta: 'text-destructive',
      },
      saved: {
        fileIcon: 'text-success',
      },
      selected: {
        fileIcon: 'text-muted-foreground',
      },
      uploading: {
        fileIcon: 'text-primary',
      },
    },
  },
})
