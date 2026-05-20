let data = JSON.parse(localStorage.getItem("iscoreData")) || structuredClone(banksData);
let editId = null;

const $ = (id) => document.getElementById(id);
const tableBody = $("tableBody");
const modal = $("modal");
const form = $("recordForm");

function save() {
  localStorage.setItem("iscoreData", JSON.stringify(data));
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "—";
  return Number(value).toLocaleString("en-US");
}

function getFilteredData() {
  const q = $("searchInput").value.trim().toLowerCase();
  const source = $("sourceFilter").value;
  const installmentFilter = $("installmentFilter").value;

  return data.filter((item) => {
    const hasInstallment = Number(item.installment) > 0;
    const text = `${item.bank} ${item.supportPhone} ${item.operation} ${item.facility} ${item.status} ${item.notes}`.toLowerCase();

    const matchSearch = !q || text.includes(q);
    const matchSource = source === "all" || item.source === source;
    const matchInstallment =
      installmentFilter === "all" ||
      (installmentFilter === "has" && hasInstallment) ||
      (installmentFilter === "none" && !hasInstallment);

    return matchSearch && matchSource && matchInstallment;
  });
}

function render() {
  const rows = getFilteredData();
  tableBody.innerHTML = "";

  rows.forEach((item, idx) => {
    const hasInstallment = Number(item.installment) > 0;
    const tr = document.createElement("tr");

    tr.className = `${hasInstallment ? "has-installment" : "no-installment"} ${
      item.source === "تسهيل قائم" ? "active-facility" : ""
    }`;

    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${item.source}</td>
      <td>${item.bank}</td>
      <td>${item.supportPhone || "—"}</td>
      <td>${item.operation || "—"}</td>
      <td>${item.facility || "—"}</td>
      <td>${formatNumber(item.amount)}</td>
      <td>${hasInstallment ? formatNumber(item.installment) : "لا يوجد"}</td>
      <td>${formatNumber(item.installmentsCount)}</td>
      <td>${item.date || "—"}</td>
      <td>${item.status || "—"}</td>
      <td>${item.notes || "—"}</td>
      <td>
        <div class="actions">
          <button class="small" onclick="openEdit(${item.id})">تعديل</button>
        </div>
      </td>
    `;
    tableBody.appendChild(tr);
  });

  updateStats(rows);
}

function updateStats(rows) {
  $("totalInstallments").textContent = data
    .reduce((sum, item) => sum + (Number(item.installment) || 0), 0)
    .toLocaleString("en-US");

  $("banksCount").textContent = new Set(data.map((item) => item.bank)).size;
  $("rowsCount").textContent = data.length;
  $("noInstallmentsCount").textContent = data.filter((item) => !Number(item.installment)).length;
}

function openAdd() {
  editId = null;
  $("modalTitle").textContent = "إضافة بند جديد";
  $("deleteBtn").style.display = "none";
  form.reset();
  $("source").value = "استعلام";
  $("status").value = "استعلام";
  modal.classList.add("active");
}

function openEdit(id) {
  editId = id;
  const item = data.find((x) => x.id === id);
  if (!item) return;

  $("modalTitle").textContent = "تعديل بند";
  $("deleteBtn").style.display = "block";
  $("source").value = item.source || "استعلام";
  $("bank").value = item.bank || "";
  $("supportPhone").value = item.supportPhone || "";
  $("operation").value = item.operation || "";
  $("facility").value = item.facility || "";
  $("amount").value = item.amount ?? "";
  $("installment").value = item.installment ?? "";
  $("installmentsCount").value = item.installmentsCount ?? "";
  $("date").value = item.date || "";
  $("status").value = item.status || "";
  $("notes").value = item.notes || "";
  modal.classList.add("active");
}

function closeModal() {
  modal.classList.remove("active");
}

function formToRecord(existingId) {
  return {
    id: existingId || Date.now(),
    source: $("source").value,
    bank: $("bank").value.trim(),
    supportPhone: $("supportPhone").value.trim(),
    operation: $("operation").value.trim(),
    facility: $("facility").value.trim(),
    amount: $("amount").value === "" ? null : Number($("amount").value),
    installment: $("installment").value === "" ? null : Number($("installment").value),
    installmentsCount: $("installmentsCount").value === "" ? null : Number($("installmentsCount").value),
    date: $("date").value,
    status: $("status").value.trim(),
    notes: $("notes").value.trim()
  };
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const record = formToRecord(editId);
  if (!record.bank) {
    alert("لازم تكتب اسم البنك");
    return;
  }

  if (editId) {
    data = data.map((item) => item.id === editId ? record : item);
  } else {
    data.push(record);
  }

  save();
  closeModal();
  render();
});

$("deleteBtn").addEventListener("click", () => {
  if (!editId) return;
  if (!confirm("متأكد من حذف البند؟")) return;
  data = data.filter((item) => item.id !== editId);
  save();
  closeModal();
  render();
});

$("closeBtn").addEventListener("click", closeModal);
$("addBtn").addEventListener("click", openAdd);
$("searchInput").addEventListener("input", render);
$("sourceFilter").addEventListener("change", render);
$("installmentFilter").addEventListener("change", render);

$("resetBtn").addEventListener("click", () => {
  if (!confirm("هيتم حذف تعديلات الموظف والرجوع للبيانات الأصلية. متأكد؟")) return;
  data = structuredClone(banksData);
  save();
  render();
});

$("exportCsvBtn").addEventListener("click", () => {
  const headers = ["المصدر","اسم البنك","رقم الدعم","العملية","نوع التسهيل","المبلغ","القسط الشهري","عدد الأقساط","التاريخ","الحالة","ملاحظات"];
  const rows = getFilteredData().map((x) => [
    x.source, x.bank, x.supportPhone, x.operation, x.facility, x.amount, x.installment, x.installmentsCount, x.date, x.status, x.notes
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "iscore-data.csv";
  a.click();
  URL.revokeObjectURL(url);
});

render();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
  }
});