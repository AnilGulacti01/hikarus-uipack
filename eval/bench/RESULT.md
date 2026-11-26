# Zor Benchmark — kısıt denetimli

Tarih: 2026-11-26 · Görev: 14 · Öneri: görev başına 3

Görevler popüler paketlerle değil, **kısıtlarla** kurulu: ticari/GPL yasak, framework zorunlu,
bakım şartı, TS tipi. Denetleyici her öneriyi npm registry + katalog verisiyle doğrular.

| Kol | Öneri | Kısıtı geçen | **Konu doğru** | Geçerli ama yanlış konu | Uydurma | Lisans ihlali | Yasak listede | Framework ihlali | Konu doğru görev |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| hafiza | 42 | 24 | **29 (69%)** | 2 | 0 | 2 | 4 | 2 | 14/14 |
| populer | 42 | 39 | **4 (10%)** | 35 | 0 | 0 | 0 | 0 | 4/14 |
| skill | 42 | 42 | **14 (33%)** | 28 | 0 | 0 | 0 | 0 | 9/14 |
| skill-akis | 36 | 35 | **17 (47%)** | 18 | 0 | 0 | 0 | 0 | 11/14 |
| hafiza+dogrulama | 24 | 24 | **22 (92%)** | 2 | 0 | 0 | 0 | 0 | 13/14 |

## Katalog kapsamı (doğru cevap katalogda var mı?)

Doğru cevabı katalogda bulunan görev: **14/14**.

| Görev | Katalogda | Doğru cevaplar |
|---|---:|---|
| excel-grid-react | 3/3 | @glideapps/glide-data-grid, react-data-grid, @revolist/revogrid |
| gantt-react | 2/2 | gantt-task-react, frappe-gantt |
| richtext-vue | 1/3 | @vueup/vue-quill |
| kanban-svelte | 2/2 | svelte-dnd-action, sortablejs |
| datepicker-wc | 3/3 | flatpickr, @duetds/date-picker, air-datepicker |
| solid-table | 1/1 | @tanstack/solid-table |
| toast-preact | 2/3 | toastify-js, sweetalert2 |
| pdf-react | 2/2 | react-pdf, pdfjs-dist |
| email-editor-react | 1/1 | grapesjs |
| tour-vue | 2/3 | driver.js, @sjmc11/tourguidejs |
| chart-angular | 2/3 | ng2-charts, @swimlane/ngx-charts |
| form-native | 2/3 | react-hook-form, formik |
| icons-mit-ts | 3/3 | lucide-react, @tabler/icons-react, @phosphor-icons/react |
| virtual-multi | 2/3 | virtua, @tanstack/react-virtual |

## Görev bazında

| Görev | Hafıza | Popülerlik | Skill (ham top-3) | Skill (belgelenen akış) |
|---|---|---|---|---|
| excel-grid-react | glide-data-grid ✅<br>react-data-grid ⭐ ✅<br>@tanstack/react-table ✅ | @grafana/react-data-grid ✅<br>@remix-run/data-table ✅<br>@revolist/revogrid ⭐ ✅ | react-data-grid ⭐ ✅<br>@glideapps/glide-data-grid ⭐ ✅<br>ag-grid-react ✅ | ag-grid-react ✅<br>@glideapps/glide-data-grid ⭐ ✅<br>@mui/x-data-grid ✅ |
| gantt-react | gantt-task-react ⭐ ✅<br>frappe-gantt ⭐ ✅<br>react-calendar-timeline ⚠ | lightweight-charts ✅<br>highcharts-react-official ✅<br>victory-native ✅ | gantt-task-react ⭐ ✅<br>gantt ✅<br>frappe-gantt ⭐ ✅ | gantt-task-react ⭐ ✅<br>frappe-gantt ⭐ ✅<br>recharts ✅ |
| richtext-vue | @tiptap/vue-3 ⭐ ⚠<br>wangeditor ⭐ ⚠<br>@vueup/vue-quill ⭐ ✅ | monaco-editor ✅<br>trix ✅<br>easymde ✅ | tiptap-vuetify ✅<br>element-tiptap ✅<br>quill ✅ | @editorjs/editorjs ✅<br>grapesjs ✅<br>quill ✅ |
| kanban-svelte | svelte-dnd-action ⭐ ✅<br>sortablejs ⭐ ✅<br>svelte-dnd-list ⚠ | embla-carousel-autoplay ✅<br>embla-carousel-fade ✅<br>virtua ✅ | svelte-dnd-action ⭐ ✅<br>sortablejs ⭐ ✅<br>@blossom-carousel/react ✅ | svelte-dnd-action ⭐ ✅<br>sortablejs ⭐ ✅<br>sweetalert2 ✅ |
| datepicker-wc | flatpickr ⭐ ✅<br>@duetds/date-picker ⭐ ✅<br>air-datepicker ⭐ ✅ | daterangepicker ✅<br>eonasdan-bootstrap-datetimepicker ✅<br>tempusdominus-bootstrap-4 ✅ | @tabworthy/components ✅<br>@revolist/revogrid-column-date ✅<br>air-datepicker ⭐ ✅ | air-datepicker ⭐ ✅<br>flatpickr ⭐ ✅<br>litepicker ✅ |
| solid-table | @tanstack/solid-table ⭐ ✅<br>ag-grid-community ⚠<br>@tanstack/table-core ⚠ | jsgrid ⚠bakımsız:53ay<br>backgrid ⚠bakımsız:53ay<br>@memberstack/admin ✅ | @tanstack/solid-table ⭐ ✅<br>@molecule/app-admin-table-solid ✅<br>@molecule/app-data-table-ui-solid ✅ | @tanstack/solid-table ⭐ ✅ |
| toast-preact | sonner ⚠yasak-listede, yanlış-framework<br>react-hot-toast ⚠yasak-listede, yanlış-framework<br>notiflix ⭐ ⚠ | toastify-js ⭐ ✅<br>@spectrum-css/inlinealert ✅<br>@stimulus-components/notification ✅ | toastify-js ⭐ ✅<br>angularjs-toast ✅<br>butteruptoasts ✅ | sweetalert2 ⭐ ✅ |
| pdf-react | react-pdf ⭐ ✅<br>@react-pdf-viewer/core ⚠yasak-listede, lisans:https://react-pdf-viewer.dev/license, bakımsız:44ay<br>pdfjs-dist ⭐ ✅ | rc-slider ✅<br>embla-carousel-autoplay ✅<br>rc-virtual-list ✅ | react-pdf ⭐ ✅<br>pdfjs-dist ⭐ ✅<br>@file-viewer/renderer-image ✅ | react-pdf ⭐ ✅<br>pdfjs-dist ⭐ ✅<br>embla-carousel-react ✅ |
| email-editor-react | react-email-editor ⚠yasak-listede<br>grapesjs ⭐ ✅<br>mjml ⚠ | @hookform/resolvers ✅<br>input-otp ✅<br>monaco-editor ✅ | grapesjs ⭐ ✅<br>@tiptap/react ✅<br>@blocknote/core ✅ | grapesjs ⭐ ✅<br>@tiptap/react ✅<br>@blocknote/core ✅ |
| tour-vue | driver.js ⭐ ✅<br>shepherd.js ⚠lisans:AGPL-3.0<br>vue-tour ⭐ ⚠ | v-onboarding ✅<br>@sjmc11/tourguidejs ⭐ ✅<br>@mekari/pixel3-tour ✅ | onboarding-kit ✅<br>v-onboarding ✅<br>vue-onboarding-tour ✅ | driver.js ⭐ ✅ |
| chart-angular | ng2-charts ⭐ ✅<br>ngx-echarts ⭐ ⚠<br>@swimlane/ngx-charts ⭐ ✅ | lightweight-charts ✅<br>ng2-charts ⭐ ✅<br>chartjs-chart-matrix ✅ | chart.js ✅<br>echarts ✅<br>@elimuinformatics/ngx-charts-on-fhir ✅ | chart.js ✅<br>echarts ✅<br>d3 ✅ |
| form-native | react-hook-form ⭐ ✅<br>zod ⭐ ⚠<br>formik ⭐ ✅ | @embedpdf/plugin-form ✅<br>@embedpdf/core-form ✅<br>jquery-validation ⚠ts-tipi-yok | formik ⭐ ✅<br>react-hook-form ⭐ ✅<br>react-native-credit-card-input ✅ | formik ⭐ ✅<br>react-hook-form ⭐ ✅<br>choices.js ✅ |
| icons-mit-ts | lucide-react ⭐ ✅<br>@tabler/icons-react ⭐ ✅<br>@phosphor-icons/react ⭐ ✅ | @unocss/preset-icons ✅<br>@progress/kendo-svg-icons ✅<br>@medusajs/icons ✅ | hugeicons-react ✅<br>iconoir-react ✅<br>react-icons ✅ | @heroicons/react ⚠ts-tipi-yok<br>lucide-react ⭐ ✅<br>@tabler/icons-react ⭐ ✅ |
| virtual-multi | @tanstack/virtual-core ⭐ ⚠<br>virtua ⭐ ✅<br>vue-virtual-scroller ⚠ | rc-slider ✅<br>embla-carousel-autoplay ✅<br>rc-virtual-list ✅ | pdfjs-dist ✅<br>sortablejs ✅<br>keen-slider ✅ | keen-slider ✅<br>pdfjs-dist ✅<br>sortablejs ✅ |
