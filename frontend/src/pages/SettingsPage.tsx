import React, { useState } from 'react';
import { Database, RotateCcw, Shield, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/shared/SharedUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/inputs';

export function SettingsPage() {
  const { data, updatePreferences, resetDemoData, clearToEmptyWorkspace } = useData();
  const { isDemoMode, isSupabaseReady, signOut, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [form, setForm] = useState(data.preferences);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences(form);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage profile preferences, fitness targets, theme, Supabase status, and Demo Mode workspace controls."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Backend & Authentication Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Supabase Connection</span>
            <Badge variant={isSupabaseReady ? 'success' : 'warning'}>
              {isSupabaseReady ? 'Configured' : 'Not Configured (.env.local missing)'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Active Mode</span>
            <Badge variant={isDemoMode ? 'warning' : 'success'}>
              {isDemoMode ? 'Demo Mode (Local Browser Storage)' : 'Live Supabase PostgreSQL + RLS'}
            </Badge>
          </div>
          {user && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Signed in as</span>
              <span className="font-medium">{user.email}</span>
            </div>
          )}
          {user && (
            <Button variant="outline" size="sm" onClick={signOut}>
              Sign Out
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile & Fitness Goals</CardTitle>
          <CardDescription>Persisted in Supabase `profiles` & `user_preferences` (or local storage in Demo Mode).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Display Name</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Role / Focus</Label>
                <Input value={form.role_label} onChange={(e) => setForm({ ...form, role_label: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Weekly Workout Goal (sessions)</Label>
                <Input
                  type="number"
                  min={1}
                  max={14}
                  value={form.weekly_workout_goal}
                  onChange={(e) => setForm({ ...form, weekly_workout_goal: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Fitness Experience</Label>
                <Select
                  value={form.fitness_experience}
                  onChange={(e) => setForm({ ...form, fitness_experience: e.target.value as 'beginner' | 'intermediate' | 'advanced' })}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Theme</Label>
                <Select value={theme} onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}>
                  <option value="dark">Dark (Default)</option>
                  <option value="light">Light</option>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={form.ai_require_approval}
                onChange={(e) => setForm({ ...form, ai_require_approval: e.target.checked })}
              />
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Require Approval Center confirmation before AI modifies data
            </label>
            <Button type="submit">Save Preferences</Button>
          </form>
        </CardContent>
      </Card>

      {isDemoMode && (
        <Card className="border-amber-500/30">
          <CardHeader>
            <CardTitle>Demo Workspace Controls</CardTitle>
            <CardDescription>
              Restore the sample demo dataset or clear everything to test genuine empty & insufficient-data ML states.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={resetDemoData}>
              <RotateCcw className="h-3.5 w-3.5" /> Restore Demo Seed Data
            </Button>
            <Button variant="destructive" size="sm" onClick={clearToEmptyWorkspace}>
              <Trash2 className="h-3.5 w-3.5" /> Clear to Empty Workspace
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
