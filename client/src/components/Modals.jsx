import { Save } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

export function SaveModal({ open, onClose, name, setName, onSave }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save Dashboard</DialogTitle>
        </DialogHeader>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSave()}
          placeholder="Dashboard name…"
          autoFocus
          className="mb-4"
        />
        <div className="flex justify-end gap-2">
          <Button variant="default" onClick={() => onClose(false)}>Cancel</Button>
          <Button variant="primary" disabled={!name.trim()} onClick={onSave} className="gap-1.5">
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ShareModal({ open, onClose, url }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share Dashboard</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted mb-3">
          Anyone with this link can view this dashboard:
        </p>
        <div className="flex gap-2">
          <Input
            readOnly
            value={url}
            className="font-mono text-accent text-[11px]"
          />
          <Button
            variant="default"
            onClick={() => navigator.clipboard.writeText(url)}
            className="shrink-0"
          >
            Copy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
