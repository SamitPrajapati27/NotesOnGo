import { Badge, Toggle } from "@anish-thapa4/forma";
import ActionsMenu from "../MTComps/ActionsMenu";
import { PopupController, saveConfirmationDuration } from "@/src/scripts/setup";
import { useEffect, useState } from "react";
type UtilityProps = {
  setSettingsPopup: PopupController;
  setExportPopup: PopupController;
  setImportPopup: PopupController;
  setInfoPopup: PopupController;
  onSave: () => boolean;
  autosave: boolean;
  dirty: boolean;
  onToggleAutosave: () => void;
};

/**
 * Render autosave, manual save, export, import, and help controls with temporary save confirmation.
 */
export default function Utility({
  setSettingsPopup,
  setExportPopup,
  setImportPopup,
  setInfoPopup,
  onSave,
  autosave,
  dirty,
  onToggleAutosave,
}: UtilityProps) {
  const [confirmation, setConfirmation] = useState(0);
  useEffect(() => {
    if (!confirmation) return;
    const timer = window.setTimeout(() => setConfirmation(0), saveConfirmationDuration);
    return () => window.clearTimeout(timer);
  }, [confirmation]);
  const saved = confirmation > 0 && !dirty;
  const actions = [
    [
      "Save",
      "lucide:save",
      () => {
        const success = onSave();
        setConfirmation((value) => (success ? value + 1 : 0));
      },
    ],
    ["Export", "lucide:download", setExportPopup.open],
    ["Import", "lucide:upload", setImportPopup.open],
    ["Settings", "lucide:settings", setSettingsPopup.open],
    ["Info", "lucide:info", setInfoPopup.open],
  ] as const;
  return (
    <div className="flex items-center gap-2">
      <span role="status" className="sr-only">
        {saved ? "Note saved" : dirty ? "Unsaved changes" : ""}
      </span>
      <Badge>Auto Save</Badge>
      <Toggle value={autosave} onChange={onToggleAutosave} label="Auto Save" size="sm" />
      <ActionsMenu label="Note actions" actions={actions} saved={saved} dirty={dirty} />
    </div>
  );
}
