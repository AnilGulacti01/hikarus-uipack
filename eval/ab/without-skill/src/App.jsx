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
import { useDropzone } from "react-dropzone";
import {
  Bell,
  Calendar as CalendarIcon,
  LayoutDashboard,
  LifeBuoy,
  Search,
  Settings,
  UploadCloud,
  Users,
  X
} from "lucide-react";
import "react-day-picker/style.css";

const revenue = [
  { month: "Oca", gelir: 18400 },
  { month: "Şub", gelir: 21200 },
  { month: "Mar", gelir: 19800 },
  { month: "Nis", gelir: 26400 },
  { month: "May", gelir: 28900 },
  { month: "Haz", gelir: 31200 },
  { month: "Tem", gelir: 29800 },
  { month: "Ağu", gelir: 35600 },
  { month: "Eyl", gelir: 38900 },
  { month: "Eki", gelir: 42100 },
  { month: "Kas", gelir: 46800 },
  { month: "Ara", gelir: 51200 }
];

const tickets = [
  { id: 1041, musteri: "Ayşe Kaya", konu: "Fatura hatası", oncelik: "Yüksek", durum: "Açık", tutar: 3200 },
  { id: 1042, musteri: "Mert Demir", konu: "API anahtarı", oncelik: "Orta", durum: "Yanıtlandı", tutar: 1200 },
  { id: 1043, musteri: "Zeynep Ak", konu: "Entegrasyon", oncelik: "Yüksek", durum: "Açık", tutar: 5400 },
  { id: 1044, musteri: "Can Yıldız", konu: "İade talebi", oncelik: "Düşük", durum: "Kapalı", tutar: 800 },
  { id: 1045, musteri: "Elif Su", konu: "Plan yükseltme", oncelik: "Orta", durum: "Açık", tutar: 2100 },
  { id: 1046, musteri: "Bora Tan", konu: "Şifre sıfırlama", oncelik: "Düşük", durum: "Kapalı", tutar: 0 },
  { id: 1047, musteri: "Deniz Ar", konu: "Rapor dışa aktarma", oncelik: "Orta", durum: "Yanıtlandı", tutar: 1600 },
  { id: 1048, musteri: "Selin Koç", konu: "Webhook hatası", oncelik: "Yüksek", durum: "Açık", tutar: 4300 }
];

const columnHelper = createColumnHelper();

const columns = [
  columnHelper.accessor("id", { header: "No" }),
  columnHelper.accessor("musteri", { header: "Müşteri" }),
  columnHelper.accessor("konu", { header: "Konu" }),
  columnHelper.accessor("oncelik", { header: "Öncelik" }),
  columnHelper.accessor("durum", { header: "Durum" }),
  columnHelper.accessor("tutar", {
    header: "Tutar (₺)",
    cell: (info) => info.getValue().toLocaleString("tr-TR")
  })
];

const tourSteps = [
  { target: ".kpi-grid", content: "Günün özet metrikleri burada." },
  { target: ".table-card", content: "Talepleri arayın, sütunlara göre sıralayın." },
  { target: '[data-tour="palette"]', content: "Ctrl+K ile her yere komut paletinden ulaşın." }
];

export default function App() {
  const [filter, setFilter] = useState("");
  const [range, setRange] = useState({
    from: new Date(2026, 10, 1),
    to: new Date(2026, 10, 26)
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourRun, setTourRun] = useState(false);
  const [uploads, setUploads] = useState([]);

  const table = useReactTable({
    data: tickets,
    columns,
    state: { globalFilter: filter },
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel()
  });

  const total = useMemo(
    () => tickets.reduce((sum, item) => sum + item.tutar, 0),
    []
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => {
      setUploads((prev) => [...prev, ...files.map((file) => file.name)]);
      toast.success(`${files.length} dosya yüklendi`);
    }
  });

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rangeLabel = `${range.from.toLocaleDateString("tr-TR")} – ${range.to.toLocaleDateString("tr-TR")}`;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Nexus</div>
        <nav>
          {[
            { icon: LayoutDashboard, label: "Genel Bakış", active: true },
            { icon: Users, label: "Müşteriler" },
            { icon: LifeBuoy, label: "Talepler" },
            { icon: Settings, label: "Ayarlar" }
          ].map(({ icon: Icon, label, active }) => (
            <button key={label} className={active ? "nav active" : "nav"}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
        <button className="tour-button" onClick={() => setTourRun(true)}>
          Turu başlat
        </button>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="searchbox">
            <Search size={16} />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Talep ara…"
            />
          </div>
          <button
            className="ghost"
            data-tour="palette"
            onClick={() => setPaletteOpen(true)}
          >
            Ctrl+K
          </button>
          <button className="ghost" onClick={() => toast.info("Bildirim yok")}>
            <Bell size={18} />
          </button>
        </header>

        <section className="kpi-grid">
          {[
            { label: "Açık talep", value: "27", hint: "+4 bugün" },
            { label: "Ortalama yanıt", value: "1s 12d", hint: "-18 dk" },
            { label: "Memnuniyet", value: "%96", hint: "+2 puan" },
            { label: "Aylık gelir", value: `${total.toLocaleString("tr-TR")} ₺`, hint: "+12%" }
          ].map((kpi) => (
            <article className="card kpi" key={kpi.label}>
              <span>{kpi.label}</span>
              <strong>{kpi.value}</strong>
              <small>{kpi.hint}</small>
            </article>
          ))}
        </section>

        <section className="grid-two">
          <article className="card table-card">
            <div className="card-head">
              <h2>Talepler</h2>
              <button className="ghost small" onClick={() => setFilter("")}>
                Filtreyi temizle
              </button>
            </div>
            <table>
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{ asc: " ↑", desc: " ↓" }[header.column.getIsSorted()] || ""}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </article>

          <div className="stack">
            <article className="card">
              <div className="card-head">
                <h2>Gelir</h2>
                <button
                  className="ghost small"
                  onClick={() => setCalendarOpen((open) => !open)}
                >
                  <CalendarIcon size={14} /> {rangeLabel}
                </button>
              </div>
              <div className="chart">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={revenue}>
                    <CartesianGrid stroke="#243044" strokeDasharray="3 3" />
                    <XAxis dataKey="month" stroke="#8a97ab" />
                    <YAxis stroke="#8a97ab" />
                    <Tooltip
                      contentStyle={{ background: "#111827", border: "1px solid #243044" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="gelir"
                      stroke="#6366f1"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {calendarOpen && (
                <div className="calendar">
                  <DayPicker
                    mode="range"
                    selected={range}
                    onSelect={(next) => next && setRange(next)}
                  />
                </div>
              )}
            </article>

            <article className="card">
              <div className="card-head">
                <h2>Dosya yükle</h2>
              </div>
              <div
                {...getRootProps()}
                className={isDragActive ? "dropzone active" : "dropzone"}
              >
                <input {...getInputProps()} />
                <UploadCloud size={22} />
                <p>Dosyaları sürükleyin veya tıklayın</p>
              </div>
              {uploads.length > 0 && (
                <ul className="uploads">
                  {uploads.map((name) => (
                    <li key={name}>
                      {name}
                      <button
                        className="ghost tiny"
                        onClick={() =>
                          setUploads((prev) => prev.filter((item) => item !== name))
                        }
                      >
                        <X size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>
        </section>
      </main>

      <Command.Dialog
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        label="Komut paleti"
      >
        <Command.Input placeholder="Komut veya müşteri ara…" />
        <Command.List>
          <Command.Empty>Sonuç yok.</Command.Empty>
          <Command.Group heading="Sayfalar">
            <Command.Item onSelect={() => setPaletteOpen(false)}>
              Genel Bakış
            </Command.Item>
            <Command.Item onSelect={() => setPaletteOpen(false)}>
              Müşteriler
            </Command.Item>
            <Command.Item onSelect={() => setPaletteOpen(false)}>
              Talepler
            </Command.Item>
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

      <Toaster position="bottom-right" theme="dark" richColors />
      <Joyride
        steps={tourSteps}
        run={tourRun}
        continuous
        showSkipButton
        callback={(data) => {
          if (["finished", "skipped"].includes(data.status)) setTourRun(false);
        }}
        styles={{ options: { backgroundColor: "#111827", textColor: "#e5e7eb" } }}
      />
    </div>
  );
}
