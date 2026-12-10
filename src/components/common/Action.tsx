import { Eye, Download, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

interface ActionProps {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
  onDownload?: () => void;
  viewIconSize?: number;
  editIconSize?: number;
  deleteIconSize?: number;
  moreIconSize?: number;
  downloadIconSize?: number;
  viewButtonClassName?: string;
  editButtonClassName?: string;
  deleteButtonClassName?: string;
  moreButtonClassName?: string;
  downloadButtonClassName?: string;
  containerClassName?: string;
  showView?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
  showMore?: boolean;
  showDownload?: boolean;
  viewLabel?: string;
  editLabel?: string;
  deleteLabel?: string;
  viewIcon?: ReactNode;
  editIcon?: ReactNode;
  deleteIcon?: ReactNode;
  moreIcon?: ReactNode;
  downloadIcon?: ReactNode;
  viewTitle?: string;
  editTitle?: string;
  deleteTitle?: string;
  moreTitle?: string;
  downloadTitle?: string;
}

export default function Action({
  onView,
  onEdit,
  onDelete,
  onDownload,
  viewIconSize = 16,
  editIconSize = 16,
  deleteIconSize = 16,
  downloadIconSize = 18,
  viewButtonClassName = "et-icon-btn",
  editButtonClassName = "et-icon-btn",
  deleteButtonClassName = "et-icon-btn danger",
   downloadButtonClassName = "et-icon-btn",
  containerClassName = "flex items-center justify-center gap-0.5",
  showView = true,
  showEdit = true,
  showDelete = true,
  showDownload = false,
  viewLabel,
  editLabel,
  deleteLabel,
  viewIcon,
  editIcon,
  deleteIcon,
  downloadIcon,
  viewTitle,
  editTitle,
  deleteTitle,
  downloadTitle,
}: ActionProps) {
  return (
    <div className={containerClassName}>
      {showView && (
        <button
          type="button"
          aria-label={viewTitle || viewLabel || "View"}
          onClick={onView}
          className={`${viewButtonClassName} ${viewLabel ? '!w-auto !px-3' : ''}`}
          title={viewTitle || viewLabel || "View"}
        >
          {viewLabel ? (
            <span className="text-[13.5px] font-medium">{viewLabel}</span>
          ) : (
            viewIcon || <Eye size={viewIconSize} />
          )}
        </button>
      )}
      
      {showEdit && (
        <button
          type="button"
          aria-label={editTitle || editLabel || "Edit"}
          onClick={onEdit}
          className={`${editButtonClassName} ${editLabel ? '!w-auto !px-3' : ''}`}
          title={editTitle || editLabel || "Edit"}
        >
          {editLabel ? (
            <span className="text-[13.5px] font-medium">{editLabel}</span>
          ) : (
            editIcon || <Pencil size={editIconSize} />
          )}
        </button>
      )}
      
      {showDelete && (
        <button
          type="button"
          aria-label={deleteTitle || deleteLabel || "Delete"}
          onClick={onDelete}
          className={`${deleteButtonClassName} ${deleteLabel ? '!w-auto !px-3' : ''}`}
          title={deleteTitle || deleteLabel || "Delete"}
        >
          {deleteLabel ? (
            <span className="text-[13.5px] font-medium">{deleteLabel}</span>
          ) : (
            deleteIcon || <Trash2 size={deleteIconSize} />
          )}
        </button>
      )}
      
      {showDownload && (
        <button
          type="button"
          aria-label={downloadTitle || "Download"}
          onClick={onDownload}
          className={downloadButtonClassName}
          title={downloadTitle || "Download"}
        >
          {downloadIcon || <Download size={downloadIconSize} />}
        </button>
      )}
      
      
    </div>
  );
}