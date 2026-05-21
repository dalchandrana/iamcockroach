"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INDIAN_STATES, INTERESTS } from "@/lib/types/app";
import { cn } from "@/lib/utils/cn";

export default function SettingsPage() {
  const { user, profile, loading, supabase } = useAuth();
  const router = useRouter();
  const [state, setState] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (profile) {
      setState(profile.state || "");
      setInterests(profile.interests || []);
      setEmailNotifications(profile.email_notifications);
    }
  }, [profile]);

  if (loading) return <div className="p-8 text-muted">Loading...</div>;
  if (!user || !profile) {
    router.push("/login");
    return null;
  }

  const saveProfile = async () => {
    if (!supabase) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ state: state || null, interests, email_notifications: emailNotifications })
      .eq("id", user.id);
    setMessage(error ? error.message : "Profile updated!");
    setSaving(false);
  };

  const changePassword = async () => {
    if (!supabase || !newPassword || newPassword.length < 8) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setMessage(error ? error.message : "Password updated!");
    setNewPassword("");
  };

  const deleteAccount = async () => {
    if (!supabase) return;
    if (!confirm("Delete your account permanently? This cannot be undone.")) return;
    await supabase.auth.signOut();
    router.push("/");
  };

  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter((i) => i !== interest));
    } else if (interests.length < 5) {
      setInterests([...interests, interest]);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <h1 className="font-syne text-2xl font-bold">Settings</h1>
      {message && <p className="text-sm text-primary">{message}</p>}

      <Card>
        <CardHeader><CardTitle className="text-base">Account</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Email</Label>
            <Input value={user.email || ""} disabled className="mt-1" />
          </div>
          <div>
            <Label>New Password</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 characters"
              className="mt-1"
            />
            <Button variant="outline" size="sm" className="mt-2" onClick={changePassword}>
              Update password
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Cockroach Type (fixed)</Label>
            <Input value={profile.cockroach_type} disabled className="mt-1" />
          </div>
          <div>
            <Label>State</Label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full h-10 mt-1 rounded-md border border-border bg-surface px-3"
            >
              <option value="">None</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Interests (max 5)</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {INTERESTS.map((i) => (
                <button
                  key={i}
                  onClick={() => toggleInterest(i)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs border",
                    interests.includes(i) ? "border-accent bg-accent/20 text-accent" : "border-border text-muted"
                  )}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={saveProfile} disabled={saving}>
            {saving ? "Saving..." : "Save profile"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Notifications</CardTitle></CardHeader>
        <CardContent>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm">Email notifications (off by default)</span>
          </label>
        </CardContent>
      </Card>

      <Card className="border-red-900/50">
        <CardHeader><CardTitle className="text-base text-red-400">Danger Zone</CardTitle></CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={deleteAccount}>
            Delete account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
