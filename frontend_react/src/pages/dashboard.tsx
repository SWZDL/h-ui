import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  CalendarClockIcon,
  LaptopIcon,
  LinkIcon,
  QrCodeIcon,
  RefreshCwIcon,
  Share2Icon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TimerIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getAccountApi, verifyDefaultPassApi } from "@/api/account";
import { hysteria2SubscribeUrlApi, hysteria2UrlApi } from "@/api/hysteria2";
import { vlessSubscribeUrlApi, vlessUrlApi } from "@/api/vless";
import { QrCodeDialog } from "@/components/common/qr-code-dialog";
import { StatCard, TinyBadge } from "@/components/common/stat-card";
import { SystemStatus } from "@/components/dashboard/system-status";
import { LogoMark } from "@/components/logo";
import { PageHeader } from "@/components/page-header";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/auth";
import { useHostInfo } from "@/hooks/use-host-info";
import { useI18n } from "@/i18n";
import { copyTextFromPromise } from "@/lib/io";
import {
  formatBytes,
  formatDateTimeValue,
  formatStorageUnit,
  timestampToDateTime,
} from "@/lib/format";
import type { AccountVo } from "@/types/api";

interface QrState {
  open: boolean;
  title: string;
  src: string;
}

const EMPTY_QR: QrState = { open: false, title: "", src: "" };
const DASHBOARD_REFRESH_INTERVAL = 30_000;

export function DashboardPage() {
  const { t } = useI18n();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const host = useHostInfo();
  // Only a running service can hand out working links; keep every action
  // visible until the first monitoring reply arrives.
  const services = {
    hysteria2: host ? host.hysteria2Running : true,
    vless: host ? host.vlessRunning : true,
  };

  const [account, setAccount] = useState<AccountVo | null>(null);
  const [qr, setQr] = useState<QrState>(EMPTY_QR);
  const [defaultPassword, setDefaultPassword] = useState(false);
  // Bumped by the page-level refresh button so the status panel reloads with
  // the account card instead of only reacting to its own interval.
  const [refreshSignal, setRefreshSignal] = useState(0);

  const loadAccount = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getAccountApi({ id: user.id });
      setAccount(data);
    } catch {
      /* toast handled by the API layer */
    }
  }, [user]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void loadAccount();
    };
    const timer = window.setInterval(
      refreshIfVisible,
      DASHBOARD_REFRESH_INTERVAL
    );
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [loadAccount]);

  useEffect(() => {
    if (!isAdmin) return;
    verifyDefaultPassApi()
      .then(setDefaultPassword)
      .catch(() => setDefaultPassword(false));
  }, [isAdmin]);

  const greeting = () => {
    const hours = new Date().getHours();
    const name = account?.username ?? user?.username ?? "";
    if (hours >= 6 && hours < 8) return t("info.greeting1");
    if (hours >= 8 && hours < 12) return `${t("info.greeting2")}${name}`;
    if (hours >= 12 && hours < 18) return `${t("info.greeting3")}${name}`;
    if (hours >= 18 && hours < 24) return `${t("info.greeting4")}${name}`;
    return t("info.greeting5");
  };

  const copy = async (textPromise: Promise<string>) => {
    const ok = await copyTextFromPromise(textPromise);
    if (ok) toast.success(t("common.copySuccess"));
    else toast.error(t("common.copyFailed"));
  };

  const refreshAll = () => {
    void loadAccount();
    setRefreshSignal((value) => value + 1);
  };

  const handleSubscribe = () => {
    if (!user) return;
    void copy(
      hysteria2SubscribeUrlApi({
        accountId: user.id,
        protocol: window.location.protocol,
        host: window.location.host,
      }).then((data) => data.url)
    );
  };

  const handleSubscribeQr = async () => {
    if (!user) return;
    try {
      const data = await hysteria2SubscribeUrlApi({
        accountId: user.id,
        protocol: window.location.protocol,
        host: window.location.host,
      });
      setQr({
        open: true,
        title: t("dashboard.qrSubscribeTitle"),
        src: `data:image/png;base64,${data.qrCode}`,
      });
    } catch {
      /* handled globally */
    }
  };

  const handleVlessSubscribe = () => {
    if (!user) return;
    void copy(
      vlessSubscribeUrlApi({
        accountId: user.id,
        protocol: window.location.protocol,
        host: window.location.host,
      }).then((data) => data.url)
    );
  };

  const handleVlessSubscribeQr = async () => {
    if (!user) return;
    try {
      const data = await vlessSubscribeUrlApi({
        accountId: user.id,
        protocol: window.location.protocol,
        host: window.location.host,
      });
      setQr({
        open: true,
        title: t("dashboard.qrSubscribeTitle"),
        src: `data:image/png;base64,${data.qrCode}`,
      });
    } catch {
      /* handled globally */
    }
  };

  const handleVlessNodeUrl = () => {
    if (!user) return;
    void copy(vlessUrlApi({ accountId: user.id }).then((data) => data.url));
  };

  const handleVlessNodeQr = async () => {
    if (!user) return;
    try {
      const data = await vlessUrlApi({ accountId: user.id });
      setQr({
        open: true,
        title: t("dashboard.qrNodeTitle"),
        src: `data:image/png;base64,${data.qrCode}`,
      });
    } catch {
      /* handled globally */
    }
  };

  const handleNodeUrl = () => {
    if (!user) return;
    void copy(
      hysteria2UrlApi({
        accountId: user.id,
        hostname: window.location.hostname,
      }).then((data) => data.url)
    );
  };

  const handleNodeQr = async () => {
    if (!user) return;
    try {
      const data = await hysteria2UrlApi({
        accountId: user.id,
        hostname: window.location.hostname,
      });
      setQr({
        open: true,
        title: t("dashboard.qrNodeTitle"),
        src: `data:image/png;base64,${data.qrCode}`,
      });
    } catch {
      /* handled globally */
    }
  };

  const quota = account?.quota ?? 0;
  const used = (account?.download ?? 0) + (account?.upload ?? 0);
  const unlimited = quota === -1;
  const usagePercent = !unlimited && quota > 0 ? (used / quota) * 100 : undefined;
  const insecure = window.location.protocol !== "https:";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        actions={
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCwIcon data-icon="inline-start" />
            {t("common.refresh")}
          </Button>
        }
      />

      <Card className="relative overflow-hidden border-0 bg-foreground text-background ring-0 dark:bg-card dark:text-card-foreground dark:ring-1 dark:ring-foreground/10">
        <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-white/8 blur-3xl dark:bg-primary/8" />
        <CardHeader>
          <CardTitle className="text-xs font-medium tracking-[0.14em] text-background/55 uppercase dark:text-muted-foreground">
            {t("dashboard.greeting")}
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-background/25 font-mono text-[10px] text-background/75 uppercase dark:border-border dark:text-muted-foreground"
            >
              {account?.role ?? (isAdmin ? "admin" : "user")}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <LogoMark className="size-14 rounded-2xl" />
              <div className="flex flex-col gap-1">
                <p className="font-serif text-2xl leading-snug font-normal tracking-tight text-balance md:text-[28px]">
                  {greeting()}
                </p>
                <p className="text-sm text-background/60 dark:text-muted-foreground">
                  {t("dashboard.memberSince", {
                    date: formatDateTimeValue(account?.createTime),
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {services.hysteria2 && (
                <>
              <Button
                size="sm"
                className="bg-background text-foreground hover:bg-background/85 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/85"
                onClick={() => void handleSubscribe()}
              >
                <Share2Icon data-icon="inline-start" />
                {t("common.subscribe")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleSubscribeQr()}
              >
                <QrCodeIcon data-icon="inline-start" />
                {t("common.subscribeQrCode")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleNodeUrl()}
              >
                <LinkIcon data-icon="inline-start" />
                {t("common.nodeUrl")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleNodeQr()}
              >
                <QrCodeIcon data-icon="inline-start" />
                {t("common.nodeQrCode")}
              </Button>
                </>
              )}
              {services.vless && (
                <>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleVlessSubscribe()}
              >
                <Share2Icon data-icon="inline-start" />
                {t("common.vlessSubscribe")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleVlessSubscribeQr()}
              >
                <QrCodeIcon data-icon="inline-start" />
                {t("common.vlessSubscribeQrCode")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleVlessNodeUrl()}
              >
                <LinkIcon data-icon="inline-start" />
                {t("common.vlessNodeUrl")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background dark:border-border dark:text-foreground dark:hover:bg-muted dark:hover:text-foreground"
                onClick={() => void handleVlessNodeQr()}
              >
                <QrCodeIcon data-icon="inline-start" />
                {t("common.vlessNodeQrCode")}
              </Button>
                </>
              )}
            </div>
          </div>

          <Separator className="bg-background/12 dark:bg-border" />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-background/10 text-background/80 dark:bg-muted dark:text-muted-foreground">
                <LaptopIcon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-background/55 dark:text-muted-foreground">
                  {t("dashboard.activeSessions")}
                </span>
                <span className="text-sm font-medium tabular-nums">
                  {account?.device ?? 0} / {account?.deviceNo ?? "—"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-background/10 text-background/80 dark:bg-muted dark:text-muted-foreground">
                <TimerIcon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-background/55 dark:text-muted-foreground">
                  {t("dashboard.lastConnection")}
                </span>
                <span className="text-sm font-medium tabular-nums">
                  {account?.conAt
                    ? timestampToDateTime(account.conAt)
                    : t("dashboard.noConnectionYet")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-background/10 text-background/80 dark:bg-muted dark:text-muted-foreground">
                <CalendarClockIcon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-background/55 dark:text-muted-foreground">
                  {t("account.expireTime")}
                </span>
                <span className="text-sm font-medium tabular-nums">
                  {timestampToDateTime(account?.expireTime)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (defaultPassword || insecure) && (
        <div className="grid gap-3 lg:grid-cols-2">
          {defaultPassword && (
            <Alert>
              <ShieldAlertIcon />
              <AlertTitle>{t("dashboard.defaultPassTitle")}</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-2.5">
                <span>{t("dashboard.defaultPassDescription")}</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => navigate("/account/list?focus=change-pass")}
                >
                  {t("dashboard.fixPassword")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {insecure && (
            <Alert>
              <ShieldCheckIcon />
              <AlertTitle>{t("dashboard.noHttpsTitle")}</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-2.5">
                <span>{t("dashboard.noHttpsDescription")}</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => navigate("/config/list?focus=huiHttps")}
                >
                  {t("dashboard.enableHttps")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">{t("dashboard.nodeTrafficHint")}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("account.quota")}
          icon={ShieldCheckIcon}
          value={
            unlimited ? t("common.unlimited") : formatBytes(quota)
          }
          badge={
            <TinyBadge>{unlimited ? "∞" : formatStorageUnit(quota)}</TinyBadge>
          }
          progress={usagePercent}
          hint={
            unlimited
              ? t("dashboard.quotaNoLimit")
              : `${t("dashboard.used")} ${formatBytes(used)}${
                  usagePercent !== undefined
                    ? ` · ${t("dashboard.usedPercent", {
                        percent: usagePercent.toFixed(1),
                      })}`
                    : ""
                }`
          }
        />
        <StatCard
          label={t("account.hysteria2Traffic")}
          icon={ArrowDownToLineIcon}
          value={formatBytes((account?.hysteria2Download ?? 0) + (account?.hysteria2Upload ?? 0))}
          badge={<TinyBadge>{formatStorageUnit((account?.hysteria2Download ?? 0) + (account?.hysteria2Upload ?? 0))}</TinyBadge>}
          hint={`↓ ${formatBytes(account?.hysteria2Download ?? 0)} · ↑ ${formatBytes(account?.hysteria2Upload ?? 0)}`}
        />
        <StatCard
          label={t("account.vlessTraffic")}
          icon={ArrowUpFromLineIcon}
          value={formatBytes((account?.vlessDownload ?? 0) + (account?.vlessUpload ?? 0))}
          badge={<TinyBadge>{formatStorageUnit((account?.vlessDownload ?? 0) + (account?.vlessUpload ?? 0))}</TinyBadge>}
          hint={`↓ ${formatBytes(account?.vlessDownload ?? 0)} · ↑ ${formatBytes(account?.vlessUpload ?? 0)}`}
        />
        <StatCard
          label={t("account.expireTime")}
          icon={CalendarClockIcon}
          value={
            account?.expireTime
              ? timestampToDateTime(account.expireTime)
              : "—"
          }
          hint={
            account?.kickUtilTime && account.kickUtilTime > Date.now()
              ? t("account.kickUtilTimeLast")
              : undefined
          }
        />
      </div>

      <SystemStatus refreshSignal={refreshSignal} />

      <QrCodeDialog
        open={qr.open}
        onOpenChange={(open) => setQr((prev) => ({ ...prev, open }))}
        title={qr.title}
        src={qr.src}
      />
    </div>
  );
}
