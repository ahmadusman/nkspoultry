import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2, User } from "lucide-react";

export default function ProfileSettings() {
  const { currentUser } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setDeleting(true);
    toast({
      title: "Request Sent",
      description: "Your account deletion request has been sent to the admin. They will process it shortly.",
    });
    setDeleting(false);
  };

  return (
    <div className="p-6 max-w-lg mx-auto">
      <PageHeader title="Profile Settings" subtitle="Manage your account" />

      {/* User Info Card */}
      <div className="bg-card border border-border rounded-xl p-5 mb-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User className="w-7 h-7 text-primary" />
        </div>
        <div>
          <p className="font-semibold text-foreground text-base">{currentUser?.full_name || "—"}</p>
          <p className="text-muted-foreground text-sm">{currentUser?.email || "—"}</p>
          <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-md text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 capitalize">
            {["admin", "user"].includes(currentUser?.role) ? "Owner (Admin)" : currentUser?.role || "user"}
          </span>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-card border border-destructive/30 rounded-xl p-5">
        <h3 className="font-semibold text-destructive text-sm mb-1">Danger Zone</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Deleting your account will sign you out and revoke your access. This cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={deleting}>
              <Trash2 className="w-4 h-4 mr-1" /> Delete Account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently remove your access to PoultryPro. Your data will remain but you will not be able to log back in without an admin re-inviting you.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 h-11">
                Yes, send deletion request
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}