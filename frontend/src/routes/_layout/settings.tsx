import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2, Bell, Shield, Palette, Save, MessageSquare,
  Plus, Trash2, Send, Eye, EyeOff, KeyRound,
  CheckCircle2, AlertCircle, ExternalLink, Copy, Mail,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { useCurrentUser } from '@/hooks/useAuth';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';

export const Route = createFileRoute('/_layout/settings')({
  component: SettingsPage,
});

// ── LINE API helpers ───────────────────────────────────────────────────────────

interface LineEntry {
  department: string;
  token: string;
  chatId: string;   // LINE Group ID or User ID (for Messaging API)
  enabled: boolean;
}

function authFetch(url: string, options?: RequestInit) {
  const token = localStorage.getItem('token');
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
}

function useLineSettings() {
  return useQuery({
    queryKey: ['settings', 'line'],
    queryFn: async () => {
      const res = await authFetch('/api/settings/line');
      if (!res.ok) throw new Error('Failed to fetch LINE settings');
      return res.json() as Promise<LineEntry[]>;
    },
  });
}

function useUpsertLine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: LineEntry) => {
      const res = await authFetch('/api/settings/line', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to save LINE settings');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'line'] }),
  });
}

function useDeleteLine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (department: string) => {
      const res = await authFetch(`/api/settings/line/${encodeURIComponent(department)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete LINE entry');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'line'] }),
  });
}

function useTestLine() {
  return useMutation({
    mutationFn: async (department: string) => {
      const res = await authFetch('/api/settings/line/test', {
        method: 'POST',
        body: JSON.stringify({ department }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as any).error ?? 'Test failed');
      return body;
    },
  });
}

// ── LINE instructions steps ────────────────────────────────────────────────────

const LINE_STEPS = [
  {
    num: 1,
    title: 'สร้าง LINE OA และเปิดใช้งาน Messaging API',
    detail: 'ไปที่ LINE Official Account Manager (manager.line.biz) → สร้าง LINE OA → ไปที่ Settings → Messaging API → Enable',
    link: 'https://manager.line.biz',
    linkLabel: 'manager.line.biz',
  },
  {
    num: 2,
    title: 'สร้าง Channel ใน LINE Developers Console',
    detail: 'ไปที่ developers.line.me → เลือก Provider → Create a channel → เลือก Messaging API → กรอกข้อมูล Channel',
    link: 'https://developers.line.biz/console',
    linkLabel: 'developers.line.biz/console',
  },
  {
    num: 3,
    title: 'คัดลอก Channel Access Token',
    detail: 'ใน Developers Console → Messaging API tab → ลงไปที่ "Channel access token" → Click "Issue" → Copy token',
    link: null,
    linkLabel: null,
  },
  {
    num: 4,
    title: 'เพิ่ม LINE OA เข้า Group Chat ของแผนก',
    detail: 'เปิด LINE app → ไปที่ Group Chat ของแผนก → เพิ่มสมาชิก → ค้นหา LINE OA ของโรงแรม → เพิ่มเข้ากลุ่ม',
    link: null,
    linkLabel: null,
  },
  {
    num: 5,
    title: 'ดึง Group ID ด้วย Webhook (สำหรับส่งข้อความเข้ากลุ่ม)',
    detail: 'ตั้ง Webhook URL ใน Developers Console → เมื่อมีสมาชิกส่งข้อความใน group จะได้ groupId ใน payload → คัดลอก groupId (ขึ้นต้นด้วย "C")',
    link: null,
    linkLabel: null,
  },
  {
    num: 6,
    title: 'กรอก Token และ Group ID ด้านล่าง',
    detail: 'นำ Channel Access Token และ Group ID มากรอกในช่องด้านล่าง → กด Save → กด Test เพื่อทดสอบ',
    link: null,
    linkLabel: null,
  },
];

// ── LINE section component ─────────────────────────────────────────────────────

function LineNotificationsSection({
  userRole,
  userDept,
}: {
  userRole: string;
  userDept: string | null | undefined;
}) {
  const isAdmin   = userRole === 'admin';
  const isManager = userRole === 'manager';

  const { data: lineEntries = [], isLoading } = useLineSettings();
  const upsert     = useUpsertLine();
  const deleteLine = useDeleteLine();
  const testLine   = useTestLine();

  // Add/edit form state
  const [addDept, setAddDept]     = useState('');
  const [addToken, setAddToken]   = useState('');
  const [addChatId, setAddChatId] = useState('');
  const [addEnabled, setAddEnabled] = useState(true);
  const [showToken, setShowToken]   = useState<Record<string, boolean>>({});
  const [editDept, setEditDept]     = useState<string | null>(null);
  const [editToken, setEditToken]   = useState('');
  const [editChatId, setEditChatId] = useState('');
  const [editEnabled, setEditEnabled] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Manager: auto-fill department
  useEffect(() => {
    if (isManager && userDept && !addDept) setAddDept(userDept);
  }, [isManager, userDept]);

  // Manager's current entry
  const managerEntry = isManager && userDept
    ? lineEntries.find((e) => e.department === userDept) ?? null
    : null;

  const handleSave = async (dept: string, token: string, chatId: string, enabled: boolean) => {
    try {
      await upsert.mutateAsync({ department: dept, token, chatId, enabled });
      toast.success(`LINE saved for ${dept}`);
      if (isAdmin) { setAddDept(''); setAddToken(''); setAddChatId(''); }
      setEditDept(null);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleTest = async (dept: string) => {
    try {
      await testLine.mutateAsync(dept);
      toast.success(`Test message sent to ${dept} LINE group`);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLine.mutateAsync(deleteTarget);
      toast.success(`LINE config removed for ${deleteTarget}`);
      setDeleteTarget(null);
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleShowToken = (dept: string) =>
    setShowToken((prev) => ({ ...prev, [dept]: !prev[dept] }));

  const maskToken = (token: string) =>
    token.length > 8 ? '•'.repeat(token.length - 4) + token.slice(-4) : '••••';

  const copyToken = (token: string) => {
    navigator.clipboard.writeText(token).then(() => toast.success('Token copied'));
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (isLoading) {
    return <div className="space-y-2">{[1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>;
  }

  return (
    <div className="space-y-5">

      {/* Step-by-step instructions */}
      <Accordion type="single" collapsible>
        <AccordionItem value="instructions" className="border rounded-lg px-1">
          <AccordionTrigger className="text-sm font-semibold hover:no-underline px-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              ขั้นตอนการตั้งค่า LINE Messaging API
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-4">
            <div className="space-y-3 mt-1">
              <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  <strong>หมายเหตุ:</strong> LINE Notify (notify-bot.line.me) ได้ยุติการให้บริการแล้ว
                  กรุณาใช้ <strong>LINE Messaging API</strong> แทน ตามขั้นตอนด้านล่าง
                </span>
              </div>

              <ol className="space-y-3">
                {LINE_STEPS.map((step) => (
                  <li key={step.num} className="flex gap-3">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white mt-0.5"
                      style={{ background: '#162839' }}
                    >
                      {step.num}
                    </span>
                    <div className="text-sm">
                      <p className="font-semibold text-foreground">{step.title}</p>
                      <p className="text-muted-foreground text-xs mt-0.5">{step.detail}</p>
                      {step.link && (
                        <a
                          href={step.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {step.linkLabel}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800 space-y-1">
                <p className="font-semibold">รูปแบบการส่งข้อความ (LINE Messaging API Push Message)</p>
                <code className="block bg-blue-100 rounded px-2 py-1 font-mono text-[11px] whitespace-pre-wrap">
                  {`POST https://api.line.me/v2/bot/message/push\nAuthorization: Bearer {Channel Access Token}\n{\n  "to": "{Group ID}",\n  "messages": [{"type":"text","text":"..."}]\n}`}
                </code>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Staff — read only notice */}
      {!isAdmin && !isManager && (
        <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <MessageSquare className="w-4 h-4 mt-0.5 shrink-0" />
          <p>LINE Notifications ถูกตั้งค่าโดย Manager หรือ Admin ของแต่ละแผนก</p>
        </div>
      )}

      {/* Manager — single department form */}
      {isManager && (
        <div className="space-y-3">
          {userDept ? (
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">{userDept}</span>
                  {managerEntry ? (
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                      <CheckCircle2 className="w-3 h-3 mr-1" />Active
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground text-xs">Not configured</Badge>
                  )}
                </div>
                {managerEntry && (
                  <Switch
                    checked={managerEntry.enabled}
                    onCheckedChange={(v) => upsert.mutate({ department: userDept, token: managerEntry.token, chatId: managerEntry.chatId, enabled: v })}
                  />
                )}
              </div>

              {/* Token field */}
              <div className="grid gap-2">
                <Label className="text-xs">Channel Access Token</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showToken[userDept] ? 'text' : 'password'}
                      value={editDept === userDept ? editToken : (managerEntry?.token ?? '')}
                      onChange={(e) => {
                        if (editDept !== userDept) { setEditDept(userDept); setEditChatId(managerEntry?.chatId ?? ''); setEditEnabled(managerEntry?.enabled ?? true); }
                        setEditToken(e.target.value);
                      }}
                      placeholder="Channel Access Token จาก LINE Developers Console"
                      className="pr-10 font-mono text-xs"
                    />
                    <Button
                      type="button" variant="ghost" size="icon"
                      className="absolute right-0 top-0 h-full"
                      onClick={() => toggleShowToken(userDept)}
                    >
                      {showToken[userDept] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {managerEntry && (
                    <Button variant="outline" size="icon" onClick={() => copyToken(managerEntry.token)} title="Copy token">
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Group ID field */}
              <div className="grid gap-2">
                <Label className="text-xs">Group ID <span className="font-normal text-muted-foreground">(LINE Chat / Group ID ขึ้นต้นด้วย "C")</span></Label>
                <Input
                  value={editDept === userDept ? editChatId : (managerEntry?.chatId ?? '')}
                  onChange={(e) => {
                    if (editDept !== userDept) { setEditDept(userDept); setEditToken(managerEntry?.token ?? ''); setEditEnabled(managerEntry?.enabled ?? true); }
                    setEditChatId(e.target.value);
                  }}
                  placeholder="Cxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="font-mono text-xs"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  style={{ background: '#162839' }}
                  disabled={upsert.isPending}
                  onClick={() => handleSave(userDept, editDept === userDept ? editToken : (managerEntry?.token ?? ''), editDept === userDept ? editChatId : (managerEntry?.chatId ?? ''), editEnabled)}
                >
                  <Save className="w-3.5 h-3.5 mr-1" />
                  {upsert.isPending ? 'Saving...' : 'Save'}
                </Button>
                {managerEntry && (
                  <Button
                    size="sm" variant="outline"
                    disabled={testLine.isPending}
                    onClick={() => handleTest(userDept)}
                  >
                    <Send className="w-3.5 h-3.5 mr-1" />
                    {testLine.isPending ? 'Sending...' : 'Test Message'}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
              <p>ยังไม่มีการกำหนด Department ให้กับบัญชีนี้ กรุณาติดต่อ Admin เพื่อตั้งค่า Department ก่อนใช้งาน LINE Notifications</p>
            </div>
          )}
        </div>
      )}

      {/* Admin — all departments management */}
      {isAdmin && (
        <div className="space-y-3">
          {/* Existing entries */}
          {lineEntries.length > 0 && (
            <div className="rounded-lg border border-border overflow-hidden divide-y">
              {lineEntries.map((entry) => (
                <div key={entry.department} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="font-semibold text-sm truncate">{entry.department}</span>
                      <Badge
                        variant="outline"
                        className={entry.enabled
                          ? 'bg-green-50 text-green-700 border-green-200 text-xs'
                          : 'bg-slate-50 text-slate-500 border-slate-200 text-xs'}
                      >
                        {entry.enabled ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Switch
                        checked={entry.enabled}
                        onCheckedChange={(v) => upsert.mutate({ department: entry.department, token: entry.token, chatId: entry.chatId, enabled: v })}
                      />
                      <Button
                        variant="outline" size="sm"
                        disabled={testLine.isPending}
                        onClick={() => handleTest(entry.department)}
                      >
                        <Send className="w-3.5 h-3.5 mr-1" />Test
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(entry.department)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Token row */}
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs bg-muted rounded px-2 py-1.5 font-mono text-muted-foreground truncate">
                      {showToken[entry.department] ? entry.token : maskToken(entry.token)}
                    </code>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => toggleShowToken(entry.department)}>
                      {showToken[entry.department] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => copyToken(entry.token)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline" size="sm" className="h-7 text-xs"
                      onClick={() => { setEditDept(entry.department); setEditToken(entry.token); setEditChatId(entry.chatId); setEditEnabled(entry.enabled); }}
                    >
                      Edit
                    </Button>
                  </div>

                  {/* Group ID display */}
                  {entry.chatId && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="font-medium">Group ID:</span>
                      <code className="font-mono bg-muted rounded px-1.5 py-0.5">{entry.chatId}</code>
                    </div>
                  )}

                  {/* Inline edit form */}
                  {editDept === entry.department && (
                    <div className="space-y-2 pt-1">
                      <Input
                        value={editToken}
                        onChange={(e) => setEditToken(e.target.value)}
                        placeholder="Channel Access Token"
                        className="font-mono text-xs h-8"
                      />
                      <Input
                        value={editChatId}
                        onChange={(e) => setEditChatId(e.target.value)}
                        placeholder="Group ID (Cxxxxxxxxxx...)"
                        className="font-mono text-xs h-8"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm" className="h-8 shrink-0" style={{ background: '#162839' }}
                          onClick={() => handleSave(entry.department, editToken, editChatId, editEnabled)}
                          disabled={upsert.isPending}
                        >
                          Save
                        </Button>
                        <Button variant="outline" size="sm" className="h-8 shrink-0" onClick={() => setEditDept(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add new department */}
          <div className="rounded-lg border border-dashed border-border p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Add Department LINE Config
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label className="text-xs">Department</Label>
                <Input
                  value={addDept}
                  onChange={(e) => setAddDept(e.target.value)}
                  placeholder="e.g. Housekeeping"
                  className="h-9"
                />
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs">Channel Access Token</Label>
                <div className="relative">
                  <Input
                    type={showToken['__add__'] ? 'text' : 'password'}
                    value={addToken}
                    onChange={(e) => setAddToken(e.target.value)}
                    placeholder="LINE Channel Access Token"
                    className="pr-10 h-9 font-mono text-xs"
                  />
                  <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full"
                    onClick={() => toggleShowToken('__add__')}>
                    {showToken['__add__'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">Group ID <span className="font-normal text-muted-foreground">(ขึ้นต้นด้วย "C" — ได้จาก Webhook payload)</span></Label>
              <Input
                value={addChatId}
                onChange={(e) => setAddChatId(e.target.value)}
                placeholder="Cxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                className="h-9 font-mono text-xs"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Switch checked={addEnabled} onCheckedChange={setAddEnabled} id="add-enabled" />
                <Label htmlFor="add-enabled" className="text-xs cursor-pointer">Enable immediately</Label>
              </div>
              <Button
                size="sm" className="ml-auto gap-1" style={{ background: '#162839' }}
                disabled={!addDept || !addToken || upsert.isPending}
                onClick={() => handleSave(addDept, addToken, addChatId, addEnabled)}
              >
                <Plus className="w-3.5 h-3.5" />
                {upsert.isPending ? 'Saving...' : 'Add'}
              </Button>
            </div>
          </div>

          {lineEntries.length === 0 && (
            <p className="text-xs text-center text-muted-foreground py-2">
              No LINE configurations yet. Add a department above to get started.
            </p>
          )}
        </div>
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove LINE Config</AlertDialogTitle>
            <AlertDialogDescription>
              Remove LINE notification for <strong>{deleteTarget}</strong>?
              This will stop all LINE alerts for this department.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── SMTP Email section (admin only) ───────────────────────────────────────────

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  configured: boolean;
}

function useSmtpSettings() {
  return useQuery({
    queryKey: ['settings', 'smtp'],
    queryFn: async () => {
      const res = await authFetch('/api/settings/smtp');
      if (!res.ok) throw new Error('Failed to fetch SMTP settings');
      return res.json() as Promise<SmtpConfig>;
    },
  });
}

function useSaveSmtp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Omit<SmtpConfig, 'configured' | 'pass'> & { pass: string }) => {
      const res = await authFetch('/api/settings/smtp', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to save SMTP settings');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'smtp'] }),
  });
}

function useTestSmtp() {
  return useMutation({
    mutationFn: async (to: string) => {
      const res = await authFetch('/api/settings/smtp/test', {
        method: 'POST',
        body: JSON.stringify({ to }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as any).error ?? 'Test email failed');
      return body;
    },
  });
}

function useDispatchAlerts() {
  return useMutation({
    mutationFn: async (to: string) => {
      const res = await authFetch('/api/settings/dispatch-alerts', {
        method: 'POST',
        body: JSON.stringify({ to: to || undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((body as any).error ?? 'Dispatch failed');
      return body as { ok: boolean; alertCount: number; results: { line: string; email: string } };
    },
  });
}

function SmtpSettingsSection() {
  const { data: cfg, isLoading } = useSmtpSettings();
  const save     = useSaveSmtp();
  const test     = useTestSmtp();
  const dispatch = useDispatchAlerts();

  const [host,      setHost]      = useState('');
  const [port,      setPort]      = useState('587');
  const [secure,    setSecure]    = useState(false);
  const [user,      setUser]      = useState('');
  const [pass,      setPass]      = useState('');
  const [fromName,  setFromName]  = useState('Asset Ledger · Grand Richmond Hotel');
  const [fromEmail, setFromEmail] = useState('');
  const [testTo,    setTestTo]    = useState('');
  const [showPass,  setShowPass]  = useState(false);
  const [dirty,     setDirty]     = useState(false);

  useEffect(() => {
    if (cfg) {
      setHost(cfg.host);
      setPort(String(cfg.port));
      setSecure(cfg.secure);
      setUser(cfg.user);
      setPass('');          // never pre-fill real password
      setFromName(cfg.fromName);
      setFromEmail(cfg.fromEmail);
      setDirty(false);
    }
  }, [cfg]);

  const handleSave = async () => {
    if (!host || !user) {
      toast.error('Host and Username are required');
      return;
    }
    // Require password only on first-time setup (not yet configured)
    if (!cfg?.configured && !pass) {
      toast.error('Password is required for initial SMTP setup');
      return;
    }
    try {
      // Send blank pass = backend keeps existing password
      await save.mutateAsync({ host, port: Number(port), secure, user, pass, fromName, fromEmail });
      toast.success('SMTP settings saved');
      setDirty(false);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleTest = async () => {
    if (!testTo) { toast.error('Enter a recipient email to test'); return; }
    try {
      await test.mutateAsync(testTo);
      toast.success(`Test email sent to ${testTo}`);
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDispatch = async () => {
    try {
      const result = await dispatch.mutateAsync(testTo);
      const { alertCount, results } = result;
      if (alertCount === 0) {
        toast.success('ไม่มีการแจ้งเตือนในขณะนี้');
      } else {
        toast.success(`ส่งแจ้งเตือน ${alertCount} รายการ — Email: ${results.email} · LINE: ${results.line}`);
      }
    } catch (e: any) { toast.error(e.message); }
  };

  const mark = () => setDirty(true);

  if (isLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="space-y-5">

      {/* Status banner */}
      {cfg?.configured ? (
        <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          SMTP configured — outbound email is ready.
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          SMTP not configured yet. Fill in the fields below and save.
        </div>
      )}

      {/* Config fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Host */}
        <div className="sm:col-span-2 grid gap-1.5">
          <Label>SMTP Host <span className="text-red-500">*</span></Label>
          <Input value={host} onChange={(e) => { setHost(e.target.value); mark(); }}
            placeholder="smtp.gmail.com  /  smtp.office365.com" />
        </div>

        {/* Port + Secure */}
        <div className="grid gap-1.5">
          <Label>Port <span className="text-red-500">*</span></Label>
          <Input value={port} onChange={(e) => { setPort(e.target.value); mark(); }}
            type="number" min={1} max={65535} placeholder="587" />
          <p className="text-xs text-muted-foreground">587 = STARTTLS · 465 = SSL/TLS · 25 = plain</p>
        </div>

        <div className="grid gap-1.5 content-start">
          <Label>Encryption</Label>
          <div className="flex items-center gap-3 h-9">
            <Switch
              id="smtp-secure"
              checked={secure}
              onCheckedChange={(v) => { setSecure(v); mark(); }}
            />
            <Label htmlFor="smtp-secure" className="cursor-pointer text-sm font-normal text-muted-foreground">
              {secure ? 'SSL/TLS (port 465)' : 'STARTTLS (port 587)'}
            </Label>
          </div>
        </div>

        {/* Username */}
        <div className="grid gap-1.5">
          <Label>Username / Email <span className="text-red-500">*</span></Label>
          <Input value={user} onChange={(e) => { setUser(e.target.value); mark(); }}
            placeholder="noreply@richmond.com" />
        </div>

        {/* Password */}
        <div className="grid gap-1.5">
          <Label>Password / App Password <span className="text-red-500">*</span></Label>
          <div className="relative">
            <Input
              type={showPass ? 'text' : 'password'}
              value={pass}
              onChange={(e) => { setPass(e.target.value); mark(); }}
              placeholder={cfg?.configured ? '(leave blank to keep current)' : 'SMTP password'}
              className="pr-10"
            />
            <Button type="button" variant="ghost" size="icon"
              className="absolute right-0 top-0 h-full w-10 text-muted-foreground"
              onClick={() => setShowPass(!showPass)}>
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Gmail → use App Password (16 chars). Office 365 → account password or app password.</p>
        </div>

        {/* From Name */}
        <div className="grid gap-1.5">
          <Label>From Name</Label>
          <Input value={fromName} onChange={(e) => { setFromName(e.target.value); mark(); }}
            placeholder="Asset Ledger · Grand Richmond Hotel" />
        </div>

        {/* From Email */}
        <div className="grid gap-1.5">
          <Label>From Email</Label>
          <Input value={fromEmail} onChange={(e) => { setFromEmail(e.target.value); mark(); }}
            placeholder="noreply@richmond.com" type="email" />
          <p className="text-xs text-muted-foreground">Leave blank to use Username as From address.</p>
        </div>
      </div>

      {/* Save */}
      <Button
        size="sm"
        style={{ background: '#162839' }}
        disabled={save.isPending || !dirty}
        onClick={handleSave}
        className="gap-1.5"
      >
        <Save className="w-3.5 h-3.5" />
        {save.isPending ? 'Saving...' : 'Save SMTP Settings'}
      </Button>

      {/* Test send */}
      {cfg?.configured && (
        <>
          <Separator />
          <div className="space-y-4">
            {/* Test email — verify SMTP config */}
            <div className="space-y-2">
              <p className="text-sm font-medium">ทดสอบการส่งอีเมล</p>
              <div className="flex gap-2">
                <Input
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="recipient@example.com"
                  type="email"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={test.isPending}
                  onClick={handleTest}
                  className="gap-1.5 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {test.isPending ? 'Sending...' : 'Send Test'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                ส่งอีเมลตัวอย่าง เพื่อยืนยันว่าการตั้งค่า SMTP ถูกต้อง (ไม่ใช่ข้อมูลจริง)
              </p>
            </div>

            <Separator />

            {/* Dispatch live alerts — real DB data with room/floor/wing */}
            <div className="space-y-2">
              <p className="text-sm font-medium flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-amber-500" />
                ส่งแจ้งเตือนจริง (Live Alerts)
              </p>
              <div className="flex gap-2">
                <Input
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="recipient@example.com (ถ้าว่างใช้ From Email)"
                  type="email"
                  className="flex-1"
                />
                <Button
                  size="sm"
                  disabled={dispatch.isPending}
                  onClick={handleDispatch}
                  className="gap-1.5 shrink-0"
                  style={{ background: '#162839' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  {dispatch.isPending ? 'Sending...' : 'Send Alerts'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                ดึงข้อมูลจริงจาก DB แล้วส่งอีเมลพร้อมรายละเอียด <strong>ห้อง / ชั้น / ตึก</strong> ครบถ้วน
                (หมดประกัน · ใกล้หมด · ซ่อมบำรุงเกินกำหนด · ตรวจสอบระดับ Major)
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Change password section ────────────────────────────────────────────────────

function ChangePasswordSection() {
  const [currentPw, setCurrentPw]   = useState('');
  const [newPw, setNewPw]           = useState('');
  const [confirmPw, setConfirmPw]   = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError]             = useState('');
  const [success, setSuccess]         = useState(false);

  const changePw = useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) => {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as any).error ?? 'Failed to change password');
      return data;
    },
  });

  const handleSubmit = async () => {
    setError('');
    setSuccess(false);
    if (!currentPw) { setError('Current password is required'); return; }
    if (newPw.length < 6) { setError('New password must be at least 6 characters'); return; }
    if (newPw !== confirmPw) { setError('New passwords do not match'); return; }
    try {
      await changePw.mutateAsync({ currentPassword: currentPw, newPassword: newPw });
      setSuccess(true);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          Password changed successfully.
        </div>
      )}

      <div className="grid gap-2">
        <Label>Current Password</Label>
        <div className="relative">
          <Input
            type={showCurrent ? 'text' : 'password'}
            value={currentPw}
            onChange={(e) => { setCurrentPw(e.target.value); setError(''); setSuccess(false); }}
            placeholder="••••••••"
            className="pr-10"
          />
          <Button type="button" variant="ghost" size="icon"
            className="absolute right-0 top-0 h-full w-10 text-muted-foreground"
            onClick={() => setShowCurrent(!showCurrent)}>
            {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>New Password</Label>
        <div className="relative">
          <Input
            type={showNew ? 'text' : 'password'}
            value={newPw}
            onChange={(e) => { setNewPw(e.target.value); setError(''); setSuccess(false); }}
            placeholder="Min 6 characters"
            className="pr-10"
          />
          <Button type="button" variant="ghost" size="icon"
            className="absolute right-0 top-0 h-full w-10 text-muted-foreground"
            onClick={() => setShowNew(!showNew)}>
            {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>Confirm New Password</Label>
        <div className="relative">
          <Input
            type={showConfirm ? 'text' : 'password'}
            value={confirmPw}
            onChange={(e) => { setConfirmPw(e.target.value); setError(''); setSuccess(false); }}
            placeholder="••••••••"
            className="pr-10"
          />
          <Button type="button" variant="ghost" size="icon"
            className="absolute right-0 top-0 h-full w-10 text-muted-foreground"
            onClick={() => setShowConfirm(!showConfirm)}>
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleSubmit}
        disabled={changePw.isPending}
      >
        <KeyRound className="w-4 h-4" />
        {changePw.isPending ? 'Updating…' : 'Update Password'}
      </Button>
    </div>
  );
}

// ── Main settings page ────────────────────────────────────────────────────────

function SettingsPage() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const { data: settings, isLoading } = useSettings();
  const updateSettings = useUpdateSettings();

  const [hotelName, setHotelName]           = useState('Grand Richmond Hotel');
  const [warrantyAlertDays, setWarrantyAlertDays] = useState('90');
  const [maintenanceFreq, setMaintenanceFreq]   = useState('monthly');
  const [defaultFloorCount, setDefaultFloorCount] = useState('10');
  const [theme, setTheme]     = useState('light');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    if (settings) {
      setHotelName(settings.hotelName);
      setWarrantyAlertDays(settings.warrantyAlertDays);
      setMaintenanceFreq(settings.maintenanceFrequency);
      setDefaultFloorCount(settings.defaultFloorCount);
      setTheme(settings.theme);
      setLanguage(settings.language);
    }
  }, [settings]);

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({
        hotelName,
        warrantyAlertDays,
        maintenanceFrequency: maintenanceFreq,
        defaultFloorCount,
        theme,
        language,
      });
      toast.success('Settings saved successfully');
    } catch {
      toast.error('Failed to save settings');
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-2xl">
        <div>
          <Skeleton className="h-8 w-32 mb-1" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
      </div>
    );
  }

  const sections = [
    {
      id: 'property',
      icon: Building2,
      title: 'Property Settings',
      description: 'Basic hotel and property configuration',
      admin: true,
      content: (
        <div className="space-y-4">
          <div className="grid gap-2">
            <Label>Hotel Name</Label>
            <Input value={hotelName} onChange={(e) => setHotelName(e.target.value)} placeholder="e.g., Grand Richmond Hotel" />
          </div>
          <div className="grid gap-2">
            <Label>Property Code</Label>
            <Input value={settings?.propertyCode ?? 'RCH-001'} disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground">Contact support to change the property code.</p>
          </div>
          <div className="grid gap-2">
            <Label>Default Floor Count</Label>
            <Select value={defaultFloorCount} onValueChange={setDefaultFloorCount}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {[5, 10, 15, 20, 25, 30].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n} floors</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ),
    },
    {
      id: 'notifications',
      icon: Bell,
      title: 'Alert Settings',
      description: 'Configure warranty and maintenance alert thresholds',
      admin: true,
      content: (
        <div className="space-y-4">
          <div className="grid gap-2">
            <Label>Warranty Alert — Days Before Expiry</Label>
            <Select value={warrantyAlertDays} onValueChange={setWarrantyAlertDays}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="60">60 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
                <SelectItem value="180">180 days</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Equipment within this window will be shown as "Warning" status.
            </p>
          </div>
          <div className="grid gap-2">
            <Label>Maintenance Check Frequency</Label>
            <Select value={maintenanceFreq} onValueChange={setMaintenanceFreq}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      ),
    },
    {
      id: 'appearance',
      icon: Palette,
      title: 'Appearance',
      description: 'Display and theme preferences',
      admin: false,
      content: (
        <div className="space-y-4">
          <div className="grid gap-2">
            <Label>Theme</Label>
            <Select value={theme} onValueChange={setTheme}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System default</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="th">ภาษาไทย</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      ),
    },
    {
      id: 'security',
      icon: Shield,
      title: 'Security',
      description: 'Account security and access settings',
      admin: false,
      content: <ChangePasswordSection />,
    },
  ];

  const visibleSections = sections.filter((s) => !s.admin || isAdmin);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-2xl">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          System preferences · Grand Richmond Hotel
        </p>
      </div>

      {/* Account info */}
      <Card className="shadow-sm border-l-4" style={{ borderLeftColor: '#162839' }}>
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-md flex items-center justify-center font-bold text-lg shrink-0"
              style={{ background: '#162839', color: '#fed488', fontFamily: 'Manrope, sans-serif' }}
            >
              {user?.name?.charAt(0).toUpperCase() ?? 'U'}
            </div>
            <div>
              <p className="font-semibold text-foreground">{user?.name ?? 'Unknown'}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              {(user as any)?.department && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Building2 className="w-3 h-3" />
                  {(user as any).department}
                </p>
              )}
            </div>
            <div className="ml-auto">
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded"
                style={
                  user?.role === 'admin'
                    ? { background: '#162839', color: '#fed488' }
                    : user?.role === 'manager'
                      ? { background: '#eff6ff', color: '#1d4ed8' }
                      : { background: '#f1f5f9', color: '#64748b' }
                }
              >
                {user?.role === 'admin' ? 'Administrator' : user?.role === 'manager' ? 'Manager' : 'Staff'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Standard settings sections */}
      <div className="space-y-4">
        {visibleSections.map((section, i) => {
          const Icon = section.icon;
          return (
            <Card key={section.id} className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  <Icon className="w-4 h-4" style={{ color: '#162839' }} />
                  {section.title}
                </CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent>{section.content}</CardContent>
              {i < visibleSections.length - 1 && <Separator />}
            </Card>
          );
        })}
      </div>

      {/* Save main settings */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={updateSettings.isPending}
          className="gap-2 font-semibold"
          style={{ background: '#162839' }}
        >
          <Save className="w-4 h-4" />
          {updateSettings.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      <Separator />

      {/* LINE Notifications — separate from main save */}
      {(isAdmin || user?.role === 'manager' || user?.role === 'staff') && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
              <MessageSquare className="w-4 h-4" style={{ color: '#06C755' }} />
              LINE Notifications
              <Badge variant="outline" className="ml-1 text-[10px] bg-green-50 text-green-700 border-green-200">Per Department</Badge>
            </CardTitle>
            <CardDescription>
              ตั้งค่า LINE Messaging API สำหรับรับแจ้งเตือนอุปกรณ์หมดประกัน, ต้องซ่อมบำรุง และการตรวจสอบประจำแผนก
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LineNotificationsSection
              userRole={user?.role ?? 'staff'}
              userDept={(user as any)?.department ?? null}
            />
          </CardContent>
        </Card>
      )}

      {/* SMTP Email — admin only */}
      {isAdmin && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
              <Mail className="w-4 h-4" style={{ color: '#162839' }} />
              Email Notifications (SMTP)
              <Badge variant="outline" className="ml-1 text-[10px] bg-blue-50 text-blue-700 border-blue-200">Admin Only</Badge>
            </CardTitle>
            <CardDescription>
              ตั้งค่า SMTP สำหรับส่งอีเมลแจ้งเตือนอุปกรณ์หมดประกัน, งานซ่อมบำรุงเกินกำหนด และการตรวจสอบระดับ Major
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SmtpSettingsSection />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
