import { useState, useEffect } from "react";
import {
  LayoutGrid,
  Boxes,
  Package,
  PackagePlus,
  ShoppingCart,
  Plus,
  Trash2,
  AlertTriangle,
  Layers,
  X,
  Wrench,
  Pencil,
  Check,
} from "lucide-react";

const COLORS = {
  bg: "#14171A",
  surface: "#1C2024",
  surfaceAlt: "#22262B",
  border: "#2A2F36",
  teal: "#4CC9BE",
  amber: "#E8935B",
  red: "#E8636B",
  text: "#EDEAE3",
  muted: "#8B92A0",
  faint: "#5C636D",
};

const FONT_DISPLAY = "'Space Grotesk', sans-serif";
const FONT_MONO = "'JetBrains Mono', monospace";
const FONT_BODY = "'Inter', sans-serif";

const STATUS_DESIGN = ["Idee", "In ontwerp", "Geprint", "Live in shop"];
const STATUS_ORDER = ["Nieuw", "In productie", "Verzonden"];
const CATEGORIES = ["Modelbouw", "Bordspellen & Tabletop", "Zakelijk / Promotioneel"];
const MATERIAL_TYPES = ["PLA", "PETG", "Resin", "ABS", "TPU"];
const LOW_STOCK_GRAMS = 200;
const EQUIPMENT_CATEGORIES = ["Printer", "Gereedschap", "Computer / software", "Overig"];
const KIA_MIN_TOTAL = 2901;
const KIA_MIN_ITEM = 450;
const DEFAULT_SETTINGS = { machineRate: 0.75, hourlyWage: 20, failureMargin: 10, margin: 50 };

function priceBreakdown(design, material, settings) {
  const materialCost = material ? (design.grams / 1000) * material.pricePerKg : 0;
  const machineCost = (design.hours || 0) * settings.machineRate;
  const laborCost = ((design.laborMinutes || 0) / 60) * settings.hourlyWage;
  const baseCost = materialCost + machineCost + laborCost;
  const withFailureMargin = baseCost * (1 + settings.failureMargin / 100);
  const marginFraction = Math.min(settings.margin, 95) / 100;
  const suggestedPrice = marginFraction < 1 ? withFailureMargin / (1 - marginFraction) : withFailureMargin;
  return { materialCost, machineCost, laborCost, baseCost, suggestedPrice };
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const SEED_MATERIALS = [
  { id: "seed-mat-1", name: "Grijs PLA", type: "PLA", color: "grijs", pricePerKg: 22, stockGrams: 800 },
  { id: "seed-mat-2", name: "Wit PETG", type: "PETG", color: "wit", pricePerKg: 26, stockGrams: 500 },
  { id: "seed-mat-3", name: "Transparant Resin", type: "Resin", color: "transparant", pricePerKg: 45, stockGrams: 300 },
];

const SEED_DESIGNS = [
  {
    id: "seed-des-1",
    name: "Diorama boomset (5-delig)",
    category: "Modelbouw",
    materialId: "seed-mat-1",
    grams: 40,
    hours: 3,
    status: "Geprint",
    scales: [
      { id: "seed-sc-1", value: "1:35", tested: true },
      { id: "seed-sc-2", value: "1:72", tested: false },
    ],
    createdAt: "2026-08-10",
  },
  {
    id: "seed-des-2",
    name: "Gereedschapsrek werkplaats",
    category: "Modelbouw",
    materialId: "seed-mat-1",
    grams: 30,
    hours: 2,
    status: "Live in shop",
    scales: [{ id: "seed-sc-3", value: "1:48", tested: true }],
    createdAt: "2026-08-05",
  },
  {
    id: "seed-des-3",
    name: "Dice tower — modulair",
    category: "Bordspellen & Tabletop",
    materialId: "seed-mat-2",
    grams: 60,
    hours: 4,
    status: "In ontwerp",
    scales: [],
    createdAt: "2026-08-20",
  },
  {
    id: "seed-des-4",
    name: "Minifig-standaard (25mm)",
    category: "Bordspellen & Tabletop",
    materialId: "seed-mat-2",
    grams: 5,
    hours: 0.5,
    status: "Live in shop",
    scales: [{ id: "seed-sc-4", value: "25mm", tested: true }],
    createdAt: "2026-08-15",
  },
  {
    id: "seed-des-5",
    name: "Mini zeecontainer (bedrijfslogo)",
    category: "Zakelijk / Promotioneel",
    materialId: "seed-mat-3",
    grams: 80,
    hours: 5,
    status: "Idee",
    scales: [{ id: "seed-sc-5", value: "1:50", tested: false }],
    createdAt: "2026-08-25",
  },
  {
    id: "seed-des-6",
    name: "Palletwagen sales-prop",
    category: "Zakelijk / Promotioneel",
    materialId: "seed-mat-1",
    grams: 50,
    hours: 3,
    status: "In ontwerp",
    scales: [{ id: "seed-sc-6", value: "1:20", tested: false }],
    createdAt: "2026-08-28",
  },
];

const SEED_ORDERS = [
  {
    id: "seed-ord-1",
    customer: "Jan de Boer (Etsy)",
    status: "Verzonden",
    date: "2026-08-18",
    items: [
      { id: "seed-item-1", designId: "seed-des-1", name: "Diorama boomset (5-delig)", quantity: 2, unitPrice: 12.5 },
      { id: "seed-item-2", designId: "seed-des-4", name: "Minifig-standaard (25mm)", quantity: 5, unitPrice: 1.5 },
    ],
  },
  {
    id: "seed-ord-2",
    customer: "LogiTech Movers B.V.",
    status: "Nieuw",
    date: "2026-08-27",
    items: [
      { id: "seed-item-3", designId: "seed-des-5", name: "Mini zeecontainer (bedrijfslogo)", quantity: 10, unitPrice: 35 },
    ],
  },
];

function orderTotal(order) {
  return (order.items || []).reduce((s, it) => s + it.quantity * it.unitPrice, 0);
}

async function loadKey(key, fallback) {
  try {
    const res = await window.storage.get(key);
    return res ? JSON.parse(res.value) : fallback;
  } catch (e) {
    return fallback;
  }
}

async function saveKey(key, value) {
  try {
    const res = await window.storage.set(key, JSON.stringify(value));
    if (!res) console.error("Opslaan gaf geen resultaat terug voor", key);
  } catch (e) {
    console.error("Opslaan mislukt:", e);
  }
}

function inputStyle() {
  return {
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    border: `1px solid ${COLORS.border}`,
    fontFamily: FONT_BODY,
  };
}

function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span
        className="text-xs uppercase tracking-wider"
        style={{ color: COLORS.muted, fontFamily: FONT_MONO }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function Badge({ children, color }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap"
      style={{
        fontFamily: FONT_MONO,
        backgroundColor: color + "22",
        color: color,
        border: `1px solid ${color}55`,
      }}
    >
      {children}
    </span>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div
      className="flex-1 min-w-[150px] rounded-lg p-4"
      style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}` }}
    >
      <div
        className="text-xs uppercase tracking-wider mb-2"
        style={{ color: COLORS.muted, fontFamily: FONT_MONO }}
      >
        {label}
      </div>
      <div
        className="text-2xl font-bold"
        style={{ color: accent || COLORS.text, fontFamily: FONT_DISPLAY }}
      >
        {value}
      </div>
      {sub && (
        <div className="text-xs mt-1" style={{ color: COLORS.faint, fontFamily: FONT_BODY }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div
      className="rounded-lg p-6 text-center text-sm"
      style={{
        border: `1px dashed ${COLORS.border}`,
        color: COLORS.faint,
        fontFamily: FONT_BODY,
      }}
    >
      {text}
    </div>
  );
}

function DesignForm({ materials, onAdd }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [materialId, setMaterialId] = useState("");
  const [grams, setGrams] = useState("");
  const [hours, setHours] = useState("");
  const [laborMinutes, setLaborMinutes] = useState("");
  const [status, setStatus] = useState(STATUS_DESIGN[0]);
  const [scalesInput, setScalesInput] = useState("");

  function submit() {
    if (!name.trim()) return;
    const scales = scalesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((value) => ({ id: uid(), value, tested: false }));
    onAdd({
      id: uid(),
      name: name.trim(),
      category,
      materialId: materialId || null,
      grams: Number(grams) || 0,
      hours: Number(hours) || 0,
      laborMinutes: Number(laborMinutes) || 0,
      status,
      scales,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setName("");
    setGrams("");
    setHours("");
    setLaborMinutes("");
    setScalesInput("");
  }

  return (
    <div
      className="rounded-lg p-4 mb-4 flex flex-wrap gap-3 items-end"
      style={{ backgroundColor: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
    >
      <Field label="Naam design">
        <input
          className="rounded px-2 py-1.5 text-sm w-44"
          style={inputStyle()}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="bv. Beholder-achtig monster"
        />
      </Field>
      <Field label="Categorie">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Materiaal">
        <select
          className="rounded px-2 py-1.5 text-sm w-36"
          style={inputStyle()}
          value={materialId}
          onChange={(e) => setMaterialId(e.target.value)}
        >
          <option value="">geen gekoppeld</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.type})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Gram / print">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-24"
          style={inputStyle()}
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
        />
      </Field>
      <Field label="Printtijd (u)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-24"
          style={inputStyle()}
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </Field>
      <Field label="Nabewerk+inpak (min)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-20"
          style={inputStyle()}
          value={laborMinutes}
          onChange={(e) => setLaborMinutes(e.target.value)}
        />
      </Field>
      <Field label="Status">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STATUS_DESIGN.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Schaalvarianten">
        <input
          className="rounded px-2 py-1.5 text-sm w-40"
          style={inputStyle()}
          value={scalesInput}
          onChange={(e) => setScalesInput(e.target.value)}
          placeholder="bv. 1:35, 1:72"
        />
      </Field>
      <button
        onClick={submit}
        className="flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
        style={{ backgroundColor: COLORS.amber, color: COLORS.bg, fontFamily: FONT_MONO }}
      >
        <Plus size={14} /> Toevoegen
      </button>
    </div>
  );
}

function EditDesignForm({ design, materials, onSave, onCancel }) {
  const [name, setName] = useState(design.name);
  const [category, setCategory] = useState(design.category);
  const [materialId, setMaterialId] = useState(design.materialId || "");
  const [grams, setGrams] = useState(design.grams);
  const [hours, setHours] = useState(design.hours);
  const [laborMinutes, setLaborMinutes] = useState(design.laborMinutes || 0);
  const [status, setStatus] = useState(design.status);

  function submit() {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      category,
      materialId: materialId || null,
      grams: Number(grams) || 0,
      hours: Number(hours) || 0,
      laborMinutes: Number(laborMinutes) || 0,
      status,
    });
  }

  return (
    <div
      className="flex flex-wrap gap-2 items-end p-2 rounded"
      style={{ backgroundColor: COLORS.bg, border: `1px dashed ${COLORS.border}` }}
    >
      <Field label="Naam">
        <input
          className="rounded px-2 py-1.5 text-sm w-40"
          style={inputStyle()}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="Categorie">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Materiaal">
        <select
          className="rounded px-2 py-1.5 text-sm w-32"
          style={inputStyle()}
          value={materialId}
          onChange={(e) => setMaterialId(e.target.value)}
        >
          <option value="">geen gekoppeld</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Gram">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-20"
          style={inputStyle()}
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
        />
      </Field>
      <Field label="Printtijd (u)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-20"
          style={inputStyle()}
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </Field>
      <Field label="Werk (min)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-20"
          style={inputStyle()}
          value={laborMinutes}
          onChange={(e) => setLaborMinutes(e.target.value)}
        />
      </Field>
      <Field label="Status">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STATUS_DESIGN.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <button
        onClick={submit}
        className="flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
        style={{ backgroundColor: COLORS.teal, color: COLORS.bg, fontFamily: FONT_MONO }}
      >
        <Check size={14} /> Opslaan
      </button>
      <button
        onClick={onCancel}
        className="flex items-center gap-1 rounded px-3 py-1.5 text-sm"
        style={{ color: COLORS.muted, fontFamily: FONT_MONO, border: `1px solid ${COLORS.border}` }}
      >
        Annuleren
      </button>
    </div>
  );
}

function ScaleChip({ scale, onToggle, onRemove }) {
  const color = scale.tested ? COLORS.teal : COLORS.amber;
  return (
    <span
      className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded text-xs cursor-pointer"
      style={{
        fontFamily: FONT_MONO,
        backgroundColor: color + "1a",
        color,
        border: `1px solid ${color}55`,
      }}
      title={scale.tested ? "Getest — klik om te resetten" : "Nog niet getest — klik om te bevestigen"}
      onClick={onToggle}
    >
      {scale.value}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <X size={11} />
      </button>
    </span>
  );
}

function AddScaleInline({ onAdd }) {
  const [value, setValue] = useState("");
  function submit() {
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue("");
  }
  return (
    <div className="flex items-center gap-1">
      <input
        className="rounded px-1.5 py-0.5 text-xs w-16"
        style={inputStyle()}
        placeholder="1:48"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button onClick={submit} title="Schaal toevoegen">
        <Layers size={13} color={COLORS.muted} />
      </button>
    </div>
  );
}

function RestockInline({ onRestock }) {
  const [value, setValue] = useState("");
  function submit() {
    const n = Number(value);
    if (!n || n <= 0) return;
    onRestock(n);
    setValue("");
  }
  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        className="rounded px-1.5 py-1 text-xs w-16"
        style={inputStyle()}
        placeholder="+ g"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button
        onClick={submit}
        className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium"
        style={{ backgroundColor: COLORS.teal, color: COLORS.bg, fontFamily: FONT_MONO }}
        title="Voorraad aanvullen"
      >
        <PackagePlus size={13} /> Aanvullen
      </button>
    </div>
  );
}

function EquipmentForm({ onAdd }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [category, setCategory] = useState(EQUIPMENT_CATEGORIES[0]);
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));

  function submit() {
    if (!name.trim() || !cost) return;
    onAdd({
      id: uid(),
      name: name.trim(),
      cost: Number(cost) || 0,
      category,
      purchaseDate,
    });
    setName("");
    setCost("");
  }

  return (
    <div
      className="rounded-lg p-4 mb-4 flex flex-wrap gap-3 items-end"
      style={{ backgroundColor: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
    >
      <Field label="Naam aanschaf">
        <input
          className="rounded px-2 py-1.5 text-sm w-44"
          style={inputStyle()}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="bv. Bambu Lab P1S"
        />
      </Field>
      <Field label="Categorie">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {EQUIPMENT_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Aanschafwaarde (€)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-28"
          style={inputStyle()}
          value={cost}
          onChange={(e) => setCost(e.target.value)}
        />
      </Field>
      <Field label="Aankoopdatum">
        <input
          type="date"
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
        />
      </Field>
      <button
        onClick={submit}
        className="flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
        style={{ backgroundColor: COLORS.amber, color: COLORS.bg, fontFamily: FONT_MONO }}
      >
        <Plus size={14} /> Toevoegen
      </button>
    </div>
  );
}

function PricingSettings({ settings, onChange }) {
  const [open, setOpen] = useState(false);

  function update(field, value) {
    onChange({ ...settings, [field]: Number(value) || 0 });
  }

  return (
    <div
      className="rounded-lg mb-4"
      style={{ backgroundColor: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-sm"
        style={{ color: COLORS.text, fontFamily: FONT_MONO }}
      >
        <span>⚙ Prijsmodel-instellingen</span>
        <span style={{ color: COLORS.muted }}>{open ? "verbergen" : "tonen"}</span>
      </button>
      {open && (
        <div className="flex flex-wrap gap-3 items-end px-4 pb-4">
          <Field label="Machine-uurtarief (€)">
            <input
              type="number"
              step="0.05"
              className="rounded px-2 py-1.5 text-sm w-24"
              style={inputStyle()}
              value={settings.machineRate}
              onChange={(e) => update("machineRate", e.target.value)}
            />
          </Field>
          <Field label="Uurloon (€)">
            <input
              type="number"
              className="rounded px-2 py-1.5 text-sm w-24"
              style={inputStyle()}
              value={settings.hourlyWage}
              onChange={(e) => update("hourlyWage", e.target.value)}
            />
          </Field>
          <Field label="Faalmarge (%)">
            <input
              type="number"
              className="rounded px-2 py-1.5 text-sm w-20"
              style={inputStyle()}
              value={settings.failureMargin}
              onChange={(e) => update("failureMargin", e.target.value)}
            />
          </Field>
          <Field label="Winstmarge (%)">
            <input
              type="number"
              className="rounded px-2 py-1.5 text-sm w-20"
              style={inputStyle()}
              value={settings.margin}
              onChange={(e) => update("margin", e.target.value)}
            />
          </Field>
        </div>
      )}
    </div>
  );
}

function MaterialForm({ onAdd }) {
  const [name, setName] = useState("");
  const [type, setType] = useState(MATERIAL_TYPES[0]);
  const [color, setColor] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  function submit() {
    if (!name.trim()) return;
    onAdd({
      id: uid(),
      name: name.trim(),
      type,
      color: color.trim(),
      pricePerKg: Number(price) || 0,
      stockGrams: Number(stock) || 0,
    });
    setName("");
    setColor("");
    setPrice("");
    setStock("");
  }

  return (
    <div
      className="rounded-lg p-4 mb-4 flex flex-wrap gap-3 items-end"
      style={{ backgroundColor: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
    >
      <Field label="Naam spoel">
        <input
          className="rounded px-2 py-1.5 text-sm w-40"
          style={inputStyle()}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="bv. Grijs PLA"
        />
      </Field>
      <Field label="Type">
        <select
          className="rounded px-2 py-1.5 text-sm"
          style={inputStyle()}
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {MATERIAL_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Kleur">
        <input
          className="rounded px-2 py-1.5 text-sm w-28"
          style={inputStyle()}
          value={color}
          onChange={(e) => setColor(e.target.value)}
          placeholder="bv. antraciet"
        />
      </Field>
      <Field label="Prijs / kg (€)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-24"
          style={inputStyle()}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </Field>
      <Field label="Voorraad (g)">
        <input
          type="number"
          className="rounded px-2 py-1.5 text-sm w-24"
          style={inputStyle()}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </Field>
      <button
        onClick={submit}
        className="flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
        style={{ backgroundColor: COLORS.teal, color: COLORS.bg, fontFamily: FONT_MONO }}
      >
        <Plus size={14} /> Toevoegen
      </button>
    </div>
  );
}

function OrderForm({ designs, onAdd }) {
  const [customer, setCustomer] = useState("");
  const [status, setStatus] = useState(STATUS_ORDER[0]);
  const [items, setItems] = useState([]);
  const [itemDesignId, setItemDesignId] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [itemPrice, setItemPrice] = useState("");

  function addItem() {
    if (!itemDesignId && !itemPrice) return;
    const design = designs.find((d) => d.id === itemDesignId);
    setItems([
      ...items,
      {
        id: uid(),
        designId: itemDesignId || null,
        name: design ? design.name : "Los item",
        quantity: Number(itemQty) || 1,
        unitPrice: Number(itemPrice) || 0,
      },
    ]);
    setItemDesignId("");
    setItemQty("1");
    setItemPrice("");
  }

  function removeItem(id) {
    setItems(items.filter((it) => it.id !== id));
  }

  function submit() {
    if (!customer.trim() || items.length === 0) return;
    onAdd({
      id: uid(),
      customer: customer.trim(),
      status,
      items,
      date: new Date().toISOString().slice(0, 10),
    });
    setCustomer("");
    setStatus(STATUS_ORDER[0]);
    setItems([]);
  }

  const runningTotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);

  return (
    <div
      className="rounded-lg p-4 mb-4 flex flex-col gap-3"
      style={{ backgroundColor: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
    >
      <div className="flex flex-wrap gap-3 items-end">
        <Field label="Klant">
          <input
            className="rounded px-2 py-1.5 text-sm w-40"
            style={inputStyle()}
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            placeholder="naam of Etsy-order"
          />
        </Field>
        <Field label="Status">
          <select
            className="rounded px-2 py-1.5 text-sm"
            style={inputStyle()}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_ORDER.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <div
        className="flex flex-wrap gap-3 items-end pt-3"
        style={{ borderTop: `1px dashed ${COLORS.border}` }}
      >
        <Field label="Design (regel)">
          <select
            className="rounded px-2 py-1.5 text-sm w-40"
            style={inputStyle()}
            value={itemDesignId}
            onChange={(e) => setItemDesignId(e.target.value)}
          >
            <option value="">los item / geen design</option>
            {designs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Aantal">
          <input
            type="number"
            min="1"
            className="rounded px-2 py-1.5 text-sm w-16"
            style={inputStyle()}
            value={itemQty}
            onChange={(e) => setItemQty(e.target.value)}
          />
        </Field>
        <Field label="Prijs / stuk (€)">
          <input
            type="number"
            className="rounded px-2 py-1.5 text-sm w-24"
            style={inputStyle()}
            value={itemPrice}
            onChange={(e) => setItemPrice(e.target.value)}
          />
        </Field>
        <button
          onClick={addItem}
          className="flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
          style={{ backgroundColor: COLORS.teal, color: COLORS.bg, fontFamily: FONT_MONO }}
        >
          <Plus size={14} /> Regel toevoegen
        </button>
      </div>

      {items.length > 0 && (
        <div className="flex flex-col gap-1 pt-1">
          {items.map((it) => (
            <div
              key={it.id}
              className="flex items-center justify-between text-xs"
              style={{ color: COLORS.text, fontFamily: FONT_MONO }}
            >
              <span>
                {it.quantity}x {it.name} — € {it.unitPrice.toFixed(2)}
              </span>
              <div className="flex items-center gap-2">
                <span>€ {(it.quantity * it.unitPrice).toFixed(2)}</span>
                <button onClick={() => removeItem(it.id)}>
                  <X size={12} color={COLORS.faint} />
                </button>
              </div>
            </div>
          ))}
          <div
            className="text-sm font-medium pt-1"
            style={{
              color: COLORS.amber,
              fontFamily: FONT_MONO,
              borderTop: `1px dashed ${COLORS.border}`,
            }}
          >
            Totaal: € {runningTotal.toFixed(2)}
          </div>
        </div>
      )}

      <button
        onClick={submit}
        className="self-start flex items-center gap-1 rounded px-3 py-1.5 text-sm font-medium"
        style={{ backgroundColor: COLORS.amber, color: COLORS.bg, fontFamily: FONT_MONO }}
      >
        <Plus size={14} /> Order aanmaken
      </button>
    </div>
  );
}

export default function TinyFoundryDashboard() {
  const [tab, setTab] = useState("overzicht");
  const [editingDesignId, setEditingDesignId] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [orders, setOrders] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [d, m, o, e, s] = await Promise.all([
        loadKey("makerlog:designs", SEED_DESIGNS),
        loadKey("makerlog:materials", SEED_MATERIALS),
        loadKey("makerlog:orders", SEED_ORDERS),
        loadKey("makerlog:equipment", []),
        loadKey("makerlog:settings", DEFAULT_SETTINGS),
      ]);
      setDesigns(d);
      setMaterials(m);
      setOrders(o);
      setEquipment(e);
      setSettings(s);
      setLoading(false);
    })();
  }, []);

  function updateSettings(next) {
    setSettings(next);
    saveKey("makerlog:settings", next);
  }

  function addDesign(d) {
    const next = [d, ...designs];
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function deleteDesign(id) {
    const next = designs.filter((d) => d.id !== id);
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function updateDesign(id, patch) {
    const next = designs.map((d) => (d.id === id ? { ...d, ...patch } : d));
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function addMaterial(m) {
    const next = [m, ...materials];
    setMaterials(next);
    saveKey("makerlog:materials", next);
  }
  function deleteMaterial(id) {
    const next = materials.filter((m) => m.id !== id);
    setMaterials(next);
    saveKey("makerlog:materials", next);
  }
  function restockMaterial(id, addedGrams) {
    const next = materials.map((m) =>
      m.id === id ? { ...m, stockGrams: m.stockGrams + addedGrams } : m
    );
    setMaterials(next);
    saveKey("makerlog:materials", next);
  }
  function addScaleToDesign(designId, value) {
    const next = designs.map((d) =>
      d.id === designId
        ? { ...d, scales: [...(d.scales || []), { id: uid(), value, tested: false }] }
        : d
    );
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function toggleScale(designId, scaleId) {
    const next = designs.map((d) =>
      d.id === designId
        ? {
            ...d,
            scales: (d.scales || []).map((s) =>
              s.id === scaleId ? { ...s, tested: !s.tested } : s
            ),
          }
        : d
    );
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function removeScale(designId, scaleId) {
    const next = designs.map((d) =>
      d.id === designId
        ? { ...d, scales: (d.scales || []).filter((s) => s.id !== scaleId) }
        : d
    );
    setDesigns(next);
    saveKey("makerlog:designs", next);
  }
  function addOrder(o) {
    const next = [o, ...orders];
    setOrders(next);
    saveKey("makerlog:orders", next);
  }
  function deleteOrder(id) {
    const next = orders.filter((o) => o.id !== id);
    setOrders(next);
    saveKey("makerlog:orders", next);
  }
  function updateOrderStatus(id, status) {
    const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
    setOrders(next);
    saveKey("makerlog:orders", next);
  }
  function addEquipment(e) {
    const next = [e, ...equipment];
    setEquipment(next);
    saveKey("makerlog:equipment", next);
  }
  function deleteEquipment(id) {
    const next = equipment.filter((e) => e.id !== id);
    setEquipment(next);
    saveKey("makerlog:equipment", next);
  }

  const materialById = (id) => materials.find((m) => m.id === id);
  const designById = (id) => designs.find((d) => d.id === id);

  const lowStock = materials.filter((m) => m.stockGrams < LOW_STOCK_GRAMS);
  const totalStockKg = materials.reduce((s, m) => s + m.stockGrams, 0) / 1000;
  const expectedRevenue = orders.reduce((s, o) => s + orderTotal(o), 0);
  const shippedRevenue = orders
    .filter((o) => o.status === "Verzonden")
    .reduce((s, o) => s + orderTotal(o), 0);
  const currentYear = new Date().getFullYear();
  const equipmentThisYear = equipment.filter(
    (e) => new Date(e.purchaseDate).getFullYear() === currentYear
  );
  const capexThisYear = equipmentThisYear.reduce((s, e) => s + e.cost, 0);

  const TABS = [
    { id: "overzicht", label: "Overzicht", icon: LayoutGrid },
    { id: "designs", label: "Designs", icon: Package },
    { id: "materialen", label: "Materialen", icon: Boxes },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "investeringen", label: "Investeringen", icon: Wrench },
  ];

  return (
    <div
      className="w-full min-h-[600px] rounded-xl p-5"
      style={{
        backgroundColor: COLORS.bg,
        backgroundImage: `radial-gradient(circle, ${COLORS.border} 1px, transparent 1px)`,
        backgroundSize: "22px 22px",
        fontFamily: FONT_BODY,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@400;500&family=Inter:wght@400;500&display=swap');
        select { color-scheme: dark; }
      `}</style>

      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div>
          <div
            className="text-xl font-bold tracking-tight"
            style={{ color: COLORS.text, fontFamily: FONT_DISPLAY }}
          >
            TINY<span style={{ color: COLORS.amber }}>FOUNDRY</span>NL
          </div>
          <div className="text-xs" style={{ color: COLORS.muted, fontFamily: FONT_MONO }}>
            3D-print werkplaats — designs, voorraad &amp; orders
          </div>
        </div>
        <Badge color={COLORS.teal}>● KLAAR OM TE PRINTEN</Badge>
      </div>

      <div
        className="flex gap-1 mb-5 flex-wrap"
        style={{ borderBottom: `1px solid ${COLORS.border}` }}
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-2 px-3 py-2 text-sm"
              style={{
                fontFamily: FONT_MONO,
                color: active ? COLORS.amber : COLORS.muted,
                borderBottom: active ? `2px solid ${COLORS.amber}` : "2px solid transparent",
              }}
            >
              <Icon size={14} />
              {active ? `[ ${t.label.toUpperCase()} ]` : t.label.toUpperCase()}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="text-sm" style={{ color: COLORS.faint }}>
          Werkplaats wordt geladen…
        </div>
      ) : (
        <>
          {tab === "overzicht" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3">
                <StatCard label="Designs" value={designs.length} accent={COLORS.amber} />
                <StatCard
                  label="Voorraad filament"
                  value={`${totalStockKg.toFixed(2)} kg`}
                  accent={COLORS.teal}
                />
                <StatCard label="Orders" value={orders.length} />
                <StatCard
                  label="Verwachte omzet"
                  value={`€ ${expectedRevenue.toFixed(2)}`}
                  sub={`waarvan € ${shippedRevenue.toFixed(2)} al verzonden`}
                  accent={COLORS.amber}
                />
                <StatCard
                  label={`Investeringen ${currentYear}`}
                  value={`€ ${capexThisYear.toFixed(2)}`}
                  sub={
                    capexThisYear >= KIA_MIN_TOTAL
                      ? "boven KIA-drempel — check aftrek met je boekhouder"
                      : `KIA-drempel 2026: € ${KIA_MIN_TOTAL.toLocaleString("nl-NL")}`
                  }
                  accent={COLORS.teal}
                />
              </div>

              {lowStock.length > 0 && (
                <div
                  className="rounded-lg p-4 flex flex-col gap-2"
                  style={{
                    backgroundColor: COLORS.red + "11",
                    border: `1px solid ${COLORS.red}55`,
                  }}
                >
                  <div
                    className="flex items-center gap-2 text-sm font-medium"
                    style={{ color: COLORS.red, fontFamily: FONT_MONO }}
                  >
                    <AlertTriangle size={16} /> Lage voorraad
                  </div>
                  {lowStock.map((m) => (
                    <div key={m.id} className="text-sm" style={{ color: COLORS.text }}>
                      {m.name} ({m.type}) — nog {m.stockGrams} g over
                    </div>
                  ))}
                </div>
              )}

              {designs.length === 0 && orders.length === 0 && (
                <EmptyState text="Nog niks gelogd. Begin bij Designs of Materialen om je werkplaats te vullen." />
              )}
            </div>
          )}

          {tab === "designs" && (
            <div>
              <DesignForm materials={materials} onAdd={addDesign} />
              <PricingSettings settings={settings} onChange={updateSettings} />
              {designs.length === 0 ? (
                <EmptyState text="Nog geen designs toegevoegd." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {designs.map((d) => {
                    const mat = materialById(d.materialId);
                    const price = priceBreakdown(d, mat, settings);
                    return (
                      <div
                        key={d.id}
                        className="rounded-lg overflow-hidden flex"
                        style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}` }}
                      >
                        <div
                          className="w-1.5"
                          style={{ backgroundColor: mat ? COLORS.teal : COLORS.faint }}
                        />
                        <div className="p-3 flex-1 flex flex-col gap-2">
                          {editingDesignId === d.id ? (
                            <EditDesignForm
                              design={d}
                              materials={materials}
                              onSave={(patch) => {
                                updateDesign(d.id, patch);
                                setEditingDesignId(null);
                              }}
                              onCancel={() => setEditingDesignId(null)}
                            />
                          ) : (
                            <>
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="font-medium"
                              style={{ color: COLORS.text, fontFamily: FONT_DISPLAY }}
                            >
                              {d.name}
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => setEditingDesignId(d.id)}>
                                <Pencil size={13} color={COLORS.muted} />
                              </button>
                              <button onClick={() => deleteDesign(d.id)}>
                                <Trash2 size={14} color={COLORS.faint} />
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge color={COLORS.amber}>{d.category}</Badge>
                            <Badge color={COLORS.teal}>{d.status}</Badge>
                          </div>
                          <div className="text-xs flex flex-wrap gap-x-4 gap-y-1" style={{ color: COLORS.muted, fontFamily: FONT_MONO }}>
                            <span>{d.hours || 0} u print</span>
                            <span>{d.grams || 0} g materiaal</span>
                            <span>{d.laborMinutes || 0} min werk</span>
                          </div>
                          <div
                            className="flex items-center justify-between text-xs rounded px-2 py-1.5"
                            style={{ backgroundColor: COLORS.surfaceAlt, fontFamily: FONT_MONO }}
                          >
                            <span style={{ color: COLORS.muted }}>kostprijs € {price.baseCost.toFixed(2)}</span>
                            <span style={{ color: COLORS.amber, fontWeight: 500 }}>
                              advies € {price.suggestedPrice.toFixed(2)}
                            </span>
                          </div>
                          {d.category === "Bordspellen & Tabletop" && (
                            <div className="text-xs" style={{ color: COLORS.amber }}>
                              Let op: houd ontwerpen generiek — geen namen, logo's of personages van bestaande bordspel-merken.
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1" style={{ borderTop: `1px dashed ${COLORS.border}` }}>
                            {(d.scales || []).map((s) => (
                              <ScaleChip
                                key={s.id}
                                scale={s}
                                onToggle={() => toggleScale(d.id, s.id)}
                                onRemove={() => removeScale(d.id, s.id)}
                              />
                            ))}
                            <AddScaleInline onAdd={(value) => addScaleToDesign(d.id, value)} />
                          </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "materialen" && (
            <div>
              <MaterialForm onAdd={addMaterial} />
              {materials.length === 0 ? (
                <EmptyState text="Nog geen filament of resin gelogd." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {materials.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg p-3 flex items-center justify-between gap-3"
                      style={{
                        backgroundColor: COLORS.surface,
                        border: `1px solid ${m.stockGrams < LOW_STOCK_GRAMS ? COLORS.red + "77" : COLORS.border}`,
                      }}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium" style={{ color: COLORS.text, fontFamily: FONT_DISPLAY }}>
                          {m.name}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge color={COLORS.teal}>{m.type}</Badge>
                          {m.color && <Badge color={COLORS.muted}>{m.color}</Badge>}
                        </div>
                        <div className="text-xs" style={{ color: COLORS.muted, fontFamily: FONT_MONO }}>
                          € {m.pricePerKg.toFixed(2)} / kg · {m.stockGrams} g voorraad
                        </div>
                        <RestockInline onRestock={(g) => restockMaterial(m.id, g)} />
                      </div>
                      <button onClick={() => deleteMaterial(m.id)}>
                        <Trash2 size={14} color={COLORS.faint} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "orders" && (
            <div>
              <OrderForm designs={designs} onAdd={addOrder} />
              {orders.length === 0 ? (
                <EmptyState text="Nog geen orders gelogd." />
              ) : (
                <div className="flex flex-col gap-2">
                  {orders.map((o) => {
                    const total = orderTotal(o);
                    return (
                      <div
                        key={o.id}
                        className="rounded-lg p-3 flex flex-col gap-2"
                        style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}` }}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex flex-col gap-0.5">
                            <div className="font-medium" style={{ color: COLORS.text, fontFamily: FONT_DISPLAY }}>
                              {o.customer}
                            </div>
                            <div className="text-xs" style={{ color: COLORS.muted, fontFamily: FONT_MONO }}>
                              {o.date}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              className="rounded px-2 py-1 text-xs"
                              style={inputStyle()}
                              value={o.status}
                              onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                            >
                              {STATUS_ORDER.map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                            <button onClick={() => deleteOrder(o.id)}>
                              <Trash2 size={14} color={COLORS.faint} />
                            </button>
                          </div>
                        </div>
                        <div
                          className="flex flex-col gap-1 pt-2"
                          style={{ borderTop: `1px dashed ${COLORS.border}` }}
                        >
                          {(o.items || []).map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between text-xs"
                              style={{ color: COLORS.muted, fontFamily: FONT_MONO }}
                            >
                              <span>
                                {it.quantity}x {it.name}
                              </span>
                              <span>€ {(it.quantity * it.unitPrice).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                        <div
                          className="text-sm font-medium text-right"
                          style={{ color: COLORS.amber, fontFamily: FONT_MONO }}
                        >
                          Totaal: € {total.toFixed(2)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "investeringen" && (
            <div>
              <EquipmentForm onAdd={addEquipment} />
              <div
                className="rounded-lg p-3 mb-4 text-xs"
                style={{
                  backgroundColor: COLORS.surfaceAlt,
                  border: `1px solid ${COLORS.border}`,
                  color: COLORS.muted,
                  fontFamily: FONT_BODY,
                }}
              >
                Bedrijfsmiddelen vanaf € {KIA_MIN_ITEM} tellen mee voor de kleinschaligheidsinvesteringsaftrek
                (KIA). In 2026 geldt: bij € {KIA_MIN_TOTAL.toLocaleString("nl-NL")} tot € 71.683 totale
                investeringen per jaar krijg je 28% aftrek van je winst. Dit is geen belastingadvies — check de
                actuele regels met je boekhouder of de Belastingdienst.
              </div>
              {equipment.length === 0 ? (
                <EmptyState text="Nog geen apparatuur of gereedschap gelogd." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {equipment.map((e) => (
                    <div
                      key={e.id}
                      className="rounded-lg p-3 flex items-center justify-between gap-3"
                      style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}` }}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium" style={{ color: COLORS.text, fontFamily: FONT_DISPLAY }}>
                          {e.name}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge color={COLORS.amber}>{e.category}</Badge>
                          {e.cost >= KIA_MIN_ITEM && <Badge color={COLORS.teal}>Telt mee voor KIA</Badge>}
                        </div>
                        <div className="text-xs" style={{ color: COLORS.muted, fontFamily: FONT_MONO }}>
                          € {e.cost.toFixed(2)} · {e.purchaseDate}
                        </div>
                      </div>
                      <button onClick={() => deleteEquipment(e.id)}>
                        <Trash2 size={14} color={COLORS.faint} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
