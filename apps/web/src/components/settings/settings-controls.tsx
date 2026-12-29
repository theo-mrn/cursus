"use client";

import { useState, useTransition } from "react";
import { CircleCheck, CircleX, RotateCcw, Square } from "lucide-react";
import { resetProgress, stopAllLabs } from "@/app/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <Alert role="status" variant={ok ? "default" : "destructive"}>
      {ok ? <CircleCheck className="text-success!" /> : <CircleX />}
      <AlertDescription className={cn(ok ? "text-foreground" : "text-destructive")}>{children}</AlertDescription>
    </Alert>
  );
}

export function ResetProgress({ tracks }: { tracks: { slug: string; title: string }[] }) {
  const [scope, setScope] = useState<string>(tracks[0]?.slug ?? "");
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const selected = scope === "*" ? "toute ta progression" : `le cours « ${tracks.find((t) => t.slug === scope)?.title ?? scope} »`;
  const items = [...tracks.map((t) => ({ value: t.slug, label: `Cours : ${t.title}` })), { value: "*", label: "Tout (série de jours comprise)" }];

  function confirm() {
    setConfirming(false);
    startTransition(async () => {
      const res = await resetProgress(scope === "*" ? null : scope);
      setMessage(res.ok ? { ok: true, text: `C'est fait : ${selected} repart de zéro.` } : { ok: false, text: res.error });
    });
  }

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="reset-scope">Portée</FieldLabel>
        <Select
          items={items}
          value={scope}
          onValueChange={(v) => {
            setScope(String(v));
            setMessage(null);
          }}
        >
          <SelectTrigger id="reset-scope" className="w-full sm:w-80">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tracks.map((t) => (
              <SelectItem key={t.slug} value={t.slug}>
                Cours : {t.title}
              </SelectItem>
            ))}
            <SelectSeparator />
            <SelectItem value="*">Tout (série de jours comprise)</SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>
          Efface les leçons terminées, les tentatives de quiz et les questions de labs validées {scope === "*" ? "de toute ta progression" : `du cours « ${tracks.find((t) => t.slug === scope)?.title ?? scope} »`}. Pense à exporter avant si tu veux garder une trace.
        </FieldDescription>
      </Field>

      <div>
        <Dialog open={confirming} onOpenChange={setConfirming}>
          <DialogTrigger render={<Button variant="destructive" disabled={pending} className="border-destructive/40 bg-destructive/15 text-red-300 hover:bg-destructive/25" />}>
            <RotateCcw data-icon="inline-start" />
            {pending ? "Effacement…" : "Remettre à zéro"}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remettre à zéro {selected} ?</DialogTitle>
              <DialogDescription>
                Les leçons terminées, les tentatives de quiz et les questions de labs validées seront effacées. Cette action est
                définitive.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Annuler</DialogClose>
              <Button variant="destructive" onClick={confirm}>
                Confirmer l&apos;effacement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {message && <Status ok={message.ok}>{message.text}</Status>}
    </FieldGroup>
  );
}

export function StopLabs({ running }: { running: number }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button
          variant="outline"
          disabled={pending || running === 0}
          onClick={() =>
            startTransition(async () => {
              const res = await stopAllLabs();
              const n = res.stopped ?? 0;
              setMessage(res.ok ? { ok: true, text: `${n} lab${n > 1 ? "s" : ""} arrêté${n > 1 ? "s" : ""}` } : { ok: false, text: res.error });
            })
          }
        >
          <Square data-icon="inline-start" className="size-3 fill-current" />
          {pending ? "Arrêt…" : "Arrêter tous les labs"}
        </Button>
      </div>
      {message && <Status ok={message.ok}>{message.text}</Status>}
    </div>
  );
}
