const STORAGE_KEY = "estoquepro_produtos";
const $ = (id) => document.getElementById(id);
const dialog = $("productDialog");
let products = loadProducts();

function loadProducts() { 
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}
function money(value) {
  return Number(value).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function render() {
  const search = $("searchInput").value.trim().toLowerCase();
  const category = $("categoryFilter").value;
  const filtered = products.filter(p =>
    (p.name.toLowerCase().includes(search) || p.sku.toLowerCase().includes(search) || p.category.toLowerCase().includes(search)) &&
    (!category || p.category === category)
  );
  $("totalProducts").textContent = products.length;
  $("totalUnits").textContent = products.reduce((sum,p)=>sum+p.quantity,0);
  $("lowStock").textContent = products.filter(p=>p.quantity<=p.minimum).length;
  $("stockValue").textContent = money(products.reduce((sum,p)=>sum+p.quantity*p.price,0));
  $("productTable").innerHTML = filtered.map(p => `
    <tr>
      <td>${escapeHTML(p.name)}</td><td>${escapeHTML(p.sku)}</td><td>${escapeHTML(p.category)}</td>
      <td>${p.quantity}</td><td>${money(p.price)}</td><td>${money(p.quantity*p.price)}</td>
      <td><span class="status ${p.quantity<=p.minimum?'low':'ok'}">${p.quantity<=p.minimum?'Estoque baixo':'Disponível'}</span></td>
      <td><div class="actions"><button class="action" data-edit="${p.id}">Editar</button><button class="action" data-delete="${p.id}">Excluir</button></div></td>
    </tr>`).join("");
  $("emptyState").hidden = filtered.length > 0;
  const categories = [...new Set(products.map(p=>p.category))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const selected = $("categoryFilter").value;
  $("categoryFilter").innerHTML = '<option value="">Todas as categorias</option>' + categories.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  $("categoryFilter").value = categories.includes(selected) ? selected : "";
}
function openNewProduct() {
  $("productForm").reset();
  $("productId").value = "";
  $("minimum").value = 5;
  $("modalTitle").textContent = "Novo produto";
  $("formError").textContent = "";
  dialog.showModal();
  $("name").focus();
}
function editProduct(id) {
  const p = products.find(item=>item.id===id);
  if (!p) return;
  $("productId").value = p.id;
  $("name").value = p.name;
  $("sku").value = p.sku;
  $("category").value = p.category;
  $("quantity").value = p.quantity;
  $("minimum").value = p.minimum;
  $("price").value = p.price;
  $("modalTitle").textContent = "Editar produto";
  $("formError").textContent = "";
  dialog.showModal();
}
$("newProductBtn").addEventListener("click", openNewProduct);
$("closeDialog").addEventListener("click", ()=>dialog.close());
$("cancelBtn").addEventListener("click", ()=>dialog.close());
$("searchInput").addEventListener("input", render);
$("categoryFilter").addEventListener("change", render);

$("productForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("productId").value;
  const product = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    name: $("name").value.trim(),
    sku: $("sku").value.trim(),
    category: $("category").value.trim(),
    quantity: Number($("quantity").value),
    minimum: Number($("minimum").value),
    price: Number($("price").value)
  };
  if (!product.name || !product.sku || !product.category ||
      !Number.isInteger(product.quantity) || product.quantity < 0 ||
      !Number.isInteger(product.minimum) || product.minimum < 0 ||
      !Number.isFinite(product.price) || product.price < 0) {
    $("formError").textContent = "Confira os campos. Quantidade e estoque mínimo devem ser números inteiros não negativos.";
    return;
  }
  const duplicate = products.some(p=>p.sku.toLowerCase()===product.sku.toLowerCase() && p.id!==id);
  if (duplicate) {
    $("formError").textContent = "Já existe um produto cadastrado com esse código / SKU.";
    return;
  }
  if (id) products = products.map(p=>p.id===id ? product : p);
  else products.push(product);
  saveProducts();
  dialog.close();
  render();
});

$("productTable").addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) editProduct(editButton.dataset.edit);
  if (deleteButton) {
    const p = products.find(item=>item.id===deleteButton.dataset.delete);
    if (p && confirm(`Deseja realmente excluir "${p.name}"?`)) {
      products = products.filter(item=>item.id!==p.id);
      saveProducts();
      render();
    }
  }
});
$("today").textContent = new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});
render();
