'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, FolderPlus, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { notifyCatalogChanged } from '@/lib/live-sync';

interface VariantDraft {
  shade_name: string;
  hex_color: string;
  stock: number;
}

export function AdminProductsPanel({
  products,
  categories,
  currencySymbol,
  onProductsChange,
  onCategoriesChange,
  notify,
}: {
  products: Product[];
  categories: Category[];
  currencySymbol: string;
  onProductsChange: (next: Product[], nextCategories?: Category[]) => void;
  onCategoriesChange: (next: Category[]) => void;
  notify: (msg: string) => void;
}) {
  const router = useRouter();
  const [subTab, setSubTab] = useState<'products' | 'categories'>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirmDeleteProd, setConfirmDeleteProd] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  // Product form fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [pricePkr, setPricePkr] = useState('2500');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [sku, setSku] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [isBestseller, setIsBestseller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category form fields
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('/images/products/foundation.jpg');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);

  const openNewProduct = () => {
    setEditingProduct(null);
    setName('');
    setCategoryId(categories[0]?.id || 1);
    setPricePkr('2200');
    setDiscountPrice('');
    setStock('30');
    setSku('');
    setShortDesc('');
    setDescription('');
    setIsBestseller(false);
    setIsNewArrival(true);
    setIsFeatured(false);
    setIsPublished(true);
    setImages(['/images/products/foundation.jpg']);
    setVariants([{ shade_name: 'Signature Rose', hex_color: '#E9B7B8', stock: 15 }]);
    setModalOpen(true);
    dialogRef.current?.showModal();
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategoryId(p.category_id);
    setPricePkr(String(p.price_pkr));
    setDiscountPrice(p.discount_price_pkr ? String(p.discount_price_pkr) : '');
    setStock(String(p.stock));
    setSku(p.sku);
    setShortDesc(p.short_description);
    setDescription(p.description);
    setIsBestseller(p.is_bestseller === 1);
    setIsNewArrival(p.is_new_arrival === 1);
    setIsFeatured(p.is_featured === 1);
    setIsPublished(p.is_published === 1);
    setImages(p.images.map((i) => i.image_url));
    setVariants(
      p.variants.map((v) => ({
        shade_name: v.shade_name,
        hex_color: v.hex_color,
        stock: v.stock,
      }))
    );
    setModalOpen(true);
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    setModalOpen(false);
    dialogRef.current?.close();
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Upload failed.');
        return null;
      }
      return data.url;
    } finally {
      setUploading(false);
    }
  };

  const handleProductImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      const url = await uploadFile(file);
      if (url) uploaded.push(url);
    }
    if (uploaded.length > 0) {
      setImages((prev) => [...prev, ...uploaded]);
      notify(`Uploaded ${uploaded.length} image(s).`);
    }
    e.target.value = '';
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        category_id: categoryId,
        price_pkr: Number(pricePkr),
        discount_price_pkr: discountPrice ? Number(discountPrice) : null,
        stock: Number(stock),
        sku,
        short_description: shortDesc,
        description,
        is_bestseller: isBestseller,
        is_new_arrival: isNewArrival,
        is_featured: isFeatured,
        is_published: isPublished,
        images,
        variants,
      };

      const res = editingProduct
        ? await fetch(`/api/admin/products/${editingProduct.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch('/api/admin/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not save product.');
        setSaving(false);
        return;
      }

      onProductsChange(
        Array.isArray(data.products) ? data.products : products,
        Array.isArray(data.categories) ? data.categories : undefined
      );
      notifyCatalogChanged();
      router.refresh();
      notify(editingProduct ? 'Product updated everywhere.' : 'New product published to storefront.');
      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const requestDeleteProduct = (prod: Product) => {
    setConfirmDeleteProd(prod);
    deleteDialogRef.current?.showModal();
  };

  const closeDeleteDialog = () => {
    setConfirmDeleteProd(null);
    deleteDialogRef.current?.close();
  };

  const handleConfirmDeleteProduct = async () => {
    if (!confirmDeleteProd) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${confirmDeleteProd.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        notify('Admin session expired. Please sign in again.');
        router.push('/admin/login');
        return;
      }
      if (!res.ok) {
        notify(data.error || `Could not delete ${confirmDeleteProd.name}.`);
        return;
      }
      onProductsChange(
        Array.isArray(data.products)
          ? data.products
          : products.filter((p) => p.id !== confirmDeleteProd.id),
        Array.isArray(data.categories) ? data.categories : undefined
      );
      notifyCatalogChanged();
      router.refresh();
      notify(`Deleted ${confirmDeleteProd.name}.`);
      closeDeleteDialog();
    } finally {
      setDeleting(false);
    }
  };

  const handleTogglePublished = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: p.is_published === 1 ? false : true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || 'Could not update product visibility.');
      return;
    }
    onProductsChange(
      Array.isArray(data.products)
        ? data.products
        : products.map((item) => (item.id === p.id ? data.product : item)),
      Array.isArray(data.categories) ? data.categories : undefined
    );
    notifyCatalogChanged();
    router.refresh();
    notify(p.is_published === 1 ? 'Product hidden from storefront.' : 'Product published live.');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: editingCatId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingCatId,
        name: catName,
        description: catDesc,
        image_url: catImage,
        sort_order: Number(catOrder) || 1,
        is_active: catActive,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Category save failed.');
      return;
    }
    onCategoriesChange(data.categories || []);
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatImage('/images/products/foundation.jpg');
    setCatOrder('1');
    setCatActive(true);
    notifyCatalogChanged();
    router.refresh();
    notify('Categories updated on storefront.');
  };

  const handleDeleteCategory = async (id: number) => {
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Cannot delete category.');
      return;
    }
    onCategoriesChange(data.categories || []);
    notifyCatalogChanged();
    router.refresh();
    notify('Category deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full border border-[#EEDBDB] bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={`rounded-full px-4 py-2 transition ${
              subTab === 'products' ? 'bg-[#292020] text-white' : 'text-[#6B5757]'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`rounded-full px-4 py-2 transition ${
              subTab === 'categories' ? 'bg-[#292020] text-white' : 'text-[#6B5757]'
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        {subTab === 'products' && (
          <button type="button" onClick={openNewProduct} className="btn-luxury-rose">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
          </button>
        )}
      </div>

      {subTab === 'products' ? (
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Products management table">
          <table className="responsive-admin-table">
            <caption className="visually-hidden">Products catalog management</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">Price</th>
                <th scope="col">Stock</th>
                <th scope="col">Badges</th>
                <th scope="col">Visibility</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <th scope="row" data-label="Product">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]?.image_url || '/images/products/foundation.jpg'}
                        alt={p.name}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#F1DFDF] bg-[#FBF0F0] object-cover"
                      />
                      <div>
                        <p className="font-semibold text-[#292020]">{p.name}</p>
                        <p className="text-xs text-[#8D7878]">
                          {p.variants.length} shade(s) • {p.images.length} photo(s)
                        </p>
                      </div>
                    </div>
                  </th>
                  <td data-label="Category">{p.category_name}</td>
                  <td data-label="Price">
                    <span className="font-semibold">
                      {formatPKR(p.discount_price_pkr ?? p.price_pkr, currencySymbol)}
                    </span>
                    {p.discount_price_pkr && p.discount_price_pkr < p.price_pkr && (
                      <span className="ml-1.5 text-xs text-[#8D7878] line-through">
                        {formatPKR(p.price_pkr, currencySymbol)}
                      </span>
                    )}
                  </td>
                  <td data-label="Stock">{p.stock}</td>
                  <td data-label="Badges">
                    <div className="flex flex-wrap gap-1">
                      {p.is_bestseller === 1 && (
                        <span className="rounded-full bg-[#FBF0F0] px-2 py-0.5 text-[11px] font-semibold text-[#965C59]">
                          Bestseller
                        </span>
                      )}
                      {p.is_new_arrival === 1 && (
                        <span className="rounded-full bg-[#EFE7FA] px-2 py-0.5 text-[11px] font-semibold text-[#5E3B8C]">
                          New
                        </span>
                      )}
                    </div>
                  </td>
                  <td data-label="Visibility">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(p)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        p.is_published === 1
                          ? 'bg-[#E8F6EC] text-[#226636]'
                          : 'bg-[#F4ECEC] text-[#6B5757]'
                      }`}
                    >
                      {p.is_published === 1 ? 'Published' : 'Hidden'}
                    </button>
                  </td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#EEDBDB] px-3 py-1.5 text-xs font-semibold hover:bg-[#FBF0F0]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteProduct(p)}
                        aria-label={`Delete ${p.name}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#FAD4D2] px-3 py-1.5 text-xs font-semibold text-[#B42318] hover:bg-[#FEF3F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="space-y-4 rounded-2xl border border-[#EEDBDB] bg-white p-4 sm:p-6 lg:col-span-5 lg:self-start"
          >
            <h2 className="flex items-center gap-2 font-serif-luxury text-xl font-semibold">
              <FolderPlus className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
              {editingCatId ? 'Edit Category' : 'Add Category'}
            </h2>
            <div>
              <label htmlFor="cat-name" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                Category Name *
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="luxury-input"
              />
            </div>
            <div>
              <label htmlFor="cat-desc" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="luxury-textarea"
              />
            </div>
            <div>
              <label htmlFor="cat-img" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                Category Image URL or Upload
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="cat-img"
                  type="text"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  className="luxury-input flex-1"
                />
                <label className="btn-luxury-rose cursor-pointer justify-center whitespace-nowrap">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadFile(f);
                      if (url) setCatImage(url);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cat-order" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Display Order
                </label>
                <input
                  id="cat-order"
                  type="number"
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={catActive}
                  onChange={(e) => setCatActive(e.target.checked)}
                  className="accent-[#B77B78]"
                />
                Visible on Storefront
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-luxury-dark flex-1">
                {editingCatId ? 'Update Category' : 'Add Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                  }}
                  className="rounded-full border border-[#EEDBDB] px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3.5 rounded-2xl border border-[#EEDBDB] bg-white p-4"
              >
                <img
                  src={c.image_url}
                  alt={c.name}
                  className="h-16 w-16 shrink-0 rounded-xl bg-[#FBF0F0] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-serif-luxury text-lg font-semibold text-[#292020]">{c.name}</p>
                  <p className="truncate text-xs text-[#6B5757]">
                    {c.product_count || 0} product(s) • {c.is_active ? 'Active' : 'Hidden'}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(c.id);
                        setCatName(c.name);
                        setCatDesc(c.description);
                        setCatImage(c.image_url);
                        setCatOrder(String(c.sort_order));
                        setCatActive(c.is_active === 1);
                      }}
                      className="text-xs font-semibold text-[#965C59] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="text-xs font-semibold text-[#B42318] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="prod-modal-title"
        closedby="any"
        onClose={closeModal}
        className="w-full max-w-2xl"
      >
        {modalOpen && (
          <form onSubmit={handleSaveProduct} className="max-h-[86dvh] overflow-y-auto p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#F1DFDF] pb-4">
              <h1 id="prod-modal-title" className="font-serif-luxury text-2xl font-semibold">
                {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Cosmetic Product'}
              </h1>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close product modal"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="p-name" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Product Name *
                </label>
                <input
                  id="p-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="luxury-input"
                />
              </div>

              <div>
                <label htmlFor="p-cat" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Category *
                </label>
                <select
                  id="p-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="luxury-select"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="p-sku" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  SKU Code
                </label>
                <input
                  id="p-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="LUM-NEW-01"
                  className="luxury-input"
                />
              </div>

              <div>
                <label htmlFor="p-price" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Regular Price (PKR) *
                </label>
                <input
                  id="p-price"
                  type="number"
                  required
                  min={1}
                  value={pricePkr}
                  onChange={(e) => setPricePkr(e.target.value)}
                  className="luxury-input"
                />
              </div>

              <div>
                <label htmlFor="p-discount" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Discount Price (PKR, Optional)
                </label>
                <input
                  id="p-discount"
                  type="number"
                  min={0}
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Leave blank if none"
                  className="luxury-input"
                />
              </div>

              <div>
                <label htmlFor="p-stock" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Total Stock *
                </label>
                <input
                  id="p-stock"
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="luxury-input"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-5 text-xs font-semibold">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isBestseller}
                    onChange={(e) => setIsBestseller(e.target.checked)}
                    className="accent-[#B77B78]"
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="accent-[#B77B78]"
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#B77B78]"
                  />
                  Published
                </label>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-short" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Short Summary
                </label>
                <input
                  id="p-short"
                  type="text"
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="luxury-input"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="p-desc" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                  Full Description
                </label>
                <textarea
                  id="p-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="luxury-textarea"
                />
              </div>

              {/* Product Images Upload */}
              <div className="sm:col-span-2 rounded-2xl border border-[#F1DFDF] bg-[#FFF9F5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                    Product Pictures ({images.length})
                  </span>
                  <label className="btn-luxury-rose cursor-pointer !min-h-[38px] !px-4 !text-xs">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{uploading ? 'Uploading...' : 'Upload Picture(s)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="visually-hidden"
                      onChange={handleProductImagesUpload}
                    />
                  </label>
                </div>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="luxury-input !min-h-[40px] flex-1 !text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setImages((prev) => [...prev, imageUrlInput.trim()]);
                        setImageUrlInput('');
                      }
                    }}
                    className="min-h-[40px] rounded-full border border-[#DFC4C3] bg-white px-4 text-xs font-semibold"
                  >
                    Add URL
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative">
                      <img
                        src={url}
                        alt={`Product upload ${idx + 1}`}
                        className="h-16 w-16 rounded-xl border border-[#EEDBDB] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove image"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#292020] text-[10px] text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shades / Variants */}
              <div className="sm:col-span-2 rounded-2xl border border-[#F1DFDF] bg-[#FFF9F5] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                    Shades & Color Variants ({variants.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        { shade_name: 'New Shade', hex_color: '#D48A8E', stock: 10 },
                      ])
                    }
                    className="rounded-full border border-[#B77B78] bg-white px-3 py-1 text-xs font-semibold text-[#965C59]"
                  >
                    + Add Shade
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <input
                        type="color"
                        aria-label={`Color for shade ${idx + 1}`}
                        value={v.hex_color}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, hex_color: e.target.value } : item))
                          )
                        }
                        className="h-10 w-11 cursor-pointer rounded-lg border border-[#DFC4C3] bg-white p-1"
                      />
                      <input
                        type="text"
                        value={v.shade_name}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, shade_name: e.target.value } : item))
                          )
                        }
                        placeholder="Shade name"
                        className="luxury-input !min-h-[40px] min-w-[120px] flex-1 !text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, stock: Number(e.target.value) || 0 } : item
                            )
                          )
                        }
                        placeholder="Stock"
                        className="luxury-input !min-h-[40px] !w-20 !text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-full p-2 text-[#B42318] hover:bg-[#FEF3F2]"
                        aria-label="Remove shade"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#F1DFDF] pt-4">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full border border-[#DFC4C3] px-5 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-luxury-dark">
                {saving ? 'Saving...' : editingProduct ? 'Save Product Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Delete Confirmation Modal */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="confirm-del-prod-title"
        closedby="any"
        onClose={() => setConfirmDeleteProd(null)}
        className="w-full max-w-md"
      >
        {confirmDeleteProd && (
          <div className="p-6">
            <h1 id="confirm-del-prod-title" className="font-serif-luxury text-2xl font-semibold text-[#292020]">
              Delete Product?
            </h1>
            <p className="mt-2 text-sm text-[#5D4B4B]">
              Permanently remove <strong>{confirmDeleteProd.name}</strong> from the store catalog, admin dashboard, and storefront homepage?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={closeDeleteDialog}
                className="rounded-full border border-[#DFC4C3] px-5 py-2.5 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDeleteProduct}
                className="rounded-full bg-[#B42318] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#912018] disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
