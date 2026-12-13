"use client"

import { Fragment, useState } from "react"
import { CheckIcon } from "lucide-react"

import { LampiranField, type Lampiran } from "@/components/lampiran"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { klasifikasiArsip as klasifikasiTree, klasifikasiFlat } from "@/lib/klasifikasi-arsip"

export const KELASIFIKASI = klasifikasiFlat.map((k) => k.kode)
export const SIFAT = ["Biasa", "Penting", "Segera", "Rahasia"]
export const CARA_KIRIM = ["Biasa", "Registered", "Paket/Kargo", "Email", "Diantar Langsung"]
export const STATUS: Record<Jenis, string[]> = {
  masuk: ["Belum Diproses", "Dalam Proses", "Selesai"],
  keluar: ["Draft", "Dikirim", "Arsip"],
}

export type Jenis = "masuk" | "keluar"

export type Surat = {
  id: number
  no_agenda: string | null
  tgl_terima?: string | null
  no_surat: string | null
  tgl_surat: string | null
  pengirim?: string | null
  tujuan?: string | null
  perihal: string | null
  kode_klasifikasi: string | null
  sifat: string | null
  tujuan_disposisi?: string | null
  cara_kirim?: string | null
  file_id?: string | null
  file_name?: string | null
  status: string
}

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())
}

type FormState = {
  tgl_terima: string
  tgl_surat: string
  no_surat: string
  pengirim: string
  tujuan: string
  perihal: string
  kode_klasifikasi: string
  sifat: string
  tujuan_disposisi: string
  cara_kirim: string
  status: string
}

function emptyForm(jenis: Jenis): FormState {
  return {
    tgl_terima: today(),
    tgl_surat: today(),
    no_surat: "",
    pengirim: "",
    tujuan: "",
    perihal: "",
    kode_klasifikasi: jenis === "masuk" ? "TU.01.01" : "TU.01.02",
    sifat: SIFAT[0],
    tujuan_disposisi: "",
    cara_kirim: CARA_KIRIM[0],
    status: STATUS[jenis][0],
  }
}

function fromSurat(s: Surat, jenis: Jenis): FormState {
  return {
    tgl_terima: s.tgl_terima ?? today(),
    tgl_surat: s.tgl_surat ?? today(),
    no_surat: s.no_surat ?? "",
    pengirim: s.pengirim ?? "",
    tujuan: s.tujuan ?? "",
    perihal: s.perihal ?? "",
    kode_klasifikasi: s.kode_klasifikasi ?? (jenis === "masuk" ? "TU.01.01" : "TU.01.02"),
    sifat: s.sifat ?? SIFAT[0],
    tujuan_disposisi: s.tujuan_disposisi ?? "",
    cara_kirim: s.cara_kirim ?? CARA_KIRIM[0],
    status: s.status ?? STATUS[jenis][0],
  }
}

/**
 * Dialog form surat: satu komponen untuk create (tanpa `surat`) dan edit (dengan `surat`).
 * create: POST /api/surat (no. agenda dibuat server). edit: PUT /api/surat/:id.
 */
function Field({
  id,
  label,
  required,
  className,
  children,
}: {
  id: string
  label: string
  required?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </Label>
      <div className="mt-1">{children}</div>
    </div>
  )
}

function FieldSelect({
  id,
  label,
  value,
  onChange,
  placeholder,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: string[]
}) {
  return (
    <Field id={id} label={label}>
      <Select value={value} onValueChange={(v) => onChange(v ?? "")}>
        <SelectTrigger id={id} className="h-9 w-full data-[size=default]:h-9">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {[...new Set([...options, value])].filter(Boolean).map((k) => (
            <SelectItem key={k} value={k}>
              {k}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function SuratFormDialog({
  jenis,
  surat,
  open,
  onOpenChange,
  onSaved,
}: {
  jenis: Jenis
  surat?: Surat | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onSaved: (m: { ok: boolean; text: string }) => void
}) {
  const isEdit = !!surat
  const isMasuk = jenis === "masuk"
  const [form, setForm] = useState<FormState>(
    surat ? fromSurat(surat, jenis) : emptyForm(jenis),
  )
  const [lampiran, setLampiran] = useState<Lampiran | null>(
    surat?.file_id ? { file_id: surat.file_id, file_name: surat.file_name || "Lampiran" } : null,
  )
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    try {
      const payload = {
        ...form,
        jenis,
        file_id: lampiran?.file_id ?? "",
        file_name: lampiran?.file_name ?? "",
      }
      const res = isEdit
        ? await fetch(`/api/surat/${surat.id}?jenis=${jenis}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/surat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
      const data = await res.json()
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan")
        return
      }
      onSaved(
        isEdit
          ? { ok: true, text: `Perubahan surat ${surat.no_agenda} tersimpan.` }
          : { ok: true, text: `Surat ${jenis} dicatat! No. Agenda: ${data.no_agenda}` },
      )
      onOpenChange(false)
    } catch {
      setErr("Koneksi gagal, coba lagi")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="max-h-[calc(100svh-2rem)] gap-0 overflow-y-auto p-5 sm:max-w-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="text-sm font-bold">
            {isEdit ? `Ubah Surat ${isMasuk ? "Masuk" : "Keluar"}` : `Catat Surat ${isMasuk ? "Masuk" : "Keluar"}`}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEdit ? (
              <>No. Agenda <span className="font-mono font-bold text-primary">{surat?.no_agenda || "-"}</span> tetap (tidak diubah).</>
            ) : (
              <>Nomor agenda dibuat otomatis oleh sistem ({isMasuk ? "SM" : "SK"}-xxx).</>
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-3 pt-3">
          <div className="grid gap-x-3 gap-y-2.5 sm:grid-cols-6">
            <Field id={`no_surat-${jenis}`} label="Nomor Surat" required className="sm:col-span-3">
              <Input
                id={`no_surat-${jenis}`}
                value={form.no_surat}
                onChange={set("no_surat")}
                required
                aria-required="true"
                className="h-9"
                placeholder={isMasuk ? "mis. 001/SMANSA/VIII/2026" : "mis. 002/SMANSA/VIII/2026"}
              />
            </Field>

            {isMasuk ? (
              <Field id={`tgl_terima-${jenis}`} label="Tanggal Diterima" className="sm:col-span-3">
                <Input id={`tgl_terima-${jenis}`} type="date" value={form.tgl_terima} onChange={set("tgl_terima")} className="h-9" />
              </Field>
            ) : (
              <div className="sm:col-span-3">
                <FieldSelect
                  id={`cara_kirim-${jenis}`}
                  label="Cara Kirim"
                  value={form.cara_kirim}
                  onChange={(v) => setForm((f) => ({ ...f, cara_kirim: v }))}
                  placeholder="Pilih cara kirim"
                  options={CARA_KIRIM}
                />
              </div>
            )}

            <Field id={`tgl_surat-${jenis}`} label="Tanggal Surat" className="sm:col-span-2">
              <Input id={`tgl_surat-${jenis}`} type="date" value={form.tgl_surat} onChange={set("tgl_surat")} className="h-9" />
            </Field>
            <div className="sm:col-span-2">
              <FieldSelect
                id={`sifat-${jenis}`}
                label="Sifat Surat"
                value={form.sifat}
                onChange={(v) => setForm((f) => ({ ...f, sifat: v }))}
                placeholder="Pilih sifat"
                options={SIFAT}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldSelect
                id={`status-${jenis}`}
                label="Status"
                value={form.status}
                onChange={(v) => setForm((f) => ({ ...f, status: v }))}
                placeholder="Pilih status"
                options={STATUS[jenis]}
              />
            </div>

            <Field id={`klasifikasi-${jenis}`} label="Kode Klasifikasi" className="sm:col-span-6">
              <Select value={form.kode_klasifikasi} onValueChange={(v) => setForm((f) => ({ ...f, kode_klasifikasi: v ?? "" }))}>
                <SelectTrigger id={`klasifikasi-${jenis}`} className="h-9 w-full data-[size=default]:h-9">
                  <SelectValue placeholder="Pilih klasifikasi" />
                </SelectTrigger>
                <SelectContent>
                  {klasifikasiTree.map((root) => (
                    <SelectGroup key={`${root.kode}|${root.nama}`}>
                      <SelectLabel>{`${root.kode} - ${root.nama}`}</SelectLabel>
                      {root.children?.length
                        ? root.children.map((sub) =>
                            sub.children?.length ? (
                              <Fragment key={`${sub.kode}|${sub.nama}`}>
                                {sub.children.map((leaf) => (
                                  <SelectItem key={`${leaf.kode}|${leaf.nama}`} value={leaf.kode}>
                                    {`${leaf.kode} - ${leaf.nama}`}
                                  </SelectItem>
                                ))}
                              </Fragment>
                            ) : (
                              <SelectItem key={`${sub.kode}|${sub.nama}`} value={sub.kode}>
                                {`${sub.kode} - ${sub.nama}`}
                              </SelectItem>
                            ),
                          )
                        : (
                          <SelectItem key={`${root.kode}|${root.nama}`} value={root.kode}>
                            {`${root.kode} - ${root.nama}`}
                          </SelectItem>
                        )}
                    </SelectGroup>
                  ))}
                  {form.kode_klasifikasi && !klasifikasiFlat.some((k) => k.kode === form.kode_klasifikasi) ? (
                    <SelectGroup>
                      <SelectLabel>Kode lama</SelectLabel>
                      <SelectItem value={form.kode_klasifikasi}>{form.kode_klasifikasi}</SelectItem>
                    </SelectGroup>
                  ) : null}
                </SelectContent>
              </Select>
            </Field>

            <Field
              id={`pihak-${jenis}`}
              label={isMasuk ? "Pengirim / Instansi Asal" : "Tujuan / Alamat Yang Dituju"}
              className="sm:col-span-6"
            >
              <Input
                id={`pihak-${jenis}`}
                value={isMasuk ? form.pengirim : form.tujuan}
                onChange={set(isMasuk ? "pengirim" : "tujuan")}
                className="h-9"
                placeholder={isMasuk ? "mis. Dinas Pendidikan Jawa Barat" : "mis. Cabang Dinas Pendidikan Wilayah IV"}
              />
            </Field>

            <Field id={`perihal-${jenis}`} label="Perihal / Isi Ringkas" className="sm:col-span-6">
              <Textarea
                id={`perihal-${jenis}`}
                value={form.perihal}
                onChange={set("perihal")}
                rows={2}
                placeholder="mis. Undangan rapat koordinasi"
              />
            </Field>

            {isMasuk ? (
              <Field id={`disposisi-${jenis}`} label="Tujuan Disposisi" className="sm:col-span-6">
                <Input
                  id={`disposisi-${jenis}`}
                  value={form.tujuan_disposisi}
                  onChange={set("tujuan_disposisi")}
                  className="h-9"
                  placeholder="Kepala Sekolah / Wakasek / TU"
                />
              </Field>
            ) : null}

            <LampiranField
              value={lampiran}
              jenis={jenis}
              id={surat?.id}
              onChange={(l) => setLampiran(l)}
              label={isMasuk ? "Scan Surat Masuk (PDF / gambar)" : "Scan Surat Keluar (PDF / gambar)"}
            />
          </div>

          <p role="status" aria-live="polite" className="text-xs font-medium text-destructive">
            {err}
          </p>

          <Separator className="mt-1" />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-9" onClick={() => onOpenChange(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" className="h-9" disabled={saving}>
              {saving ? <Spinner /> : <CheckIcon />}
              {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : `Simpan Surat ${isMasuk ? "Masuk" : "Keluar"}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
