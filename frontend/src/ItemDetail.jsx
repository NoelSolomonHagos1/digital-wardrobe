import {imageSource} from "./api";
import {useState} from "react";
import options from "../../shared/wardrobe.json";
import "./ItemDetail.css";

const svg = (children, size = 20) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const BackIcon = () => svg(<path d="M19 12H5m6-6-6 6 6 6" />);
const PlusIcon = () => svg(<path d="M12 5v14M5 12h14" />);
const CheckIcon = () => svg(<path d="m5 12 4 4L19 6" />);
const TrashIcon = () => svg(<><path d="M3 6h18" /><path d="M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>);
const ShirtIcon = ({ size = 48 }) => svg(<path d="m9 4-6 3 2 4 2-1v10h10V10l2 1 2-4-6-3a3 3 0 0 1-6 0Z" />, size);

const categoryLabels = { tops: "Shirt", shirts: "Shirt", pants: "Pants", jackets: "Jacket", shoes: "Shoes" };

export default function ItemDetail({ item, onBack, onAddToOutfit, onWearToday, onDelete, onSave }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError("");
    try { await onSave(draft); setDraft(null); }
    catch (cause) { setError(cause.message); }
    finally { setSaving(false); }
  }
  if (!item) return null;

  const category = categoryLabels[item.category] || item.category || "Clothing";
  const detailRows = [
    { label: "Category", value: category },
    { label: "Color", value: item.color || "Not specified", color: item.color },
    { label: "Season", value: item.season || "Not specified" },
    { label: "Material", value: item.material || "Not specified" },
    { label: "Style", value: item.style || "Not specified" },
  ];

  const handleDelete = () => {
    if (window.confirm(`Remove “${item.name}” from your closet? This cannot be undone.`)) onDelete?.(item);
  };

  return (
    <div className="detail">
      <header className="detail-top">
        <button className="detail-back" type="button" onClick={onBack}>
          <BackIcon /> <span>Back to closet</span>
        </button>
        <div className="detail-breadcrumb"><span>MY CLOSET</span><i>/</i><span>ITEM DETAILS</span></div>
      </header>

      <main className="detail-content">
        <div className="detail-gallery">
          <div className="d-photo">
            {item.imageUrl ? <img src={imageSource(item.imageUrl)} alt={item.name} /> : <ShirtIcon />}
            <span className="photo-tag"><CheckIcon /> In your closet</span>
          </div>
          <p className="photo-caption">A closer look at one of your wardrobe pieces.</p>
        </div>

        <section className="d-info" aria-labelledby="item-title">
          <span className="detail-kicker">WARDROBE ITEM</span>
          <h1 id="item-title">{item.name}</h1>
          <p className="detail-description">Keep track of this piece and add it to a look whenever you need it.</p>

          <div className="detail-section-heading"><h2>Item details</h2><button className="button-secondary" onClick={() => {setError(""); setDraft({...item, category: item.category === "tops" ? "shirts" : item.category});}}>Edit details</button></div>
          {draft ? <form onSubmit={submit} className="d-details">
            <label>Name <input required maxLength={160} value={draft.name} onChange={e => setDraft({...draft,name:e.target.value})}/></label>
            {["category","color","season","style","material"].map(field => <label key={field}>{field} <select value={draft[field] || ""} onChange={e => setDraft({...draft,[field]:e.target.value})}>
              {field !== "category" && <option value="">Not specified</option>}
              {options[field].map(value => <option key={value}>{value}</option>)}
            </select></label>)}
            {error && <p role="alert">{error}</p>}
            <button className="button-primary" disabled={saving}>Save changes</button>
            <button type="button" className="button-secondary" disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
          </form> : <dl className="d-details">
            {detailRows.map(({ label, value, color }) => (
              <div className="d-detail" key={label}>
                <dt>{label}</dt>
                <dd>{label === "Color" && color && <span className="detail-color-dot" style={{ "--item-color": color.toLowerCase() }} />}{value}</dd>
              </div>
            ))}
          </dl>}

          <div className="detail-action-card">
            <strong>Ready to style it?</strong>
            <span>Add this piece to an outfit or mark it as worn today.</span>
            <div className="d-actions">
              <button className="d-btn primary" type="button" onClick={() => onAddToOutfit?.(item)}><PlusIcon /> Add to outfit</button>
              <button className="d-btn outline" type="button" onClick={() => onWearToday?.(item)}><CheckIcon /> Wore today</button>
            </div>
          </div>

          <div className="detail-danger-zone">
            <div><strong>Remove from closet</strong><span>Delete this item and its saved outfit references.</span></div>
            <button className="d-delete" type="button" onClick={handleDelete} aria-label={`Delete ${item.name}`}><TrashIcon /> Delete item</button>
          </div>
        </section>
      </main>
    </div>
  );
}
