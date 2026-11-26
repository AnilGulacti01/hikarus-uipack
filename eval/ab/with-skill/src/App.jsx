import { useEffect, useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { DayPicker } from "react-day-picker";
import { Toaster, toast } from "sonner";
import { Command } from "cmdk";
import Joyride from "react-joyride";
import { FilePond } from "react-filepond";
import { Bell, CalendarDays, Gauge, LifeBuoy, Search, Settings, Users } from "lucide-react";
import "filepond/dist/filepond.min.css";
import "react-day-picker/style.css";

const REVENUE = [
  { ay: "Oca", tutar: 18400 },
  { ay: "Şub", tutar: 21200 },
  { ay: "Mar", tutar: 19800 },
  { ay: "Nis", tutar: 26400 },
  { ay: "May", tutar: 28900 },
  { ay: "Haz", tutar: 31200 },
  { ay: "Tem", tutar: 29800 },
  { ay: "Ağu", tutar: 35600 },
  { ay: "Eyl", tutar: 38900 },
  { ay: "Eki", tutar: 42100 },
  { ay: "Kas", tutar: 46800 },
  { ay: "Ara", tutar: 51200 }
];

const REQUESTS = [
  { no: 1041, musteri: "Ayşe Kaya", konu: "Fatura hatası", oncelik: "Yüksek", durum: "Açık", tutar: 3200 },
  { no: 1042, musteri: "Mert Demir", konu: "API anahtarı", oncelik: "Orta", durum: "Yanıtlandı", tutar: 1200 },
  { no: 1043, musteri: "Zeynep Ak", konu: "Entegrasyon", oncelik: "Yüksek", durum: "Açık", tutar: 5400 },
  { no: 1044, musteri: "Can Yıldız", konu: "İade talebi", oncelik: "Düşük", durum: "Kapalı", tutar: 800 },
  { no: 1045, musteri: "Elif Su", konu: "Plan yükseltme", oncelik: "Orta", durum: "Açık", tutar: 2100 },
  { no: 1046, musteri: "Bora Tan", konu: "Şifre sıfırlama", oncelik: "Düşük", durum: "Kapalı", tutar: 0 },
  { no: 1047, musteri: "Deniz Ar", konu: "Rapor dışa aktarma", oncelik: "Orta", durum: "Yanıtlandı", tutar: 1600 },
  { no: 1048, musteri: "Selin Koç", konu: "Webhook hatası", oncelik: "Yüksek", durum: "Açık", tutar: 4300 }
];

const col = createColumnHelper();

const STEPS = [
  { target: ".metrics", content: "Destek metrikleri: açık talep, yanıt süresi, memnuniyet, gelir." },
  { target: ".requests", content: "Talepleri arayın; başlığa tıklayarak sıralayın." },
  { target: ".palette-trigger", content: "Ctrl+K komut paletini açar." }
];

export default function App() {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState({
    from: new Date(2026, 10, 1),
    to: new Date(2026, 10, 26)
  });
  const [showCalendar, setShowCalendar] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourRun, setTourRun] = useState(false);
  const [uploads, setUploads] = useState([]);

  const columns = useMemo(
    () => [
      col.accessor("no", { header: "No" }),
      col.accessor("musteri", { header: "Müşteri" }),
      col.accessor("konu", { header: "Konu" }),
      col.accessor("oncelik", { header: "Öncelik" }),
      col.accessor("durum", { header: "Durum" }),
      col.accessor("tutar", {
        header: "Tutar (₺)",
        cell: (info) => info.getValue().toLocaleString("tr-TR")
      })
    ],
    []
  );

  const table = useReactTable({
    data: REQUESTS,
    columns,
    state: { globalFilter: query },
    onGlobalFilterChange: setQuery,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel()
  });

  const total = useMemo(
    () => REQUESTS.reduce((sum, item) => sum + item.tutar, 0),
    []
  );

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((state) => !state);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const label = `${range.from.toLocaleDateString("tr-TR")} – ${range.to.toLocaleDateString("tr-TR")}`;

  return (
    <div className="app">
      <aside className="side">
        <h1>Atlas</h1>
        <nav>
          <button className="link on"><Gauge size={18} /> Genel Bakış</button>
          <button className="link"><Users size={18} /> Müşteriler</button>
          <button className="link"><LifeBuoy size={18} /> Talepler</button>
          <button className="link"><Settings size={18} /> Ayarlar</button>
        </nav>
        <button className="start-tour" onClick={() => setTourRun(true)}>Turu başlat</button>
      </aside>

      <main>
        <div className="toolbar">
          <label className="find">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Talep ara…"
            />
          </label>
          <button className="chip palette-trigger" onClick={() => setPaletteOpen(true)}>
            Ctrl+K
          </button>
          <button className="chip" onClick={() => toast.info("Bildirim yok")}>
            <Bell size={18} />
          </button>
        </div>

        <div className="metrics">
          {[
            ["Açık talep", "27", "+4 bugün"],
            ["Ortalama yanıt", "1s 12d", "-18 dk"],
            ["Memnuniyet", "%96", "+2 puan"],
            ["Aylık gelir", `${total.toLocaleString("tr-TR")} ₺`, "+12%"]
          ].map(([name, value, delta]) => (
            <div className="panel metric" key={name}>
              <span>{name}</span>
              <b>{value}</b>
              <em>{delta}</em>
            </div>
          ))}
        </div>

        <div className="columns">
          <section className="panel requests">
            <div className="panel-title">
              <h2>Talepler</h2>
              <button className="chip" onClick={() => setQuery("")}>Temizle</button>
            </div>
            <table>
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th key={header.id} onClick={header.column.getToggleSortingHandler()}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" ? " ↑" : ""}
                        {header.column.getIsSorted() === "desc" ? " ↓" : ""}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="right">
            <section className="panel">
              <div className="panel-title">
                <h2>Gelir</h2>
                <button className="chip" onClick={() => setShowCalendar((state) => !state)}>
                  <CalendarDays size={14} /> {label}
                </button>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={REVENUE}>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 3" />
                  <XAxis dataKey="ay" stroke="#8a97ab" />
                  <YAxis stroke="#8a97ab" />
                  <Tooltip contentStyle={{ background: "#111827", border: "1px solid #243044" }} />
                  <Line type="monotone" dataKey="tutar" stroke="#22d3ee" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
              {showCalendar && (
                <div className="calendar">
                  <DayPicker
                    mode="range"
                    selected={range}
                    onSelect={(next) => next && setRange(next)}
                  />
                </div>
              )}
            </section>

            <section className="panel">
              <div className="panel-title"><h2>Dosya yükle</h2></div>
              <FilePond
                allowMultiple
                credits={false}
                instantUpload={false}
                onupdatefiles={(items) => {
                  setUploads(items.map((item) => item.file.name));
                  if (items.length) toast.success("Dosyalar eklendi");
                }}
              />
              {uploads.length > 0 && (
                <p className="file-list">{uploads.join(" · ")}</p>
              )}
            </section>
          </div>
        </div>
      </main>

      <Command.Dialog open={paletteOpen} onOpenChange={setPaletteOpen} label="Komut paleti">
        <Command.Input placeholder="Komut veya müşteri ara…" />
        <Command.List>
          <Command.Empty>Sonuç yok.</Command.Empty>
          <Command.Group heading="Sayfalar">
            <Command.Item onSelect={() => setPaletteOpen(false)}>Genel Bakış</Command.Item>
            <Command.Item onSelect={() => setPaletteOpen(false)}>Müşteriler</Command.Item>
            <Command.Item onSelect={() => setPaletteOpen(false)}>Talepler</Command.Item>
          </Command.Group>
          <Command.Group heading="Eylemler">
            <Command.Item
              onSelect={() => {
                setPaletteOpen(false);
                toast.success("Rapor oluşturuldu");
              }}
            >
              Rapor oluştur
            </Command.Item>
            <Command.Item
              onSelect={() => {
                setPaletteOpen(false);
                setTourRun(true);
              }}
            >
              Turu başlat
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command.Dialog>

      <Toaster theme="dark" richColors position="bottom-right" />
      <Joyride
        steps={STEPS}
        run={tourRun}
        continuous
        showSkipButton
        callback={(data) => {
          if (data.status === "finished" || data.status === "skipped") setTourRun(false);
        }}
        styles={{ options: { backgroundColor: "#111827", textColor: "#e5e7eb" } }}
      />
    </div>
  );
}
